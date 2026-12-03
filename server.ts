import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { GenerateContentParameters, GenerateContentResponse } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LITE_CANDIDATES = [
  { name: 'gemini-3.5-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
  { name: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
] as const;

const PRIMARY_CONFIGURED_MODEL = {
  name: 'gemini-4-hydrogen',
  thinkingLevel: ThinkingLevel.LOW,
} as const;

const SERVER_TIMEOUT_MS = 27000;
const HEDGE_DELAY_MS = 1200;
const RETRY_HEDGE_DELAY_MS = 150;
const modelCooldownUntil = new Map<string, number>();

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured. Please check the Secrets panel.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(
        new Error(
          `TIMEOUT: Gemini took longer than ${Math.round(ms / 1000)} seconds for ${label}. Please tap Retry.`
        )
      );
    }, ms);

    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function isQuotaError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED');
}

function isBusyError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return raw.includes('503') || raw.includes('UNAVAILABLE') || raw.includes('high demand');
}

function isTransientError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return (
    isQuotaError(err) ||
    isBusyError(err) ||
    raw.includes('500') ||
    raw.includes('INTERNAL') ||
    raw.includes('ECONNRESET') ||
    raw.includes('fetch failed') ||
    raw.includes('Empty response') ||
    raw.startsWith('TIMEOUT:')
  );
}

interface ModelCandidate {
  name: string;
  thinkingLevel?: ThinkingLevel;
}

async function runCandidateAttempt(
  ai: GoogleGenAI,
  candidate: ModelCandidate,
  params: Omit<GenerateContentParameters, 'model'>,
  timeoutMs: number,
  label: string
): Promise<GenerateContentResponse> {
  const config = {
    ...(params.config ?? {}),
    ...(candidate.thinkingLevel ? { thinkingConfig: { thinkingLevel: candidate.thinkingLevel } } : {}),
  };

  try {
    const response = await withTimeout(
      ai.models.generateContent({
        ...params,
        model: candidate.name,
        config,
      }),
      timeoutMs,
      label
    );
    if (!response.text || !response.text.trim()) {
      throw new Error(`Empty response from ${candidate.name}`);
    }
    return response;
  } catch (err) {
    if (isQuotaError(err)) {
      modelCooldownUntil.set(candidate.name, Date.now() + 60 * 60 * 1000);
    } else if (isBusyError(err)) {
      // Short 20s soft cooldown so consecutive steps hit the healthier lite model first
      modelCooldownUntil.set(candidate.name, Date.now() + 20 * 1000);
    }
    throw err;
  }
}

async function raceHedgedPair(
  ai: GoogleGenAI,
  first: ModelCandidate,
  second: ModelCandidate | undefined,
  params: Omit<GenerateContentParameters, 'model'>,
  waveTimeoutMs: number,
  hedgeDelayMs: number,
  label: string
): Promise<GenerateContentResponse> {
  if (!second) {
    return runCandidateAttempt(ai, first, params, waveTimeoutMs, label);
  }

  return new Promise<GenerateContentResponse>((resolve, reject) => {
    let settled = false;
    let secondStarted = false;
    let failures = 0;
    let firstErr: unknown;
    let hedgeTimer: ReturnType<typeof setTimeout> | undefined;

    const finishSuccess = (res: GenerateContentResponse) => {
      if (settled) return;
      settled = true;
      if (hedgeTimer) clearTimeout(hedgeTimer);
      resolve(res);
    };

    const handleFailure = (err: unknown) => {
      if (settled) return;
      if (!firstErr) firstErr = err;
      failures += 1;

      if (!secondStarted) {
        if (hedgeTimer) clearTimeout(hedgeTimer);
        startSecond();
        return;
      }

      if (failures >= 2) {
        settled = true;
        if (hedgeTimer) clearTimeout(hedgeTimer);
        reject(firstErr);
      }
    };

    const startSecond = () => {
      if (settled || secondStarted) return;
      secondStarted = true;
      runCandidateAttempt(ai, second, params, Math.max(3000, waveTimeoutMs - 300), label).then(
        finishSuccess,
        handleFailure
      );
    };

    runCandidateAttempt(ai, first, params, waveTimeoutMs, label).then(
      finishSuccess,
      handleFailure
    );

    hedgeTimer = setTimeout(startSecond, hedgeDelayMs);
  });
}

