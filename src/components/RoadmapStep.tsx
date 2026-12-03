import { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  RefreshCw,
} from 'lucide-react';
import type {
  CareerRoadmap,
  MilestoneHorizon,
  StreamRecommendation,
} from '../types/pathpilot.ts';

interface RoadmapStepProps {
  studentName: string;
  selectedStream: StreamRecommendation;
  roadmap: CareerRoadmap | null;
  completedMilestoneIds: string[];
  isLoading: boolean;
  error: string | null;
  onToggleMilestone: (id: string) => void;
  onCompleteAndAdvance: (id: string) => void;
  onRetryRoadmap: () => void;
  onBackToDiscover: () => void;
  onProceedToAgent: () => void;
}

const HORIZONS: MilestoneHorizon[] = ['Now', '1 Year', '3 Years', '5 Years'];

export function RoadmapStep({
  studentName,
  selectedStream,
  roadmap,
  completedMilestoneIds,
  isLoading,
  error,
  onToggleMilestone,
  onCompleteAndAdvance,
  onRetryRoadmap,
  onBackToDiscover,
  onProceedToAgent,
}: RoadmapStepProps) {
  const [activeHorizon, setActiveHorizon] = useState<'All' | MilestoneHorizon>('All');
  const [degreesOpen, setDegreesOpen] = useState<boolean>(false);
  const [skillsOpen, setSkillsOpen] = useState<boolean>(false);

  // Loading Skeletons
  if (isLoading) {
    return (
      <section className="w-full py-8 px-4 sm:px-6 lg:px-10 space-y-6" aria-busy="true">
        <div className="bg-white border border-teal-900/10 rounded-[28px] p-6 shadow-[0_8px_28px_-8px_rgba(15,118,110,0.1)] animate-pulse space-y-4">
          <div className="h-7 w-2/3 bg-teal-100/70 rounded-xl" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-16 bg-[#FAF7F2] rounded-2xl" />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-44 bg-white border border-teal-900/10 rounded-[28px] p-5 animate-pulse space-y-3"
            >
              <div className="h-5 w-28 bg-teal-100/70 rounded-full" />
              <div className="h-5 w-3/4 bg-teal-100/70 rounded-lg" />
              <div className="h-4 w-full bg-slate-100 rounded-lg" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  // Error State with Retry
  if (error || !roadmap) {
    return (
      <section className="max-w-xl mx-auto py-10 px-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white border-2 border-red-200 rounded-[28px] p-6 sm:p-8 shadow-[0_8px_28px_-8px_rgba(15,118,110,0.1)]"
          role="alert"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex-1">
              <h2 className="text-lg font-bold text-[#132A28]">Could not load roadmap</h2>
              <p className="mt-1 text-sm text-slate-600 leading-snug">
                {error ?? 'No roadmap data returned. Tap Retry.'}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onRetryRoadmap}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#E2543B] hover:bg-[#C9442D] rounded-2xl transition-colors min-h-[44px] cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  <span>Retry</span>
                </button>
                <button
                  type="button"
                  onClick={onBackToDiscover}
                  className="px-4 py-2.5 text-sm font-bold text-teal-900 bg-teal-50 hover:bg-teal-100 rounded-2xl transition-colors min-h-[44px] cursor-pointer"
                >
                  Change Stream
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </section>
    );
  }

  const horizonsToDisplay =
    activeHorizon === 'All' ? HORIZONS : HORIZONS.filter((h) => h === activeHorizon);

  const tickedCount = roadmap.milestones.filter((m) =>
    completedMilestoneIds.includes(m.id)
  ).length;
  const totalCount = roadmap.milestones.length;
  const progressPct = totalCount > 0 ? Math.round((tickedCount / totalCount) * 100) : 0;

  return (
    <section className="w-full py-6 sm:py-8 px-4 sm:px-6 lg:px-10 space-y-6">
      {/* Hero Banner + Day in the Life Strip */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="bg-white border border-teal-900/10 rounded-[28px] p-5 sm:p-7 shadow-[0_8px_28px_-8px_rgba(15,118,110,0.12)] space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <span
              className="w-14 h-14 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center text-3xl shrink-0"
              aria-hidden="true"
            >
              {roadmap.careerEmoji || selectedStream.emoji}
            </span>
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-[#0F766E]">
                <span>{selectedStream.shortCode}</span>
                <span aria-hidden="true">·</span>
                <span>Roadmap for {studentName.trim()}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#132A28] leading-tight">
                {roadmap.careerTitle}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onBackToDiscover}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-bold text-teal-900 bg-teal-50 hover:bg-teal-100 rounded-2xl transition-colors min-h-[44px] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Streams</span>
            </button>
            <button
              type="button"
              onClick={onProceedToAgent}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold text-white bg-[#E2543B] hover:bg-[#C9442D] rounded-2xl transition-colors min-h-[44px] cursor-pointer shadow-xs"
            >
              <span>Open AI Career Agent</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Day in the Life Strip */}
        <div>
          <div className="text-xs font-bold text-teal-800/70 mb-2">Day in the life</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {roadmap.dayInTheLife.slice(0, 3).map((item, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#FAF7F2] border border-teal-900/10"
              >
                <span
                  className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-2xl leading-none shrink-0 shadow-2xs"
                  aria-hidden="true"
                >
                  {item.emoji}
                </span>
                <span className="text-sm font-bold text-[#132A28]">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Structured Overview Grid: Intermediate Stream, Exams (Orange), Degrees (Purple), Skills & Certs (Green) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
        {/* Intermediate / Class 11-12 Stream */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="bg-white border border-teal-900/10 rounded-[28px] p-5 sm:p-6 shadow-[0_8px_24px_-8px_rgba(15,118,110,0.1)] space-y-3"
        >
          <div className="flex items-center gap-2.5">
            <span
              className="w-10 h-10 rounded-2xl bg-teal-100 flex items-center justify-center text-xl shrink-0"
              aria-hidden="true"
            >
              📘
            </span>
            <h2 className="text-base sm:text-lg font-bold text-[#132A28]">
              Intermediate Stream (Class 11–12)
            </h2>
          </div>
          <p className="text-sm font-bold text-[#0F766E]">{roadmap.intermediateStream.title}</p>
          <p className="text-xs sm:text-sm text-slate-600 leading-snug">
            {roadmap.intermediateStream.advice}
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {roadmap.intermediateStream.subjects.map((sub) => (
              <span
                key={sub}
                className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FAF7F2] text-teal-900 border border-teal-900/10"
              >
                {sub}
              </span>
            ))}
          </div>
        </motion.div>

        {/* Key Entrance Exams (Orange Tags) */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.05 }}
          className="bg-white border border-orange-200 rounded-[28px] p-5 sm:p-6 shadow-[0_8px_24px_-8px_rgba(234,88,12,0.1)] space-y-3"
        >
          <div className="flex items-center gap-2.5">
            <span
              className="w-10 h-10 rounded-2xl bg-orange-100 flex items-center justify-center text-xl shrink-0"
              aria-hidden="true"
            >
              📝
            </span>
            <h2 className="text-base sm:text-lg font-bold text-[#132A28]">Key Entrance Exams</h2>
          </div>

          <ul className="space-y-2.5">
            {roadmap.entranceExams.map((exam) => {
              const level = Math.max(1, Math.min(5, Math.round(exam.difficulty || 3)));
              return (
                <li
                  key={exam.name}
                  className="rounded-2xl bg-orange-50/50 border border-orange-100 p-3 space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#132A28]">{exam.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-orange-100 text-orange-800 border border-orange-200">
                        📅 {exam.monthChip}
                      </span>
                      <div
                        className="flex items-center gap-0.5"
                        aria-label={`Difficulty ${level} out of 5`}
                      >
                        {[1, 2, 3, 4, 5].map((dot) => (
                          <span
                            key={dot}
                            className={`w-1.5 h-1.5 rounded-full ${
                              dot <= level ? 'bg-orange-500' : 'bg-orange-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 leading-snug">{exam.detail}</p>
                </li>
              );
            })}
          </ul>
        </motion.div>

        {/* Degree Options (Purple Tags, Collapsible) */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.1 }}
          className="bg-white border border-purple-200 rounded-[28px] p-5 sm:p-6 shadow-[0_8px_24px_-8px_rgba(147,51,234,0.1)]"
        >
          <button
            type="button"
            aria-expanded={degreesOpen}
            onClick={() => setDegreesOpen((prev) => !prev)}
            className="w-full flex items-center justify-between gap-3 text-left cursor-pointer rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-10 h-10 rounded-2xl bg-purple-100 flex items-center justify-center text-xl shrink-0"
                aria-hidden="true"
              >
                🎓
              </span>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold text-[#132A28]">
                  Degree &amp; College Options
                </h2>
                <p className="text-xs text-purple-700 font-medium truncate">
                  {roadmap.degreeOptions.length}{' '}
                  {roadmap.degreeOptions.length === 1 ? 'option' : 'options'} ·{' '}
                  {degreesOpen ? 'Tap to collapse' : 'Tap to expand'}
                </p>
              </div>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-purple-700 shrink-0 transition-transform duration-200 ${
                degreesOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {degreesOpen && (
            <ul className="mt-4 pt-3 border-t border-purple-100 space-y-2.5">
              {roadmap.degreeOptions.map((deg) => (
                <li
                  key={deg.degree}
                  className="rounded-2xl bg-purple-50/50 border border-purple-100 p-3 space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#132A28]">{deg.degree}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                      ⏱️ {deg.yearsChip}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-purple-700">🏛️ {deg.collegeName}</p>
                  <p className="text-xs text-slate-600 leading-snug">{deg.detail}</p>
                </li>
              ))}
            </ul>
          )}
        </motion.div>

        {/* Skills & Certifications (Green Tags, Collapsible) */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.15 }}
          className="bg-white border border-emerald-200 rounded-[28px] p-5 sm:p-6 shadow-[0_8px_24px_-8px_rgba(16,185,129,0.1)]"
        >
          <button
            type="button"
            aria-expanded={skillsOpen}
            onClick={() => setSkillsOpen((prev) => !prev)}
            className="w-full flex items-center justify-between gap-3 text-left cursor-pointer rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-10 h-10 rounded-2xl bg-emerald-100 flex items-center justify-center text-xl shrink-0"
                aria-hidden="true"
              >
                ⚡
              </span>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold text-[#132A28]">
                  Skills &amp; Certifications
                </h2>
                <p className="text-xs text-emerald-700 font-medium truncate">
                  {roadmap.skillsToLearn.length} skills · {roadmap.certifications.length}{' '}
                  {roadmap.certifications.length === 1 ? 'cert' : 'certs'} ·{' '}
                  {skillsOpen ? 'Tap to collapse' : 'Tap to expand'}
                </p>
              </div>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-emerald-700 shrink-0 transition-transform duration-200 ${
                skillsOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {skillsOpen && (
            <div className="mt-4 pt-3 border-t border-emerald-100 space-y-4">
              <div>
                <div className="text-xs font-bold text-emerald-800 mb-2">Skills to learn</div>
                <div className="flex flex-wrap gap-1.5">
                  {roadmap.skillsToLearn.map((skill) => (
                    <span
                      key={skill}
                      className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-emerald-100">
                <div className="text-xs font-bold text-emerald-800 mb-2">Starter certifications</div>
                <div className="flex flex-wrap gap-2">
                  {roadmap.certifications.map((cert) => (
                    <span
                      key={cert.name}
                      className="px-3 py-1.5 rounded-2xl text-xs font-bold bg-emerald-50 text-emerald-900 border border-emerald-200"
                    >
                      🏅 {cert.name} · {cert.provider}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* Vertical Timeline with Checkboxes (Now, 1 Year, 3 Years, 5 Years) */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="bg-white border border-teal-900/10 rounded-[28px] p-5 sm:p-7 shadow-[0_8px_28px_-8px_rgba(15,118,110,0.12)] space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className="w-10 h-10 rounded-2xl bg-teal-100 flex items-center justify-center text-xl shrink-0"
              aria-hidden="true"
            >
              🏁
            </span>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#132A28]">
                1, 3 &amp; 5-Year Milestone Timeline
              </h2>
              <p className="text-xs sm:text-sm text-teal-900/70 font-mono tabular-nums">
                {tickedCount} of {totalCount}{' '}
                {totalCount === 1 ? 'milestone' : 'milestones'} ticked ({progressPct}%)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(['All', ...HORIZONS] as const).map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setActiveHorizon(h)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors min-h-[36px] cursor-pointer ${
                  activeHorizon === h
                    ? 'bg-[#0F766E] text-white'
                    : 'bg-[#FAF7F2] border border-teal-900/15 text-teal-900 hover:bg-teal-50'
                }`}
              >
                {h}
              </button>
            ))}
          </div>
        </div>

        {/* Smoothly Filling Teal Progress Bar */}
        <div className="h-2.5 w-full bg-teal-100/80 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-[#0F766E] to-[#14B8A6] rounded-full"
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>

        {/* Vertical Timeline Spine + Checkbox Cards */}
        <div className="space-y-7 pt-2">
          {horizonsToDisplay.map((horizon) => {
            const items = roadmap.milestones.filter((m) => m.horizon === horizon);
            if (items.length === 0) return null;

            return (
              <div key={horizon}>
                <div className="flex items-center gap-3 mb-3.5">
                  <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-teal-50 text-[#0F766E] border border-teal-200">
                    {horizon}
                  </span>
                  <div className="h-px flex-1 bg-teal-900/10" />
                </div>

                <div className="relative pl-7 sm:pl-9 space-y-3.5">
                  <div
                    className="absolute left-3 sm:left-4 top-3 bottom-3 w-0.5 bg-teal-200/80 rounded-full"
                    aria-hidden="true"
                  />

                  {items.map((m, idx) => {
                    const isChecked = completedMilestoneIds.includes(m.id);

                    return (
                      <motion.div
                        key={m.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, delay: idx * 0.04 }}
                        className="relative"
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute -left-7 sm:-left-9 top-5 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                            isChecked
                              ? 'bg-[#0F766E] border-[#0F766E] text-white'
                              : 'bg-white border-teal-300'
                          }`}
                        >
                          {isChecked && <Check className="w-3.5 h-3.5" />}
                        </span>

                        <label
                          className={`block rounded-3xl border-2 p-4 sm:p-5 transition-colors cursor-pointer ${
                            isChecked
                              ? 'bg-teal-50/70 border-[#0F766E]'
                              : 'bg-[#FAF7F2]/60 border-teal-900/10 hover:border-teal-300'
                          }`}
                        >
                          <div className="flex items-start gap-3.5">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => onToggleMilestone(m.id)}
                              className="mt-1 h-5 w-5 rounded-md border-teal-400 text-[#0F766E] focus:ring-[#0F766E] cursor-pointer shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xl leading-none" aria-hidden="true">
                                  {m.emoji}
                                </span>
                                <span
                                  className={`text-base font-bold leading-snug ${
                                    isChecked
                                      ? 'text-teal-900/60 line-through'
                                      : 'text-[#132A28]'
                                  }`}
                                >
                                  {m.title}
                                </span>
                              </div>
                              <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-snug">
                                {m.detail}
                              </p>
                              <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#0F766E]">
                                <span>Next step: {m.nextStep}</span>
                              </div>
                            </div>
                          </div>
                        </label>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-4 border-t border-teal-900/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-slate-600">
            Ready to turn these milestones into tasks for this week?
          </p>
          <button
            type="button"
            onClick={() => {
              if (completedMilestoneIds.length === 0 && roadmap.milestones[0]) {
                onCompleteAndAdvance(roadmap.milestones[0].id);
              }
              onProceedToAgent();
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white bg-[#E2543B] hover:bg-[#C9442D] rounded-2xl transition-colors min-h-[48px] cursor-pointer shadow-xs"
          >
            <span>Continue to AI Career Agent</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </motion.div>
    </section>
  );
}
