import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeftRight,
  ArrowRight,
  Columns2,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import type {
  StreamComparison,
  StreamComparisonSide,
  StreamRecommendation,
} from '../types/pathpilot.ts';

interface StreamComparePanelProps {
  studentName: string;
  recommendations: StreamRecommendation[];
  comparison: StreamComparison | null;
  isLoading: boolean;
  error: string | null;
  onCompare: (streamA: string, streamB: string) => void;
  onPickComparedStream?: (side: StreamComparisonSide) => void;
}

const DEFAULT_STREAM_OPTIONS = [
  'MPC (Maths, Physics, Chemistry)',
  'BiPC (Biology, Physics, Chemistry)',
  'MEC (Maths, Economics, Commerce)',
  'CEC (Commerce, Economics, Civics)',
  'HEC (History, Economics, Civics)',
  'Diploma (Polytechnic)',
  'Intermediate (Class 11–12)',
  'Design & Creative Arts',
];

const QUICK_PAIRS: { label: string; a: string; b: string }[] = [
  {
    label: 'MPC vs MEC',
    a: 'MPC (Maths, Physics, Chemistry)',
    b: 'MEC (Maths, Economics, Commerce)',
  },
  {
    label: 'BiPC vs MPC',
    a: 'BiPC (Biology, Physics, Chemistry)',
    b: 'MPC (Maths, Physics, Chemistry)',
  },
  {
    label: 'Diploma vs Intermediate',
    a: 'Diploma (Polytechnic)',
    b: 'Intermediate (Class 11–12)',
  },
  {
    label: 'MEC vs CEC',
    a: 'MEC (Maths, Economics, Commerce)',
    b: 'CEC (Commerce, Economics, Civics)',
  },
];

