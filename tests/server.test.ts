import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';

const generateContent = vi.hoisted(() => vi.fn());

// Mock Gemini so tests never use a real API key or network.
vi.mock('@google/genai', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@google/genai')>();
  return {
    ...actual,
    GoogleGenAI: class {
      models = { generateContent };
    },
  };
});

// Mock Vite's dev middleware so the server starts quickly in tests.
vi.mock('vite', () => ({
  createServer: async () => ({
    middlewares: (_req: unknown, _res: unknown, next: () => void) => next(),
  }),
}));

const PORT = 4789;
const BASE = `http://127.0.0.1:${PORT}`;

async function post(path: string, body: unknown) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
}

const answers = Array.from({ length: 8 }, (_, i) => ({
  questionId: `q${i + 1}`,
  dimension: 'Interest',
  question: `Question ${i + 1}`,
  selectedOption: 'Option',
  selectedDetail: 'Detail',
}));

const fullRec = {
  id: 's1',
  emoji: '🚀',
  shortCode: 'MPC',
  streamName: 'Maths Physics Chemistry',
  tagline: 'Build the future',
  fitScore: 90,
  whyItFits: 'Strong in maths',
  emergingCareer: { emoji: '🤖', title: 'AI Engineer', summary: 'Builds AI systems' },
  keySubjects: ['Maths', 'Physics', 'Chemistry', 'CS', 'Extra'],
};

const chosenStream = {
  shortCode: 'MPC',
  streamName: 'Maths Physics Chemistry',
  emergingCareer: { title: 'AI Engineer' },
};

const milestones = [
  { id: 'm1', horizon: 'Now', title: 'Learn basics' },
  { id: 'm2', horizon: '1 Year', title: 'Build project' },
];

const task = (n: number) => ({
  id: `t${n}`,
  emoji: '📘',
  title: `Task ${n}`,
  category: 'Free Course',
  minutesChip: '45 mins',
  description: 'Do this',
  resourceHint: 'NPTEL',
});

beforeAll(async () => {
  process.env.PORT = String(PORT);
  process.env.GEMINI_API_KEY = 'test-key';
  await import('../server');
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return;
    } catch {
      // server not ready yet
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('Server did not start');
});

beforeEach(() => {
  generateContent.mockReset();
});

