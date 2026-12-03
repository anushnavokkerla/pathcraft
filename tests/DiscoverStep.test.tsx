// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { DiscoverStep } from '../src/components/DiscoverStep.tsx';
import { QUIZ_QUESTIONS } from '../src/data/quizQuestions.ts';

// Plain stand-in for the animation library so tests run in jsdom.
vi.mock('motion/react', async () => {
  const React = await import('react');
  const animationProps = new Set(['initial', 'animate', 'exit', 'transition', 'whileHover', 'whileTap']);
  const motion = new Proxy(
    {},
    {
      get: (_target, tag: string) => (props: Record<string, unknown>) => {
        const clean: Record<string, unknown> = {};
        for (const [key, value] of Object.entries(props)) {
          if (!animationProps.has(key)) clean[key] = value;
        }
        return React.createElement(tag, clean);
      },
    }
  );
  return { motion, AnimatePresence: ({ children }: { children: unknown }) => children };
});

// The compare panel has its own logic and is not under test here.
vi.mock('../src/components/StreamComparePanel.tsx', () => ({
  StreamComparePanel: () => null,
}));

window.HTMLElement.prototype.scrollIntoView = vi.fn();

afterEach(() => cleanup());

const N = QUIZ_QUESTIONS.length;

const allAnswers = QUIZ_QUESTIONS.map((q) => ({
  questionId: q.id,
  dimension: q.dimension,
  question: q.prompt,
  selectedOption: q.options[0].label,
  selectedDetail: q.options[0].detail,
}));

const makeRec = (n: number, fitScore = 90) => ({
  id: `s${n}`,
  emoji: '🚀',
  shortCode: `CODE${n}`,
  streamName: `Stream ${n}`,
  tagline: `Tagline ${n}`,
  fitScore,
  whyItFits: `Fits reason ${n}`,
  emergingCareer: { emoji: '🤖', title: `Career ${n}`, summary: `Summary ${n}` },
  keySubjects: ['Maths', 'Physics'],
});

function renderStep(overrides: Record<string, unknown> = {}) {
  const props = {
    studentName: 'Aarav',
    onNameChange: vi.fn(),
    answers: [],
    onAnswersChange: vi.fn(),
    recommendations: [],
    selectedStream: null,
    isLoading: false,
    error: null,
    comparison: null,
    isComparing: false,
    compareError: null,
    onSubmitQuiz: vi.fn(),
    onSelectStream: vi.fn(),
    onRetakeQuiz: vi.fn(),
    onCompareStreams: vi.fn(),
    onPickComparedStream: vi.fn(),
    ...overrides,
  };
  render(<DiscoverStep {...(props as any)} />);
  return props;
}

describe('welcome screen', () => {
  it('shows the app name, the name field and the start button', () => {
    renderStep();
    expect(screen.getByText(/your career saarthi/i)).toBeTruthy();
    expect(screen.getByLabelText(/student first name/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /start 8-question assessment/i })).toBeTruthy();
  });

  it('asks for a name when it is empty', () => {
    renderStep({ studentName: '   ' });
    fireEvent.click(screen.getByRole('button', { name: /start 8-question assessment/i }));
    expect(screen.getByRole('alert').textContent).toMatch(/enter your first name/i);
  });

  it('reports typing in the name field', () => {
    const props = renderStep({ studentName: '' });
    fireEvent.change(screen.getByLabelText(/student first name/i), { target: { value: 'Meera' } });
    expect(props.onNameChange).toHaveBeenCalledWith('Meera');
  });
});

describe('quiz', () => {
  it('starts on the first question with the Next button disabled', () => {
    renderStep();
    fireEvent.click(screen.getByRole('button', { name: /start 8-question assessment/i }));
    expect(screen.getByText(QUIZ_QUESTIONS[0].prompt)).toBeTruthy();
    expect(screen.getByText(new RegExp(`1 / ${N}`))).toBeTruthy();
    const next = screen.getByRole('button', { name: /^next$/i }) as HTMLButtonElement;
    expect(next.disabled).toBe(true);
  });

  it('records the selected option', () => {
    const props = renderStep();
    fireEvent.click(screen.getByRole('button', { name: /start 8-question assessment/i }));
    fireEvent.click(screen.getAllByRole('radio')[0]);
    expect(props.onAnswersChange).toHaveBeenCalledWith([
      expect.objectContaining({
        questionId: QUIZ_QUESTIONS[0].id,
        selectedOption: QUIZ_QUESTIONS[0].options[0].label,
      }),
    ]);
  });

  it('submits the trimmed name and all answers in order on the last question', () => {
    const props = renderStep({ studentName: '  Aarav  ', answers: allAnswers });
    for (let i = 0; i < N - 1; i++) {
      fireEvent.click(screen.getByRole('button', { name: /^next$/i }));
    }
    fireEvent.click(screen.getByRole('button', { name: /see my 3 matches/i }));
    expect(props.onSubmitQuiz).toHaveBeenCalledWith('Aarav', allAnswers);
  });
});

describe('loading and error states', () => {
  it('shows a loading state with the student name', () => {
    renderStep({ isLoading: true });
    expect(screen.getByText(/finding matches for aarav/i)).toBeTruthy();
  });

  it('shows the error and retries the submission', () => {
    const props = renderStep({ error: 'Gemini is busy', answers: allAnswers });
    expect(screen.getByRole('alert').textContent).toMatch(/gemini is busy/i);
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(props.onSubmitQuiz).toHaveBeenCalledWith('Aarav', allAnswers);
  });
});

describe('recommendations', () => {
  const recs = [makeRec(1), makeRec(2), makeRec(3, 150)];

  it('shows the top 3 matches with the "not a decision" note', () => {
    renderStep({ recommendations: recs });
    expect(screen.getByText(/top 3 matches for aarav/i)).toBeTruthy();
    expect(screen.getByText(/a starting point, not a decision/i)).toBeTruthy();
    expect(screen.getByText('Stream 1')).toBeTruthy();
    expect(screen.getByText('Stream 3')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /pick this path/i })).toHaveLength(3);
  });

  it('caps the fit score at 100', () => {
    renderStep({ recommendations: recs });
    expect(screen.getByText('100/100 Fit')).toBeTruthy();
  });

  it('lets the student pick a path', () => {
    const props = renderStep({ recommendations: recs });
    fireEvent.click(screen.getAllByRole('button', { name: /pick this path/i })[1]);
    expect(props.onSelectStream).toHaveBeenCalledWith(recs[1]);
  });

  it('shows Open Roadmap for the selected stream', () => {
    renderStep({ recommendations: recs, selectedStream: recs[0] });
    expect(screen.getByRole('button', { name: /open roadmap/i })).toBeTruthy();
  });

  it('compares the first two streams', () => {
    const props = renderStep({ recommendations: recs });
    fireEvent.click(screen.getByRole('button', { name: /compare 2 streams/i }));
    expect(props.onCompareStreams).toHaveBeenCalledWith('CODE1 — Stream 1', 'CODE2 — Stream 2');
  });

  it('lets the student retake the quiz', () => {
    const props = renderStep({ recommendations: recs });
    fireEvent.click(screen.getByRole('button', { name: /retake quiz/i }));
    expect(props.onRetakeQuiz).toHaveBeenCalled();
  });
});