export function StreamComparePanel({
  studentName,
  recommendations,
  comparison,
  isLoading,
  error,
  onCompare,
  onPickComparedStream,
}: StreamComparePanelProps) {
  const recommendedLabels = recommendations.map(
    (r) => `${r.shortCode} — ${r.streamName}`
  );
  const allOptions = Array.from(new Set([...recommendedLabels, ...DEFAULT_STREAM_OPTIONS]));

  const initialA = recommendedLabels[0] ?? 'MPC (Maths, Physics, Chemistry)';
  const initialB = recommendedLabels[1] ?? 'MEC (Maths, Economics, Commerce)';

  const [streamA, setStreamA] = useState<string>(initialA);
  const [streamB, setStreamB] = useState<string>(initialB);
  const [localValidation, setLocalValidation] = useState<string>('');

  useEffect(() => {
    if (recommendations.length >= 2) {
      setStreamA(`${recommendations[0].shortCode} — ${recommendations[0].streamName}`);
      setStreamB(`${recommendations[1].shortCode} — ${recommendations[1].streamName}`);
    }
  }, [recommendations]);

  const handleCompareSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (streamA === streamB) {
      setLocalValidation('Pick two different streams to compare.');
      return;
    }
    setLocalValidation('');
    onCompare(streamA, streamB);
  };

  const handleQuickPair = (a: string, b: string) => {
    setStreamA(a);
    setStreamB(b);
    setLocalValidation('');
    onCompare(a, b);
  };

  const handleSwap = () => {
    setStreamA(streamB);
    setStreamB(streamA);
    setLocalValidation('');
  };

  return (
    <section className="bg-white border border-teal-900/12 rounded-[28px] p-5 sm:p-7 shadow-[0_10px_32px_-8px_rgba(15,118,110,0.12)] space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className="w-11 h-11 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center text-[#0F766E] shrink-0"
            aria-hidden="true"
          >
            <Columns2 className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#132A28]">
              Compare Two Streams Side by Side
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Confused between two paths? Compare subjects, entrance exams, and career speed.
            </p>
          </div>
        </div>
      </div>

      {/* Quick Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-slate-500 mr-1">Popular pairs:</span>
        {QUICK_PAIRS.map((pair) => {
          const isActive = streamA === pair.a && streamB === pair.b;
          return (
            <button
              key={pair.label}
              type="button"
              disabled={isLoading}
              onClick={() => handleQuickPair(pair.a, pair.b)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors min-h-[34px] cursor-pointer disabled:opacity-60 ${
                isActive
                  ? 'bg-[#0F766E] text-white border-[#0F766E]'
                  : 'bg-[#FAF7F2] text-[#132A28] border-teal-900/15 hover:bg-teal-50'
              }`}
            >
              {pair.label}
            </button>
          );
        })}
      </div>

      {/* Picker Form */}
      <form
        onSubmit={handleCompareSubmit}
        className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
      >
        <div className="md:col-span-4">
          <label htmlFor="compare-stream-a" className="block text-xs font-semibold text-slate-600 mb-1">
            First choice
          </label>
          <select
            id="compare-stream-a"
            value={streamA}
            onChange={(e) => {
              setStreamA(e.target.value);
              if (localValidation) setLocalValidation('');
            }}
            className="w-full px-3.5 py-2.5 text-sm font-medium text-[#132A28] bg-[#FAF7F2] border border-teal-900/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E] min-h-[46px]"
          >
            {allOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-1 flex justify-center">
          <button
            type="button"
            onClick={handleSwap}
            aria-label="Swap streams"
            className="w-11 h-11 rounded-xl border border-teal-900/15 bg-[#FAF7F2] hover:bg-teal-50 text-[#0F766E] flex items-center justify-center transition-colors cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>
        </div>

        <div className="md:col-span-4">
          <label htmlFor="compare-stream-b" className="block text-xs font-semibold text-slate-600 mb-1">
            Second choice
          </label>
          <select
            id="compare-stream-b"
            value={streamB}
            onChange={(e) => {
              setStreamB(e.target.value);
              if (localValidation) setLocalValidation('');
            }}
            className="w-full px-3.5 py-2.5 text-sm font-medium text-[#132A28] bg-[#FAF7F2] border border-teal-900/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E] min-h-[46px]"
          >
            {allOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <button
            type="submit"
            disabled={isLoading}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#E2543B] hover:bg-[#C9442D] disabled:opacity-60 rounded-xl transition-colors min-h-[46px] cursor-pointer shadow-xs"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Comparing...</span>
              </>
            ) : (
              <span>Compare Side by Side</span>
            )}
          </button>
        </div>
      </form>

      {localValidation && (
        <p className="text-xs font-medium text-red-600" role="alert">
          {localValidation}
        </p>
      )}

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2" aria-busy="true">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="rounded-3xl border border-teal-900/10 bg-[#FAF7F2]/60 p-5 animate-pulse space-y-3"
            >
              <div className="h-6 w-1/2 bg-teal-100/70 rounded-lg" />
              <div className="h-4 w-3/4 bg-slate-200/70 rounded-lg" />
              <div className="h-16 w-full bg-white rounded-2xl" />
            </div>
          ))}
        </div>
      )}

      {/* Error Banner with Retry */}
      {error && !isLoading && (
        <div
          role="alert"
          className="p-4 rounded-2xl border-2 border-red-200 bg-red-50/60 flex items-start gap-3"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1 text-sm text-slate-700">
            <p className="font-bold text-[#132A28]">Could not compare streams</p>
            <p className="mt-0.5 text-xs sm:text-sm">{error}</p>
            <button
              type="button"
              onClick={() => onCompare(streamA, streamB)}
              className="mt-2.5 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#E2543B] hover:bg-[#C9442D] rounded-xl min-h-[36px] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      )}

      {/* Side-by-Side Comparison Output */}
      {comparison && !isLoading && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="space-y-5 pt-2"
        >
          {/* Two Side-by-Side Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            {[comparison.streamA, comparison.streamB].map((side, idx) => (
              <div
                key={`${side.shortCode}-${idx}`}
                className="flex flex-col justify-between rounded-3xl border border-teal-900/12 bg-[#FAF7F2]/65 p-5 space-y-4"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-11 h-11 rounded-2xl bg-white border border-teal-900/10 flex items-center justify-center text-2xl shrink-0"
                        aria-hidden="true"
                      >
                        {side.emoji}
                      </span>
                      <div>
                        <span className="text-xs font-mono font-bold text-[#0F766E]">
                          {side.shortCode}
                        </span>
                        <h3 className="text-base sm:text-lg font-bold text-[#132A28] leading-snug">
                          {side.name}
                        </h3>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-white text-teal-900 border border-teal-900/10 shrink-0">
                      ⏱️ {side.timeToJob}
                    </span>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-[#0F766E]">Best for</div>
                    <p className="text-xs sm:text-sm text-slate-700 leading-snug mt-0.5">
                      {side.bestFor}
                    </p>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-emerald-800 mb-1.5">
                      Core subjects
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {side.coreSubjects.map((sub) => (
                        <span
                          key={sub}
                          className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200"
                        >
                          {sub}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-orange-800 mb-1.5">
                      Key entrance exams
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {side.keyExams.map((exam) => (
                        <span
                          key={exam}
                          className="px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-50 text-orange-800 border border-orange-200"
                        >
                          {exam}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-purple-800 mb-1.5">
                      Top career paths
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {side.topCareers.map((career) => (
                        <span
                          key={career}
                          className="px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-800 border border-purple-200"
                        >
                          {career}
                        </span>
                      ))}
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 pt-2 border-t border-teal-900/10">
                    <span className="font-semibold text-[#132A28]">Workload:</span>{' '}
                    {side.difficultyNote}
                  </p>
                </div>

                {onPickComparedStream && (
                  <button
                    type="button"
                    onClick={() => onPickComparedStream(side)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#E2543B] hover:bg-[#C9442D] rounded-xl transition-colors min-h-[44px] cursor-pointer shadow-xs"
                  >
                    <span>
                      {studentName.trim()
                        ? `Explore ${side.shortCode} Roadmap`
                        : `Build ${side.shortCode} Roadmap`}
                    </span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Structured Key Differences Table */}
          <div className="rounded-3xl border border-teal-900/10 overflow-hidden">
            <div className="bg-[#F4F8F7] px-4 sm:px-5 py-3 border-b border-teal-900/10 grid grid-cols-12 gap-3 text-xs font-bold text-[#132A28]">
              <div className="col-span-4 sm:col-span-3">Comparison</div>
              <div className="col-span-4 sm:col-span-4 text-[#0F766E]">
                {comparison.streamA.shortCode}
              </div>
              <div className="col-span-4 sm:col-span-5 text-[#0F766E]">
                {comparison.streamB.shortCode}
              </div>
            </div>
            <div className="divide-y divide-teal-900/10 bg-white">
              {comparison.keyDifferences.map((row) => (
                <div
                  key={row.topic}
                  className="px-4 sm:px-5 py-3 grid grid-cols-12 gap-3 text-xs sm:text-sm items-start"
                >
                  <div className="col-span-4 sm:col-span-3 font-semibold text-[#132A28]">
                    {row.topic}
                  </div>
                  <div className="col-span-4 sm:col-span-4 text-slate-600 leading-snug">
                    {row.sideA}
                  </div>
                  <div className="col-span-4 sm:col-span-5 text-slate-600 leading-snug">
                    {row.sideB}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Personalized Verdict */}
          <div className="rounded-2xl bg-teal-50/70 border border-teal-200 px-4 py-3.5 text-xs sm:text-sm text-[#132A28]">
            <span className="font-bold text-[#0F766E]">How to decide: </span>
            <span>{comparison.verdict}</span>
          </div>
        </motion.div>
      )}
    </section>
  );
}
