import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  Columns2,
  Compass,
  Map,
  RefreshCw,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { QUIZ_QUESTIONS } from '../data/quizQuestions.ts';
import type {
  QuizAnswer,
  StreamComparison,
  StreamComparisonSide,
  StreamRecommendation,
} from '../types/pathpilot.ts';
import { StreamComparePanel } from './StreamComparePanel.tsx';

interface DiscoverStepProps {
  studentName: string;
  onNameChange: (name: string) => void;
  answers: QuizAnswer[];
  onAnswersChange: (answers: QuizAnswer[]) => void;
  recommendations: StreamRecommendation[];
  selectedStream: StreamRecommendation | null;
  isLoading: boolean;
  error: string | null;
  comparison: StreamComparison | null;
  isComparing: boolean;
  compareError: string | null;
  onSubmitQuiz: (name: string, finalAnswers: QuizAnswer[]) => void;
  onSelectStream: (stream: StreamRecommendation) => void;
  onRetakeQuiz: () => void;
  onCompareStreams: (streamA: string, streamB: string) => void;
  onPickComparedStream: (side: StreamComparisonSide) => void;
}

const STREAM_BADGE_COLORS = [
  'bg-teal-100 text-teal-900 border-teal-200',
  'bg-emerald-100 text-emerald-900 border-emerald-200',
  'bg-orange-100 text-orange-900 border-orange-200',
];

const JOURNEY_PREVIEW_STEPS: {
  stepNum: string;
  icon: LucideIcon;
  iconBg: string;
  title: string;
  detail: string;
}[] = [
  {
    stepNum: '01',
    icon: Compass,
    iconBg: 'bg-teal-50 text-[#0F766E] border-teal-200/80',
    title: 'Discover Your Fit',
    detail: 'Compare your top 3 Indian streams with fit scores out of 100.',
  },
  {
    stepNum: '02',
    icon: Map,
    iconBg: 'bg-orange-50 text-orange-700 border-orange-200/80',
    title: 'Build Your Roadmap',
    detail: 'Class 11 subjects, key entrance exams, degrees & 5-year milestones.',
  },
  {
    stepNum: '03',
    icon: Bot,
    iconBg: 'bg-[#FFF1EE] text-[#C9442D] border-[#FFD5CD]',
    title: 'AI Career Agent',
    detail: 'Weekly action plan tasks and mentor chat tailored to your profile.',
  },
];

const POPULAR_STREAMS = [
  { code: 'MPC', focus: 'Engineering & Tech' },
  { code: 'BiPC', focus: 'Medicine & Biotech' },
  { code: 'MEC / CEC', focus: 'Commerce & Finance' },
  { code: 'Polytechnic', focus: 'Applied Diplomas' },
  { code: 'HEC', focus: 'Policy & Humanities' },
  { code: 'Design', focus: 'Product & Media' },
];