async function generateWithFallback(
  ai: GoogleGenAI,
  params: Omit<GenerateContentParameters, 'model'>,
  label: string
): Promise<GenerateContentResponse> {
  const start = Date.now();
  const maxWaves = 4;
  let lastErr: unknown;

  for (let wave = 0; wave < maxWaves; wave++) {
    const elapsed = Date.now() - start;
    const remaining = SERVER_TIMEOUT_MS - elapsed;
    if (remaining < 2500) break;

    if (wave > 0) {
      await new Promise((r) => setTimeout(r, wave === 1 ? 200 : 450));
    }

    const now = Date.now();
    const availableLite = LITE_CANDIDATES.filter(
      (c) => (modelCooldownUntil.get(c.name) ?? 0) <= now
    );
    const pool: ModelCandidate[] =
      availableLite.length > 0
        ? [...availableLite]
        : (modelCooldownUntil.get(PRIMARY_CONFIGURED_MODEL.name) ?? 0) <= now
        ? [PRIMARY_CONFIGURED_MODEL]
        : [...LITE_CANDIDATES];

    const first = pool[wave % pool.length];
    const second = pool.length > 1 ? pool[(wave + 1) % pool.length] : undefined;
    const waveBudget = Math.min(12000, Math.max(3000, SERVER_TIMEOUT_MS - (Date.now() - start)));
    const hedgeDelayMs = wave === 0 ? HEDGE_DELAY_MS : RETRY_HEDGE_DELAY_MS;

    try {
      return await raceHedgedPair(ai, first, second, params, waveBudget, hedgeDelayMs, label);
    } catch (err) {
      lastErr = err;
      if (!isTransientError(err)) {
        throw err;
      }
    }
  }

  throw lastErr ?? new Error(`All Gemini models were busy for ${label}. Please tap Retry.`);
}

function parseJsonSafely<T>(rawText: string | undefined, fallbackLabel: string): T {
  if (!rawText || !rawText.trim()) {
    throw new Error(`Empty response received from Gemini while generating ${fallbackLabel}.`);
  }
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }
  try {
    return JSON.parse(cleaned) as T;
  } catch (err) {
    throw new Error(
      `Failed to parse structured JSON for ${fallbackLabel}: ${err instanceof Error ? err.message : 'Invalid JSON'}`
    );
  }
}

function extractReadableErrorMessage(raw: string): string {
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string } };
    if (parsed?.error?.message) {
      return parsed.error.message;
    }
  } catch {
    // Ignore non-JSON error strings
  }
  return raw;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const readable = extractReadableErrorMessage(raw);

  if (readable.startsWith('TIMEOUT:')) {
    return {
      status: 504,
      message: readable.replace(/^TIMEOUT:\s*/, ''),
    };
  }
  if (readable.includes('GEMINI_API_KEY')) {
    return { status: 500, message: readable };
  }
  if (
    readable.includes('PERMISSION_DENIED') ||
    readable.includes('API_KEY_INVALID') ||
    readable.includes('403') ||
    readable.includes('400')
  ) {
    return {
      status: 400,
      message: 'The Gemini API key appears invalid or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (readable.includes('RESOURCE_EXHAUSTED') || readable.includes('429')) {
    return {
      status: 429,
      message:
        'Free-tier daily Gemini API quota was reached. You can wait and tap Retry, or select a billing-enabled API key in Settings > Secrets to increase your quota.',
    };
  }
  if (readable.includes('503') || readable.includes('UNAVAILABLE') || readable.includes('high demand')) {
    return {
      status: 503,
      message: 'Gemini is temporarily busy due to high demand. Please tap Retry to try again.',
    };
  }
  return {
    status: 502,
    message: readable || 'Something went wrong while contacting Gemini AI. Please tap Retry.',
  };
}

interface QuizAnswerInput {
  questionId: string;
  dimension: string;
  question: string;
  selectedOption: string;
  selectedDetail: string;
}