describe('health check', () => {
  it('returns ok', async () => {
    const res = await fetch(`${BASE}/api/health`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });
});

describe('POST /api/discover', () => {
  it('rejects a missing name', async () => {
    const { status, data } = await post('/api/discover', { studentName: '  ', answers });
    expect(status).toBe(400);
    expect(data.error).toMatch(/first name/i);
  });

  it('rejects a name longer than 80 characters', async () => {
    const { status } = await post('/api/discover', { studentName: 'a'.repeat(81), answers });
    expect(status).toBe(400);
  });

  it('requires exactly 8 answers', async () => {
    const { status, data } = await post('/api/discover', {
      studentName: 'Aarav',
      answers: answers.slice(0, 5),
    });
    expect(status).toBe(400);
    expect(data.error).toMatch(/8 quiz answers/i);
  });

  it('returns at most 3 recommendations and trims subjects to 4', async () => {
    generateContent.mockResolvedValue({
      text: JSON.stringify({ recommendations: [fullRec, fullRec, fullRec, fullRec] }),
    });
    const { status, data } = await post('/api/discover', { studentName: 'Aarav', answers });
    expect(status).toBe(200);
    expect(data.recommendations).toHaveLength(3);
    expect(data.recommendations[0].keySubjects).toHaveLength(4);
  });

  it('parses JSON wrapped in markdown code fences', async () => {
    generateContent.mockResolvedValue({
      text: '```json\n' + JSON.stringify({ recommendations: [fullRec] }) + '\n```',
    });
    const { status, data } = await post('/api/discover', { studentName: 'Aarav', answers });
    expect(status).toBe(200);
    expect(data.recommendations[0].streamName).toBe('Maths Physics Chemistry');
  });

  it('fills safe defaults for missing fields', async () => {
    generateContent.mockResolvedValue({
      text: JSON.stringify({ recommendations: [{}] }),
    });
    const { status, data } = await post('/api/discover', { studentName: 'Aarav', answers });
    expect(status).toBe(200);
    const rec = data.recommendations[0];
    expect(rec.id).toBe('stream-1');
    expect(rec.fitScore).toBe(85);
    expect(rec.streamName).toBe('Recommended Stream');
    expect(rec.keySubjects).toEqual([]);
  });

  it('returns an error when the AI reply is not valid JSON', async () => {
    generateContent.mockResolvedValue({ text: 'this is not json' });
    const { status, data } = await post('/api/discover', { studentName: 'Aarav', answers });
    expect(status).toBe(502);
    expect(data.error).toMatch(/Failed to parse/i);
  });

  it('returns an error when the recommendations list is empty', async () => {
    generateContent.mockResolvedValue({ text: JSON.stringify({ recommendations: [] }) });
    const { status, data } = await post('/api/discover', { studentName: 'Aarav', answers });
    expect(status).toBe(502);
    expect(data.error).toMatch(/empty recommendations/i);
  });
});

describe('POST /api/roadmap', () => {
  it('requires a name and a chosen stream', async () => {
    const { status } = await post('/api/roadmap', { studentName: 'Aarav' });
    expect(status).toBe(400);
  });

  it('returns the roadmap from Gemini', async () => {
    generateContent.mockResolvedValue({
      text: JSON.stringify({ careerTitle: 'AI Engineer', milestones }),
    });
    const { status, data } = await post('/api/roadmap', {
      studentName: 'Aarav',
      answers,
      chosenStream,
    });
    expect(status).toBe(200);
    expect(data.roadmap.careerTitle).toBe('AI Engineer');
    expect(data.roadmap.milestones).toHaveLength(2);
  });

  it('returns an error when milestones are missing', async () => {
    generateContent.mockResolvedValue({ text: JSON.stringify({ careerTitle: 'X' }) });
    const { status, data } = await post('/api/roadmap', {
      studentName: 'Aarav',
      chosenStream,
    });
    expect(status).toBe(502);
    expect(data.error).toMatch(/without milestones/i);
  });
});

describe('POST /api/weekly-plan', () => {
  it('requires the full student profile and roadmap', async () => {
    const { status } = await post('/api/weekly-plan', { studentName: 'Aarav' });
    expect(status).toBe(400);
  });

  it('returns at most 5 tasks', async () => {
    generateContent.mockResolvedValue({
      text: JSON.stringify({ tasks: [1, 2, 3, 4, 5, 6, 7].map(task) }),
    });
    const { status, data } = await post('/api/weekly-plan', {
      studentName: 'Aarav',
      chosenStream,
      roadmap: { careerTitle: 'AI Engineer', milestones },
      completedMilestoneIds: ['m1'],
    });
    expect(status).toBe(200);
    expect(data.tasks).toHaveLength(5);
  });

  it('sends ticked milestones to Gemini so the plan adapts', async () => {
    generateContent.mockResolvedValue({
      text: JSON.stringify({ tasks: [1, 2, 3, 4].map(task) }),
    });
    await post('/api/weekly-plan', {
      studentName: 'Aarav',
      chosenStream,
      roadmap: { careerTitle: 'AI Engineer', milestones },
      completedMilestoneIds: ['m1'],
    });
    const prompt = generateContent.mock.calls[0][0].contents as string;
    expect(prompt).toContain('[Now] Learn basics');
    expect(prompt).toContain('Upcoming: [1 Year] Build project');
  });

  it('returns an error when fewer than 3 tasks come back', async () => {
    generateContent.mockResolvedValue({ text: JSON.stringify({ tasks: [task(1)] }) });
    const { status, data } = await post('/api/weekly-plan', {
      studentName: 'Aarav',
      chosenStream,
      roadmap: { careerTitle: 'AI Engineer', milestones },
    });
    expect(status).toBe(502);
    expect(data.error).toMatch(/fewer than 3/i);
  });
});

describe('POST /api/chat', () => {
  it('rejects an empty question', async () => {
    const { status, data } = await post('/api/chat', { question: '   ' });
    expect(status).toBe(400);
    expect(data.error).toMatch(/type a question/i);
  });

  it('returns the mentor reply', async () => {
    generateContent.mockResolvedValue({ text: ' Start with one small project! ' });
    const { status, data } = await post('/api/chat', {
      studentName: 'Aarav',
      question: 'What should I do first?',
      messages: [{ role: 'assistant', content: 'Hi Aarav!' }],
    });
    expect(status).toBe(200);
    expect(data.reply).toBe('Start with one small project!');
  });
});

describe('POST /api/compare', () => {
  const side = (name: string) => ({
    name,
    shortCode: 'X',
    emoji: '📘',
    bestFor: 'Curious students',
    coreSubjects: ['A', 'B', 'C'],
    keyExams: ['Exam 1'],
    topCareers: ['Career 1'],
    timeToJob: '4 yrs',
    difficultyNote: 'Moderate',
  });

  it('requires two streams', async () => {
    const { status, data } = await post('/api/compare', { streamA: 'MPC' });
    expect(status).toBe(400);
    expect(data.error).toMatch(/two streams/i);
  });

  it('rejects comparing a stream with itself, ignoring case', async () => {
    const { status, data } = await post('/api/compare', { streamA: 'MPC', streamB: ' mpc ' });
    expect(status).toBe(400);
    expect(data.error).toMatch(/two different streams/i);
  });

  it('returns a side by side comparison', async () => {
    generateContent.mockResolvedValue({
      text: JSON.stringify({
        streamA: side('MPC'),
        streamB: side('BiPC'),
        keyDifferences: [{ topic: 'Math Load', sideA: 'High', sideB: 'Low' }],
        verdict: 'Pick MPC for maths, BiPC for biology.',
      }),
    });
    const { status, data } = await post('/api/compare', { streamA: 'MPC', streamB: 'BiPC' });
    expect(status).toBe(200);
    expect(data.comparison.streamA.name).toBe('MPC');
    expect(data.comparison.keyDifferences).toHaveLength(1);
  });

  it('returns an error for an incomplete comparison', async () => {
    generateContent.mockResolvedValue({ text: JSON.stringify({ verdict: 'only this' }) });
    const { status, data } = await post('/api/compare', { streamA: 'MPC', streamB: 'BiPC' });
    expect(status).toBe(502);
    expect(data.error).toMatch(/incomplete comparison/i);
  });
});

// Keep this block last: quota errors put models on cooldown for the rest of the run.
describe('Gemini error handling', () => {
  it('shows a friendly message when the quota is exhausted', async () => {
    generateContent.mockRejectedValue(new Error('429 RESOURCE_EXHAUSTED'));
    const { status, data } = await post('/api/chat', { question: 'Hello?' });
    expect(status).toBe(429);
    expect(data.error).toMatch(/quota/i);
  });
});