export function DiscoverStep({
  studentName,
  onNameChange,
  answers,
  onAnswersChange,
  recommendations,
  selectedStream,
  isLoading,
  error,
  comparison,
  isComparing,
  compareError,
  onSubmitQuiz,
  onSelectStream,
  onRetakeQuiz,
  onCompareStreams,
  onPickComparedStream,
}: DiscoverStepProps) {
  const [hasStartedQuiz, setHasStartedQuiz] = useState<boolean>(
    answers.length > 0 || recommendations.length > 0
  );
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState<number>(0);
  const [nameError, setNameError] = useState<string>('');
  const [showWelcomeCompare, setShowWelcomeCompare] = useState<boolean>(false);
  const compareSectionRef = useRef<HTMLDivElement | null>(null);

  const handleStartQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = studentName.trim();
    if (!trimmed) {
      setNameError('Enter your first name to start.');
      return;
    }
    setNameError('');
    setHasStartedQuiz(true);
    setCurrentQuestionIdx(0);
  };

  const currentQuestion = QUIZ_QUESTIONS[currentQuestionIdx];
  const currentAnswer = answers.find((a) => a.questionId === currentQuestion?.id);

  const handleSelectOption = (optionLabel: string, optionDetail: string) => {
    if (!currentQuestion) return;
    const nextAnswer: QuizAnswer = {
      questionId: currentQuestion.id,
      dimension: currentQuestion.dimension,
      question: currentQuestion.prompt,
      selectedOption: optionLabel,
      selectedDetail: optionDetail,
    };

    const updated = answers.filter((a) => a.questionId !== currentQuestion.id);
    updated.push(nextAnswer);
    onAnswersChange(updated);
  };

  const handleNextQuestion = () => {
    if (!currentAnswer) return;
    if (currentQuestionIdx < QUIZ_QUESTIONS.length - 1) {
      setCurrentQuestionIdx((prev) => prev + 1);
    } else {
      const orderedAnswers = QUIZ_QUESTIONS.map((q) =>
        answers.find((a) => a.questionId === q.id)
      ).filter((a): a is QuizAnswer => Boolean(a));
      onSubmitQuiz(studentName.trim(), orderedAnswers);
    }
  };

  const handlePrevQuestion = () => {
    if (currentQuestionIdx > 0) {
      setCurrentQuestionIdx((prev) => prev - 1);
    } else {
      setHasStartedQuiz(false);
    }
  };

  const handleResetToQuiz = () => {
    onRetakeQuiz();
    setHasStartedQuiz(true);
    setCurrentQuestionIdx(0);
  };

  // Loading Skeleton Cards
  if (isLoading) {
    return (
      <section className="w-full py-8 px-4 sm:px-6 lg:px-10 space-y-6" aria-busy="true">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-teal-100 flex items-center justify-center text-2xl mx-auto">
            🔮
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#132A28]">
            Finding matches for {studentName.trim()}...
          </h2>
          <p className="text-sm text-teal-800/70">Matching your interests across Indian Class 11 streams.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="bg-white border border-teal-900/10 rounded-[28px] p-6 space-y-4 shadow-[0_8px_28px_-8px_rgba(15,118,110,0.1)] animate-pulse"
            >
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-teal-100/70" />
                <div className="w-20 h-6 rounded-full bg-teal-100/70" />
              </div>
              <div className="h-2 w-full rounded-full bg-teal-100/60" />
              <div className="h-6 w-3/4 rounded-xl bg-teal-100/70" />
              <div className="h-4 w-full rounded-lg bg-slate-100" />
              <div className="h-11 w-full rounded-2xl bg-[#FFE4DE] mt-4" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  // Error State with Retry Button
  if (error && recommendations.length === 0) {
    return (
      <section className="max-w-xl mx-auto py-10 px-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          role="alert"
          className="bg-white border-2 border-red-200 rounded-[28px] p-6 sm:p-8 shadow-[0_8px_28px_-8px_rgba(15,118,110,0.1)]"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex-1">
              <h2 className="text-lg font-bold text-[#132A28]">Could not load quiz results</h2>
              <p className="mt-1 text-sm text-slate-600 leading-snug">{error}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const orderedAnswers = QUIZ_QUESTIONS.map((q) =>
                      answers.find((a) => a.questionId === q.id)
                    ).filter((a): a is QuizAnswer => Boolean(a));
                    onSubmitQuiz(studentName.trim(), orderedAnswers);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#E2543B] hover:bg-[#C9442D] rounded-2xl transition-colors min-h-[44px] cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  <span>Retry</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHasStartedQuiz(true);
                    setCurrentQuestionIdx(QUIZ_QUESTIONS.length - 1);
                  }}
                  className="px-4 py-2.5 text-sm font-bold text-teal-900 bg-teal-50 hover:bg-teal-100 rounded-2xl transition-colors min-h-[44px] cursor-pointer"
                >
                  Review Answers
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </section>
    );
  }

  // 3 Stream Recommendation Cards
  if (recommendations.length > 0) {
    return (
      <section className="w-full py-6 sm:py-8 px-4 sm:px-6 lg:px-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              className="w-11 h-11 rounded-2xl bg-teal-100 flex items-center justify-center text-2xl shrink-0"
              aria-hidden="true"
            >
              ✨
            </span>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#132A28]">
                Top 3 Matches for {studentName.trim()}
              </h1>
              <p className="text-sm text-teal-900/70">
                A starting point, not a decision. You can explore any path.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => {
                compareSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                if (!comparison && !isComparing && recommendations.length >= 2) {
                  onCompareStreams(
                    `${recommendations[0].shortCode} — ${recommendations[0].streamName}`,
                    `${recommendations[1].shortCode} — ${recommendations[1].streamName}`
                  );
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-[#0F766E] bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded-2xl transition-colors min-h-[44px] cursor-pointer"
            >
              <Columns2 className="w-4 h-4" aria-hidden="true" />
              <span>Compare 2 Streams</span>
            </button>

            <button
              type="button"
              onClick={handleResetToQuiz}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-teal-900 bg-white border border-teal-900/15 hover:bg-teal-50 rounded-2xl transition-colors min-h-[44px] cursor-pointer shadow-xs"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Retake Quiz</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
          {recommendations.map((rec, index) => {
            const isSelected = selectedStream?.id === rec.id;
            const boundedScore = Math.max(0, Math.min(100, Math.round(rec.fitScore)));
            const badgeStyle = STREAM_BADGE_COLORS[index % STREAM_BADGE_COLORS.length];

            return (
              <motion.article
                key={rec.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.08, ease: [0.16, 1, 0.3, 1] }}
                className={`flex flex-col justify-between bg-white rounded-[28px] border-2 p-5 sm:p-6 shadow-[0_8px_28px_-8px_rgba(15,118,110,0.12)] transition-colors ${
                  isSelected ? 'border-[#0F766E] ring-2 ring-teal-200' : 'border-teal-900/10'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-100 flex items-center justify-center text-2xl shrink-0"
                        aria-hidden="true"
                      >
                        {rec.emoji}
                      </span>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold border ${badgeStyle}`}
                      >
                        {rec.shortCode}
                      </span>
                    </div>

                    <span className="font-mono text-sm font-bold text-[#0F766E] tabular-nums">
                      {boundedScore}/100 Fit
                    </span>
                  </div>

                  {/* Animated Deep Teal Fit Bar */}
                  <div className="mt-3 h-2 w-full bg-teal-50 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-[#0F766E] to-[#14B8A6] rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${boundedScore}%` }}
                      transition={{ duration: 0.65, delay: 0.15 + index * 0.08, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </div>

                  <h2 className="mt-4 text-lg sm:text-xl font-bold text-[#132A28] leading-snug">
                    {rec.streamName}
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-slate-500 leading-snug">
                    {rec.tagline}
                  </p>

                  {/* Why It Fits */}
                  <div className="mt-4 pt-3.5 border-t border-teal-900/10">
                    <div className="text-xs font-bold text-[#0F766E]">Why it fits</div>
                    <p className="mt-1 text-xs sm:text-sm text-slate-700 leading-snug">
                      {rec.whyItFits}
                    </p>
                  </div>

                  {/* Emerging Career Spotlight */}
                  <div className="mt-3.5 rounded-2xl bg-purple-50/80 border border-purple-200 p-3.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-purple-800">
                      <span aria-hidden="true">{rec.emergingCareer.emoji}</span>
                      <span>Emerging Career: {rec.emergingCareer.title}</span>
                    </div>
                    <p className="mt-1 text-xs text-purple-900/80 leading-snug">
                      {rec.emergingCareer.summary}
                    </p>
                  </div>

                  {/* Key Subject Chips */}
                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {rec.keySubjects.map((sub) => (
                      <span
                        key={sub}
                        className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200"
                      >
                        {sub}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectStream(rec)}
                  className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-bold rounded-2xl transition-colors min-h-[48px] cursor-pointer shadow-xs bg-[#E2543B] hover:bg-[#C9442D] text-white"
                >
                  {isSelected ? (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>Open Roadmap</span>
                    </>
                  ) : (
                    <>
                      <span>Pick This Path</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </motion.article>
            );
          })}
        </div>

        <div ref={compareSectionRef} className="pt-2">
          <StreamComparePanel
            studentName={studentName}
            recommendations={recommendations}
            comparison={comparison}
            isLoading={isComparing}
            error={compareError}
            onCompare={onCompareStreams}
            onPickComparedStream={onPickComparedStream}
          />
        </div>
      </section>
    );
  }

  // Welcome Screen + Name Input
  if (!hasStartedQuiz) {
    return (
      <section className="w-full py-6 sm:py-10 px-4 sm:px-6 lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="w-full bg-white border border-teal-900/12 rounded-3xl overflow-hidden shadow-[0_12px_36px_-12px_rgba(15,118,110,0.12)] grid grid-cols-1 lg:grid-cols-12 items-stretch"
        >
          <div className="lg:col-span-6 p-7 sm:p-10 lg:p-14 flex flex-col justify-center">
            <p className="text-xs sm:text-sm font-semibold text-[#0F766E] tracking-tight">
              PathCraft — your career saarthi · India
            </p>

            <h1 className="mt-3 text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-[#132A28] leading-[1.14] max-w-xl">
              Choose your Class 11 stream with clarity
            </h1>
            <p className="mt-3.5 text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg">
              Answer 8 short questions to compare matching Indian streams, map key entrance exams, and organize weekly study goals.
            </p>

            <form onSubmit={handleStartQuiz} className="mt-7 max-w-md space-y-3.5" noValidate>
              <div>
                <label htmlFor="student-name" className="block text-sm font-semibold text-[#132A28]">
                  Student first name
                </label>
                <input
                  id="student-name"
                  type="text"
                  value={studentName}
                  onChange={(e) => {
                    onNameChange(e.target.value);
                    if (nameError) setNameError('');
                  }}
                  placeholder="Enter your first name (e.g., Aarav)"
                  maxLength={60}
                  autoComplete="given-name"
                  className="mt-1.5 w-full px-4 py-3 text-base text-[#132A28] bg-[#FAF7F2] border border-teal-900/20 rounded-xl placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E] focus:bg-white min-h-[48px] transition-colors"
                />
                {nameError && (
                  <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                    {nameError}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#E2543B] hover:bg-[#C9442D] rounded-xl transition-colors min-h-[48px] cursor-pointer shadow-xs"
                >
                  <span>Start 8-Question Assessment</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowWelcomeCompare((prev) => !prev)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-[#0F766E] bg-teal-50/80 hover:bg-teal-100/80 border border-teal-200 rounded-xl transition-colors min-h-[48px] cursor-pointer"
                >
                  <Columns2 className="w-4 h-4" aria-hidden="true" />
                  <span>{showWelcomeCompare ? 'Hide Comparison' : 'Compare 2 Streams'}</span>
                </button>
              </div>
            </form>

            <div className="mt-7 pt-5 border-t border-slate-200/80 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-slate-500 font-medium">
              <span>No sign-up needed</span>
              <span aria-hidden="true">·</span>
              <span>8 quick questions</span>
              <span aria-hidden="true">·</span>
              <span>Personalized 5-year roadmap</span>
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#F6F9F8] border-t lg:border-t-0 lg:border-l border-slate-200/80 p-7 sm:p-10 lg:p-12 flex flex-col justify-between gap-7">
            <div>
              <h2 className="text-sm font-semibold text-[#0F766E]">
                How PathCraft works
              </h2>

              <div className="mt-5 divide-y divide-slate-200/75">
                {JOURNEY_PREVIEW_STEPS.map((item) => {
                  const StepIcon = item.icon;
                  return (
                    <div key={item.title} className="py-4 first:pt-0 last:pb-0 flex items-start gap-4">
                      <span
                        className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${item.iconBg}`}
                        aria-hidden="true"
                      >
                        <StepIcon className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-teal-800/70">
                            {item.stepNum}
                          </span>
                          <h3 className="text-base font-bold text-[#132A28] leading-snug">
                            {item.title}
                          </h3>
                        </div>
                        <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
                          {item.detail}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-5 border-t border-slate-200/80">
              <p className="text-xs font-semibold text-slate-500 mb-3">
                Covered post-Class 10 pathways
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {POPULAR_STREAMS.map((stream) => (
                  <div
                    key={stream.code}
                    className="rounded-xl bg-white border border-slate-200/90 px-3 py-2.5"
                  >
                    <div className="font-display text-xs sm:text-sm font-bold text-[#132A28]">
                      {stream.code}
                    </div>
                    <div className="text-[11px] text-slate-500 leading-tight mt-0.5">
                      {stream.focus}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>

        {showWelcomeCompare && (
          <div className="mt-6">
            <StreamComparePanel
              studentName={studentName}
              recommendations={recommendations}
              comparison={comparison}
              isLoading={isComparing}
              error={compareError}
              onCompare={onCompareStreams}
              onPickComparedStream={onPickComparedStream}
            />
          </div>
        )}
      </section>
    );
  }

  // 8-Question Quiz
  const progressPercent = ((currentQuestionIdx + 1) / QUIZ_QUESTIONS.length) * 100;

  return (
    <section className="w-full py-6 sm:py-10 px-4 sm:px-6 lg:px-10">
      <div className="max-w-3xl mx-auto bg-white border border-teal-900/10 rounded-[28px] p-5 sm:p-8 shadow-[0_8px_28px_-8px_rgba(15,118,110,0.12)]">
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="inline-flex items-center gap-2 font-bold text-[#0F766E] bg-teal-50 border border-teal-200 px-3 py-1.5 rounded-2xl">
            <span className="text-base leading-none" aria-hidden="true">{currentQuestion.emoji}</span>
            <span>{currentQuestion.dimension}</span>
          </span>
          <span className="font-mono font-bold text-teal-800/70 tabular-nums">
            {currentQuestionIdx + 1} / {QUIZ_QUESTIONS.length}
          </span>
        </div>

        <div className="mt-3 h-2 w-full bg-teal-50 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-[#0F766E] to-[#14B8A6] rounded-full"
            initial={false}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestion.id}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            <h2 className="mt-5 text-xl sm:text-2xl font-bold text-[#132A28] leading-snug">
              {currentQuestion.prompt}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-500">{currentQuestion.helperText}</p>

            <div className="mt-5 space-y-2.5" role="radiogroup" aria-label={currentQuestion.prompt}>
              {currentQuestion.options.map((opt) => {
                const isSelected = currentAnswer?.selectedOption === opt.label;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleSelectOption(opt.label, opt.detail)}
                    className={`w-full text-left p-3.5 sm:p-4 rounded-2xl border-2 transition-all flex items-center gap-3.5 min-h-[56px] cursor-pointer ${
                      isSelected
                        ? 'bg-teal-50/70 border-[#0F766E] text-[#132A28] shadow-xs'
                        : 'bg-white border-slate-200 hover:border-teal-300 text-[#132A28]'
                    }`}
                  >
                    <span className="w-10 h-10 rounded-xl bg-[#FAF7F2] flex items-center justify-center text-xl leading-none shrink-0" aria-hidden="true">
                      {opt.emoji}
                    </span>
                    <span className="flex-1 text-sm sm:text-base font-semibold leading-snug">
                      {opt.label}
                    </span>
                    {isSelected && (
                      <span className="w-6 h-6 rounded-full bg-[#0F766E] text-white flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="mt-6 pt-4 border-t border-teal-900/10 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handlePrevQuestion}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-bold text-teal-900 hover:bg-teal-50 rounded-2xl transition-colors min-h-[44px] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back</span>
          </button>

          <button
            type="button"
            disabled={!currentAnswer}
            onClick={handleNextQuestion}
            className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold rounded-2xl transition-colors min-h-[44px] ${
              currentAnswer
                ? 'bg-[#E2543B] hover:bg-[#C9442D] text-white cursor-pointer shadow-xs'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <span>
              {currentQuestionIdx === QUIZ_QUESTIONS.length - 1 ? 'See My 3 Matches' : 'Next'}
            </span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