interface RecommendationOutput {
  id: string;
  emoji: string;
  shortCode: string;
  streamName: string;
  tagline: string;
  fitScore: number;
  whyItFits: string;
  emergingCareer: {
    emoji: string;
    title: string;
    summary: string;
  };
  keySubjects: string[];
}

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post('/api/discover', async (req: Request, res: Response) => {
  try {
    const { studentName, answers } = req.body as {
      studentName?: string;
      answers?: QuizAnswerInput[];
    };

    const cleanName = typeof studentName === 'string' ? studentName.trim() : '';
    if (!cleanName || cleanName.length > 80) {
      res.status(400).json({ error: 'Please enter your first name (1–80 characters).' });
      return;
    }
    if (!Array.isArray(answers) || answers.length !== 8) {
      res.status(400).json({ error: 'All 8 quiz answers are required.' });
      return;
    }

    const ai = getGeminiClient();
    const formattedAnswers = answers
      .map(
        (a, idx) =>
          `${idx + 1}. [${a.dimension}] ${a.selectedOption} (${a.selectedDetail})`
      )
      .join('\n');

    const prompt = `Student: ${cleanName} (finished Class 10, India).
Quiz choices:
${formattedAnswers}

Recommend 3 distinct post-Class 10 Indian streams/careers (e.g. MPC, BiPC, MEC, CEC, HEC, Polytechnic, Design).
ULTRA-SHORT RULES:
- streamName: max 5 words.
- tagline: max 8 words.
- whyItFits: max 12 words (personalized to ${cleanName}).
- emergingCareer.title: max 4 words.
- emergingCareer.summary: max 12 words.
- keySubjects: 3 items, max 3 words each.`;

    const response = await generateWithFallback(
      ai,
      {
        contents: prompt,
        config: {
          systemInstruction:
            'You are PathCraft, a career guide for Indian Class 10 graduates. Be ultra-brief and return valid JSON.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              recommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    emoji: { type: Type.STRING, description: 'Single relevant emoji like 🚀, 🧬, 📊, 🎨, ⚙️' },
                    shortCode: { type: Type.STRING, description: 'MPC, BiPC, MEC, CEC, HEC, or Polytechnic' },
                    streamName: { type: Type.STRING, description: 'Max 5 words' },
                    tagline: { type: Type.STRING, description: 'Max 8 words' },
                    fitScore: { type: Type.INTEGER, description: 'Score 72-97' },
                    whyItFits: { type: Type.STRING, description: 'Max 12 words' },
                    emergingCareer: {
                      type: Type.OBJECT,
                      properties: {
                        emoji: { type: Type.STRING },
                        title: { type: Type.STRING, description: 'Max 4 words' },
                        summary: { type: Type.STRING, description: 'Max 12 words' },
                      },
                      required: ['emoji', 'title', 'summary'],
                    },
                    keySubjects: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: [
                    'id',
                    'emoji',
                    'shortCode',
                    'streamName',
                    'tagline',
                    'fitScore',
                    'whyItFits',
                    'emergingCareer',
                    'keySubjects',
                  ],
                },
              },
            },
            required: ['recommendations'],
          },
        },
      },
      'stream recommendations'
    );

    const parsed = parseJsonSafely<{ recommendations?: RecommendationOutput[] }>(
      response.text,
      'stream recommendations'
    );
    if (!Array.isArray(parsed.recommendations) || parsed.recommendations.length === 0) {
      throw new Error('Gemini returned an empty recommendations list.');
    }

    const sanitized = parsed.recommendations.slice(0, 3).map((rec, idx) => ({
      id: rec.id || `stream-${idx + 1}`,
      emoji: rec.emoji || '✨',
      shortCode: rec.shortCode || 'Pathway',
      streamName: rec.streamName || 'Recommended Stream',
      tagline: rec.tagline || '',
      fitScore: typeof rec.fitScore === 'number' ? rec.fitScore : 85,
      whyItFits: rec.whyItFits || '',
      emergingCareer: {
        emoji: rec.emergingCareer?.emoji || '🚀',
        title: rec.emergingCareer?.title || 'Emerging Specialist',
        summary: rec.emergingCareer?.summary || '',
      },
      keySubjects: Array.isArray(rec.keySubjects) ? rec.keySubjects.slice(0, 4) : [],
    }));

    res.json({ recommendations: sanitized });
  } catch (err) {
    const formatted = formatGeminiError(err);
    console.warn('[/api/discover]', formatted.status, formatted.message);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/roadmap', async (req: Request, res: Response) => {
  try {
    const { studentName, answers, chosenStream } = req.body as {
      studentName?: string;
      answers?: QuizAnswerInput[];
      chosenStream?: {
        shortCode?: string;
        streamName?: string;
        emergingCareer?: { title?: string };
      };
    };

    if (!studentName || !chosenStream?.streamName) {
      res.status(400).json({ error: 'Student name and chosen career stream are required.' });
      return;
    }

    const ai = getGeminiClient();
    const summaryAnswers = Array.isArray(answers)
      ? answers.map((a) => `${a.dimension}: ${a.selectedOption}`).join('; ')
      : '';

    const prompt = `Student: ${studentName} (post-Class 10, India)
Stream: ${chosenStream.streamName} (${chosenStream.shortCode ?? ''})
Target Career: ${chosenStream.emergingCareer?.title ?? chosenStream.streamName}
Quiz Profile: ${summaryAnswers}

Build a crisp visual roadmap.
ULTRA-SHORT RULES:
- careerTitle: max 5 words.
- dayInTheLife: 3 items, emoji + label max 3 words each.
- intermediateStream: title max 5 words, 3-4 subjects max 2 words each, advice max 10 words.
- entranceExams: 3 Indian exams (name max 4 words, monthChip e.g. "Jan & Apr", difficulty 1-5, detail max 10 words).
- degreeOptions: 3 Indian degrees (degree max 4 words, collegeName max 4 words, yearsChip e.g. "4 Yrs", detail max 10 words).
- skillsToLearn: 5 chips max 2 words each.
- certifications: 2 items (name max 4 words, provider max 2 words).
- milestones: EXACTLY 8 milestones: 2 "Now", 2 "1 Year", 2 "3 Years", 2 "5 Years".
  Each: emoji, title max 4 words, nextStep max 6 words, detail max 10 words.`;

    const response = await generateWithFallback(
      ai,
      {
        contents: prompt,
        config: {
          systemInstruction:
            'You are PathCraft, an Indian Class 10 career advisor. Be ultra-concise (titles <= 5 words, details <= 10 words). Return valid JSON matching the schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              careerTitle: { type: Type.STRING, description: 'Max 5 words' },
              careerEmoji: { type: Type.STRING },
              dayInTheLife: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    emoji: { type: Type.STRING },
                    label: { type: Type.STRING, description: 'Max 3 words' },
                  },
                  required: ['emoji', 'label'],
                },
              },
              intermediateStream: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: 'Max 5 words' },
                  subjects: { type: Type.ARRAY, items: { type: Type.STRING } },
                  advice: { type: Type.STRING, description: 'Max 10 words' },
                },
                required: ['title', 'subjects', 'advice'],
              },
              entranceExams: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING, description: 'Max 4 words' },
                    monthChip: { type: Type.STRING, description: 'Short month like Jan & Apr' },
                    difficulty: { type: Type.INTEGER, description: '1 to 5 scale' },
                    detail: { type: Type.STRING, description: 'Max 10 words' },
                  },
                  required: ['name', 'monthChip', 'difficulty', 'detail'],
                },
              },
              degreeOptions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    degree: { type: Type.STRING, description: 'Max 4 words' },
                    collegeName: { type: Type.STRING, description: 'Indian college max 4 words' },
                    yearsChip: { type: Type.STRING, description: 'e.g. 4 Yrs' },
                    detail: { type: Type.STRING, description: 'Max 10 words' },
                  },
                  required: ['degree', 'collegeName', 'yearsChip', 'detail'],
                },
              },
              skillsToLearn: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              certifications: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING, description: 'Max 4 words' },
                    provider: { type: Type.STRING, description: 'Max 2 words' },
                  },
                  required: ['name', 'provider'],
                },
              },
              milestones: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    horizon: {
                      type: Type.STRING,
                      description: 'Must be "Now", "1 Year", "3 Years", or "5 Years"',
                    },
                    emoji: { type: Type.STRING },
                    title: { type: Type.STRING, description: 'Max 4 words' },
                    nextStep: { type: Type.STRING, description: 'Max 6 words' },
                    detail: { type: Type.STRING, description: 'Max 10 words' },
                  },
                  required: ['id', 'horizon', 'emoji', 'title', 'nextStep', 'detail'],
                },
              },
            },
            required: [
              'careerTitle',
              'careerEmoji',
              'dayInTheLife',
              'intermediateStream',
              'entranceExams',
              'degreeOptions',
              'skillsToLearn',
              'certifications',
              'milestones',
            ],
          },
        },
      },
      'career roadmap'
    );

    const parsed = parseJsonSafely<{ milestones?: unknown[] }>(response.text, 'career roadmap');
    if (!Array.isArray(parsed.milestones) || parsed.milestones.length === 0) {
      throw new Error('Gemini returned a roadmap without milestones.');
    }

    res.json({ roadmap: parsed });
  } catch (err) {
    const formatted = formatGeminiError(err);
    console.warn('[/api/roadmap]', formatted.status, formatted.message);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/weekly-plan', async (req: Request, res: Response) => {
  try {
    const { studentName, answers, chosenStream, roadmap, completedMilestoneIds } = req.body as {
      studentName?: string;
      answers?: QuizAnswerInput[];
      chosenStream?: {
        streamName?: string;
        shortCode?: string;
        emergingCareer?: { title?: string };
      };
      roadmap?: {
        careerTitle?: string;
        milestones?: Array<{ id: string; horizon: string; title: string }>;
      };
      completedMilestoneIds?: string[];
    };

    if (!studentName || !chosenStream?.streamName || !roadmap?.milestones) {
      res.status(400).json({ error: 'Full student profile and roadmap are required.' });
      return;
    }

    const ai = getGeminiClient();
    const completedSet = new Set(Array.isArray(completedMilestoneIds) ? completedMilestoneIds : []);
    const tickedTitles = roadmap.milestones
      .filter((m) => completedSet.has(m.id))
      .map((m) => `[${m.horizon}] ${m.title}`);
    const upcomingTitles = roadmap.milestones
      .filter((m) => !completedSet.has(m.id))
      .slice(0, 4)
      .map((m) => `[${m.horizon}] ${m.title}`);
    const profileHighlights = Array.isArray(answers)
      ? answers.map((a) => `${a.dimension}: ${a.selectedOption}`).join('; ')
      : '';

    const prompt = `Student: ${studentName} (post-Class 10, India)
Stream: ${chosenStream.streamName} (${chosenStream.shortCode ?? ''})
Goal: ${chosenStream.emergingCareer?.title ?? roadmap.careerTitle ?? ''}
Strengths: ${profileHighlights}
Ticked milestones: ${tickedTitles.length > 0 ? tickedTitles.join(' | ') : 'Starting fresh'}
Upcoming: ${upcomingTitles.join(' | ')}

Create 4 specific tasks for THIS week (mix of free course like SWAYAM/NPTEL/Khan Academy, mini project, Indian Olympiad/hackathon like IOQM/SIH Jr/ATL Marathon, and skill sprint).
ULTRA-SHORT RULES:
- title: max 5 words.
- minutesChip: e.g. "45 mins".
- description: max 12 words.
- resourceHint: max 6 words.`;

    const response = await generateWithFallback(
      ai,
      {
        contents: prompt,
        config: {
          systemInstruction:
            'You are PathCraft AI Career Agent. Be ultra-brief (titles <= 5 words, descriptions <= 12 words). Return valid JSON.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              tasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    emoji: { type: Type.STRING },
                    title: { type: Type.STRING, description: 'Max 5 words' },
                    category: {
                      type: Type.STRING,
                      description:
                        'One of: "Free Course", "Mini Project", "Olympiad / Hackathon", "Skill Sprint"',
                    },
                    minutesChip: { type: Type.STRING, description: 'Short like 45 mins' },
                    description: { type: Type.STRING, description: 'Max 12 words' },
                    resourceHint: { type: Type.STRING, description: 'Max 6 words' },
                  },
                  required: ['id', 'emoji', 'title', 'category', 'minutesChip', 'description', 'resourceHint'],
                },
              },
            },
            required: ['tasks'],
          },
        },
      },
      'weekly action plan'
    );

    const parsed = parseJsonSafely<{ tasks?: unknown[] }>(response.text, 'weekly action plan');
    if (!Array.isArray(parsed.tasks) || parsed.tasks.length < 3) {
      throw new Error('Gemini returned fewer than 3 weekly tasks.');
    }

    res.json({ tasks: parsed.tasks.slice(0, 5) });
  } catch (err) {
    const formatted = formatGeminiError(err);
    console.warn('[/api/weekly-plan]', formatted.status, formatted.message);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/chat', async (req: Request, res: Response) => {
  try {
    const {
      studentName,
      answers,
      chosenStream,
      roadmap,
      completedMilestoneIds,
      weeklyTasks,
      messages,
      question,
    } = req.body as {
      studentName?: string;
      answers?: QuizAnswerInput[];
      chosenStream?: {
        streamName?: string;
        shortCode?: string;
        emergingCareer?: { title?: string };
      };
      roadmap?: {
        careerTitle?: string;
        intermediateStream?: { title?: string };
        milestones?: Array<{ id: string; horizon: string; title: string }>;
      };
      completedMilestoneIds?: string[];
      weeklyTasks?: Array<{ title: string; status: string }>;
      messages?: Array<{ role: 'user' | 'assistant'; content: string }>;
      question?: string;
    };

    const cleanQuestion = typeof question === 'string' ? question.trim() : '';
    if (!cleanQuestion) {
      res.status(400).json({ error: 'Please type a question before sending.' });
      return;
    }

    const ai = getGeminiClient();
    const completedSet = new Set(Array.isArray(completedMilestoneIds) ? completedMilestoneIds : []);
    const completedTitles =
      roadmap?.milestones?.filter((m) => completedSet.has(m.id)).map((m) => m.title) ?? [];
    const quizSummary = Array.isArray(answers)
      ? answers.map((a) => `${a.dimension}: ${a.selectedOption}`).join('; ')
      : 'Not available';
    const taskSummary = Array.isArray(weeklyTasks)
      ? weeklyTasks.map((t) => `${t.title} (${t.status})`).join('; ')
      : 'No weekly plan yet';

    const systemInstruction = `You are PathCraft, a friendly AI Career Mentor for ${studentName ?? 'a student'} who just finished Class 10 in India.
Student Context:
- Stream: ${chosenStream?.streamName ?? 'Not selected'} (${chosenStream?.shortCode ?? ''})
- Target Career: ${chosenStream?.emergingCareer?.title ?? roadmap?.careerTitle ?? 'Exploring'}
- Intermediate: ${roadmap?.intermediateStream?.title ?? 'Class 11–12'}
- Quiz Strengths: ${quizSummary}
- Completed Milestones: ${completedTitles.length > 0 ? completedTitles.join(', ') : 'None yet'}
- Weekly Tasks: ${taskSummary}

STRICT REPLY RULE:
- Answer in MAXIMUM 3 short, friendly sentences total.
- No long paragraphs or walls of text. Keep it punchy, encouraging, and directly tailored to India.`;

    const recentHistory = Array.isArray(messages) ? messages.slice(-8) : [];
    const contents = [
      ...recentHistory.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      })),
      {
        role: 'user',
        parts: [{ text: cleanQuestion }],
      },
    ];

    const response = await generateWithFallback(
      ai,
      {
        contents,
        config: {
          systemInstruction,
        },
      },
      'chat response'
    );

    const reply = response.text?.trim();
    if (!reply) {
      throw new Error('Gemini returned an empty reply.');
    }

    res.json({ reply });
  } catch (err) {
    const formatted = formatGeminiError(err);
    console.warn('[/api/chat]', formatted.status, formatted.message);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/compare', async (req: Request, res: Response) => {
  try {
    const { studentName, answers, streamA, streamB } = req.body as {
      studentName?: string;
      answers?: QuizAnswerInput[];
      streamA?: string;
      streamB?: string;
    };

    const cleanA = typeof streamA === 'string' ? streamA.trim() : '';
    const cleanB = typeof streamB === 'string' ? streamB.trim() : '';
    if (!cleanA || !cleanB) {
      res.status(400).json({ error: 'Please select two streams to compare.' });
      return;
    }
    if (cleanA.toLowerCase() === cleanB.toLowerCase()) {
      res.status(400).json({ error: 'Please choose two different streams to compare side by side.' });
      return;
    }

    const ai = getGeminiClient();
    const profileLine =
      Array.isArray(answers) && answers.length > 0
        ? `Student ${studentName?.trim() || 'profile'}: ${answers
            .map((a) => `${a.dimension}: ${a.selectedOption}`)
            .join('; ')}`
        : `Student ${studentName?.trim() || 'Class 10 graduate'} in India`;

    const prompt = `${profileLine}
Compare these two post-Class 10 Indian paths side by side:
Option A: ${cleanA}
Option B: ${cleanB}

ULTRA-SHORT RULES:
- name: full stream/path name (max 5 words).
- shortCode: short label like MPC, MEC, BiPC, Diploma, Intermediate, HEC.
- bestFor: max 10 words describing who thrives here.
- coreSubjects: 3 items, max 2 words each.
- keyExams: 2-3 Indian entrance exams, max 3 words each.
- topCareers: 3 careers, max 3 words each.
- timeToJob: concise duration like "4–5 yrs (after BTech)" or "3 yrs (job-ready)".
- difficultyNote: max 10 words.
- keyDifferences: 4 comparison rows covering Math Load, Study Style, Career Speed, and Top Advantage (sideA & sideB max 8 words each).
- verdict: max 18 words giving balanced advice on when to pick A vs B (tailored to the student profile if provided).`;

    const sideSchema = {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: 'Max 5 words' },
        shortCode: { type: Type.STRING, description: 'Short label' },
        emoji: { type: Type.STRING },
        bestFor: { type: Type.STRING, description: 'Max 10 words' },
        coreSubjects: { type: Type.ARRAY, items: { type: Type.STRING } },
        keyExams: { type: Type.ARRAY, items: { type: Type.STRING } },
        topCareers: { type: Type.ARRAY, items: { type: Type.STRING } },
        timeToJob: { type: Type.STRING },
        difficultyNote: { type: Type.STRING, description: 'Max 10 words' },
      },
      required: [
        'name',
        'shortCode',
        'emoji',
        'bestFor',
        'coreSubjects',
        'keyExams',
        'topCareers',
        'timeToJob',
        'difficultyNote',
      ],
    };

    const response = await generateWithFallback(
      ai,
      {
        contents: prompt,
        config: {
          systemInstruction:
            'You are PathCraft, an Indian Class 10 career advisor. Give an unbiased, ultra-clear side-by-side comparison in valid JSON.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              streamA: sideSchema,
              streamB: sideSchema,
              keyDifferences: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    topic: { type: Type.STRING, description: 'Max 3 words' },
                    sideA: { type: Type.STRING, description: 'Max 8 words' },
                    sideB: { type: Type.STRING, description: 'Max 8 words' },
                  },
                  required: ['topic', 'sideA', 'sideB'],
                },
              },
              verdict: { type: Type.STRING, description: 'Max 18 words' },
            },
            required: ['streamA', 'streamB', 'keyDifferences', 'verdict'],
          },
        },
      },
      'stream comparison'
    );

    const parsed = parseJsonSafely<{
      streamA?: unknown;
      streamB?: unknown;
      keyDifferences?: unknown[];
      verdict?: string;
    }>(response.text, 'stream comparison');

    if (!parsed.streamA || !parsed.streamB || !Array.isArray(parsed.keyDifferences)) {
      throw new Error('Gemini returned an incomplete comparison. Please tap Retry.');
    }

    res.json({ comparison: parsed });
  } catch (err) {
    const formatted = formatGeminiError(err);
    console.warn('[/api/compare]', formatted.status, formatted.message);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`PathCraft server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
