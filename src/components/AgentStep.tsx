import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Loader2,
  RefreshCw,
  Send,
  X,
} from 'lucide-react';
import type {
  CareerRoadmap,
  ChatMessage,
  StreamRecommendation,
  TaskStatus,
  WeeklyTask,
} from '../types/pathpilot.ts';

interface AgentStepProps {
  studentName: string;
  selectedStream: StreamRecommendation;
  roadmap: CareerRoadmap;
  completedMilestoneIds: string[];
  weeklyTasks: WeeklyTask[];
  isGeneratingPlan: boolean;
  planError: string | null;
  chatMessages: ChatMessage[];
  isSendingChat: boolean;
  chatError: string | null;
  onGenerateWeeklyPlan: () => void;
  onUpdateTaskStatus: (taskId: string, status: TaskStatus) => void;
  onToggleTaskCompleted: (taskId: string) => void;
  onSendChat: (question: string) => void;
  onBackToRoadmap: () => void;
}

const QUICK_REPLY_CHIPS = [
  'Explain simply',
  'Show next step',
  'What if I choose another route?',
];

function getCategoryChipClass(category: WeeklyTask['category']): string {
  switch (category) {
    case 'Free Course':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'Olympiad / Hackathon':
      return 'bg-orange-100 text-orange-800 border-orange-200';
    case 'Mini Project':
      return 'bg-purple-100 text-purple-800 border-purple-200';
    default:
      return 'bg-teal-100 text-teal-900 border-teal-200';
  }
}

export function AgentStep({
  studentName,
  selectedStream,
  roadmap,
  completedMilestoneIds,
  weeklyTasks,
  isGeneratingPlan,
  planError,
  chatMessages,
  isSendingChat,
  chatError,
  onGenerateWeeklyPlan,
  onUpdateTaskStatus,
  onToggleTaskCompleted,
  onSendChat,
  onBackToRoadmap,
}: AgentStepProps) {
  const [question, setQuestion] = useState<string>('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [chatMessages, isSendingChat]);

  const completedTasksCount = weeklyTasks.filter((t) => t.completed).length;
  const acceptedTasksCount = weeklyTasks.filter((t) => t.status === 'accepted').length;
  const totalTasksCount = weeklyTasks.length;
  const ringRatio = totalTasksCount > 0 ? completedTasksCount / totalTasksCount : 0;

  const streakCount = 1 + completedTasksCount + Math.min(3, completedMilestoneIds.length);

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - ringRatio);

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || isSendingChat) return;
    onSendChat(trimmed);
    setQuestion('');
  };

  return (
    <section className="w-full py-6 sm:py-8 px-4 sm:px-6 lg:px-10 space-y-6">
      {/* Top Progress Ring + Streak Flame Dashboard */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="bg-white border border-teal-900/10 rounded-[28px] p-5 sm:p-6 shadow-[0_8px_28px_-8px_rgba(15,118,110,0.12)] flex flex-col sm:flex-row sm:items-center justify-between gap-5"
      >
        <div className="flex items-center gap-4">
          <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 84 84" aria-hidden="true">
              <circle
                cx="42"
                cy="42"
                r={radius}
                fill="none"
                stroke="#CCFBF1"
                strokeWidth="8"
              />
              <motion.circle
                cx="42"
                cy="42"
                r={radius}
                fill="none"
                stroke="#0F766E"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              />
            </svg>
            <span className="absolute font-mono text-sm font-bold text-[#132A28] tabular-nums">
              {totalTasksCount > 0 ? `${completedTasksCount}/${totalTasksCount}` : '0/4'}
            </span>
          </div>

          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#132A28] leading-tight">
              This Week for {studentName.trim()}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-teal-900/70">
              {selectedStream.shortCode} · {roadmap.careerTitle} · {completedMilestoneIds.length}{' '}
              {completedMilestoneIds.length === 1 ? 'milestone' : 'milestones'} ticked
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <motion.span
                key={streakCount}
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-orange-100 text-orange-800 border border-orange-200 font-mono tabular-nums"
              >
                <span aria-hidden="true">🔥</span>
                <span>{streakCount} Streak</span>
              </motion.span>

              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono tabular-nums">
                ✅ {acceptedTasksCount} Accepted
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onBackToRoadmap}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-bold text-teal-900 bg-teal-50 hover:bg-teal-100 rounded-2xl transition-colors self-start sm:self-center min-h-[44px] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Roadmap</span>
        </button>
      </motion.div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: This Week Action Cards */}
        <div className="lg:col-span-7 bg-white border border-teal-900/10 rounded-[28px] p-5 sm:p-6 shadow-[0_8px_28px_-8px_rgba(15,118,110,0.12)] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-teal-900/10">
            <div className="flex items-center gap-3">
              <span
                className="w-10 h-10 rounded-2xl bg-teal-100 flex items-center justify-center text-xl shrink-0"
                aria-hidden="true"
              >
                🎯
              </span>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#132A28]">Weekly Action Plan</h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Accept, skip, or tick tasks when done.
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={isGeneratingPlan}
              onClick={onGenerateWeeklyPlan}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-[#E2543B] hover:bg-[#C9442D] disabled:opacity-60 rounded-2xl transition-all whitespace-nowrap min-h-[44px] cursor-pointer shadow-xs"
            >
              {isGeneratingPlan ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Building...</span>
                </>
              ) : weeklyTasks.length > 0 ? (
                <>
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  <span>Regenerate Plan</span>
                </>
              ) : (
                <span>Generate my weekly action plan</span>
              )}
            </button>
          </div>

          {planError && (
            <div
              role="alert"
              className="p-4 rounded-2xl border-2 border-red-200 bg-red-50/60 flex items-start gap-3"
            >
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="flex-1 text-sm text-slate-700">
                <p className="font-bold text-[#132A28]">Could not load weekly plan</p>
                <p className="mt-0.5 text-xs sm:text-sm">{planError}</p>
                <button
                  type="button"
                  onClick={onGenerateWeeklyPlan}
                  className="mt-2.5 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#E2543B] hover:bg-[#C9442D] rounded-xl min-h-[36px] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Retry</span>
                </button>
              </div>
            </div>
          )}

          {isGeneratingPlan && (
            <div className="space-y-3" aria-busy="true">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="border border-teal-900/10 rounded-3xl p-4 animate-pulse space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="h-5 w-24 bg-teal-100/70 rounded-full" />
                    <div className="h-5 w-16 bg-teal-100/70 rounded-full" />
                  </div>
                  <div className="h-5 w-3/4 bg-teal-100/70 rounded-lg" />
                  <div className="h-9 w-40 bg-[#FFE4DE] rounded-2xl" />
                </div>
              ))}
            </div>
          )}

          {weeklyTasks.length === 0 && !isGeneratingPlan && (
            <div className="py-10 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-teal-50 flex items-center justify-center text-3xl mx-auto" aria-hidden="true">
                🚀
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[#132A28]">
                Ready for 4 custom tasks?
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
                Free courses, a mini project, and an Indian Olympiad picked for you.
              </p>
              <button
                type="button"
                onClick={onGenerateWeeklyPlan}
                className="mt-2 inline-flex items-center justify-center px-5 py-3 text-sm font-bold text-white bg-[#E2543B] hover:bg-[#C9442D] rounded-2xl min-h-[48px] cursor-pointer shadow-xs"
              >
                Generate my weekly action plan
              </button>
            </div>
          )}

          {weeklyTasks.length > 0 && !isGeneratingPlan && (
            <div className="space-y-3.5">
              {weeklyTasks.map((task, idx) => {
                const isAccepted = task.status === 'accepted';
                const isSkipped = task.status === 'skipped';

                return (
                  <motion.article
                    key={task.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: idx * 0.06 }}
                    className={`rounded-3xl border-2 p-4 sm:p-5 transition-colors ${
                      task.completed
                        ? 'bg-emerald-50/70 border-emerald-400'
                        : isAccepted
                        ? 'bg-teal-50/50 border-[#0F766E]'
                        : isSkipped
                        ? 'bg-[#FAF7F2] border-slate-200 opacity-65'
                        : 'bg-white border-teal-900/10'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={task.completed}
                        aria-label={`Mark ${task.title} complete`}
                        onClick={() => onToggleTaskCompleted(task.id)}
                        className={`mt-0.5 w-11 h-11 rounded-2xl flex items-center justify-center border-2 shrink-0 transition-colors cursor-pointer ${
                          task.completed
                            ? 'bg-[#0F766E] border-[#0F766E] text-white'
                            : 'bg-[#FAF7F2] border-teal-900/20 hover:border-[#0F766E] text-transparent'
                        }`}
                      >
                        <Check className="w-5 h-5" />
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xl leading-none" aria-hidden="true">
                            {task.emoji}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getCategoryChipClass(
                              task.category
                            )}`}
                          >
                            {task.category}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-[#FAF7F2] text-teal-900 border border-teal-900/10">
                            ⏱️ {task.minutesChip}
                          </span>
                        </div>

                        <h3
                          className={`mt-2 text-base font-bold leading-snug ${
                            task.completed || isSkipped
                              ? 'text-slate-500 line-through'
                              : 'text-[#132A28]'
                          }`}
                        >
                          {task.title}
                        </h3>

                        <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-snug">
                          {task.description}
                        </p>
                        <p className="mt-1 text-xs font-bold text-[#0F766E]">
                          🔍 {task.resourceHint}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateTaskStatus(task.id, isAccepted ? 'pending' : 'accepted')
                            }
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition-colors min-h-[40px] cursor-pointer ${
                              isAccepted
                                ? 'bg-[#C9442D] text-white ring-2 ring-[#FFD0C7]'
                                : 'bg-[#E2543B] text-white hover:bg-[#C9442D]'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{isAccepted ? 'Accepted' : 'Accept'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onUpdateTaskStatus(task.id, isSkipped ? 'pending' : 'skipped')
                            }
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl border transition-colors min-h-[40px] cursor-pointer ${
                              isSkipped
                                ? 'bg-slate-200 border-slate-300 text-slate-800'
                                : 'bg-white border-teal-900/15 text-teal-900 hover:bg-teal-50'
                            }`}
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{isSkipped ? 'Undo Skip' : 'Skip'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: AI Mentor Chat */}
        <div className="lg:col-span-5 bg-white border border-teal-900/10 rounded-[28px] overflow-hidden shadow-[0_8px_28px_-8px_rgba(15,118,110,0.12)] flex flex-col">
          <div className="p-5 bg-gradient-to-r from-teal-50 via-[#FAF7F2] to-[#FFE8E3]/70 border-b border-teal-900/10">
            <div className="flex items-center gap-3">
              <span
                className="w-10 h-10 rounded-2xl bg-[#FFE4DE] flex items-center justify-center text-xl leading-none shrink-0"
                aria-hidden="true"
              >
                🤖
              </span>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#132A28]">AI Career Agent</h2>
                <p className="text-xs text-teal-900/70">
                  Short answers for your {selectedStream.shortCode} path
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-5 space-y-3 min-h-[250px] max-h-[380px] overflow-y-auto bg-[#FAF7F2]/60">
            {chatMessages.length === 0 && (
              <div className="text-center py-8 space-y-2">
                <div className="text-3xl" aria-hidden="true">💬</div>
                <p className="text-xs sm:text-sm font-semibold text-teal-900/70">
                  Tap a quick chip below or ask your question.
                </p>
              </div>
            )}

            {chatMessages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-snug ${
                    msg.role === 'user'
                      ? 'bg-[#0F766E] text-white font-semibold'
                      : 'bg-white border border-teal-900/10 text-[#132A28] shadow-2xs'
                  }`}
                >
                  {msg.content}
                </div>
              </motion.div>
            ))}

            {isSendingChat && (
              <div className="flex justify-start">
                <div className="bg-white border border-teal-900/10 rounded-2xl px-4 py-3 text-xs font-semibold text-teal-800 inline-flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#0F766E]" aria-hidden="true" />
                  <span>Replying...</span>
                </div>
              </div>
            )}

            {chatError && (
              <div
                role="alert"
                className="p-3 rounded-2xl border border-red-200 bg-red-50 text-xs text-red-700"
              >
                {chatError}
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="p-4 border-t border-teal-900/10 bg-white space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {QUICK_REPLY_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={isSendingChat}
                  onClick={() => onSendChat(chip)}
                  className="px-3 py-1.5 rounded-full text-xs font-bold bg-teal-50 text-[#0F766E] border border-teal-200 hover:bg-teal-100 disabled:opacity-50 transition-colors min-h-[34px] cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>

            <form onSubmit={handleChatSubmit} className="flex items-center gap-2">
              <label htmlFor="agent-chat-input" className="sr-only">
                Ask your career mentor
              </label>
              <input
                id="agent-chat-input"
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask anything short..."
                disabled={isSendingChat}
                className="flex-1 px-3.5 py-2.5 text-sm text-[#132A28] bg-[#FAF7F2] border border-teal-900/20 rounded-2xl placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:bg-white min-h-[44px]"
              />
              <button
                type="submit"
                disabled={!question.trim() || isSendingChat}
                aria-label="Send message"
                className="inline-flex items-center justify-center px-4 py-2.5 bg-[#E2543B] hover:bg-[#C9442D] disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-2xl transition-colors min-h-[44px] min-w-[44px] cursor-pointer"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
