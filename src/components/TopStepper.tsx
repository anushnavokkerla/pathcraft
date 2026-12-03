import { motion } from 'motion/react';
import { Bot, Check, Compass, Map, RotateCcw } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { AppStep } from '../types/pathpilot.ts';

interface TopStepperProps {
  currentStep: AppStep;
  maxUnlockedStep: AppStep;
  studentName: string;
  chosenStreamCode?: string;
  onSelectStep: (step: AppStep) => void;
  onReset: () => void;
}

const STEPS: {
  step: AppStep;
  icon: LucideIcon;
  title: string;
  badgeBg: string;
  activeText: string;
  activeRing: string;
}[] = [
  {
    step: 1,
    icon: Compass,
    title: 'Discover',
    badgeBg: 'bg-teal-100 text-[#0F766E]',
    activeText: 'text-teal-900',
    activeRing: 'ring-teal-200',
  },
  {
    step: 2,
    icon: Map,
    title: 'Roadmap',
    badgeBg: 'bg-orange-100 text-orange-700',
    activeText: 'text-orange-900',
    activeRing: 'ring-orange-200',
  },
  {
    step: 3,
    icon: Bot,
    title: 'AI Career Agent',
    badgeBg: 'bg-[#FFE4DE] text-[#C9442D]',
    activeText: 'text-[#B53D27]',
    activeRing: 'ring-[#FFD0C7]',
  },
];

function PathCraftLogo() {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="10" fill="#FAF7F2" />
      {/* Teal Compass Circle */}
      <circle cx="16" cy="16" r="10.5" stroke="#0F766E" strokeWidth="2" />
      {/* Paper-plane / Compass Needle in Coral + Teal */}
      <path d="M21.5 10.5L13.2 14.5L17.5 18.8L21.5 10.5Z" fill="#E2543B" />
      <path d="M10.5 21.5L17.5 18.8L13.2 14.5L10.5 21.5Z" fill="#0F766E" />
    </svg>
  );
}

export function TopStepper({
  currentStep,
  maxUnlockedStep,
  studentName,
  chosenStreamCode,
  onSelectStep,
  onReset,
}: TopStepperProps) {
  const overallProgress = currentStep === 1 ? 33 : currentStep === 2 ? 67 : 100;

  return (
    <header className="bg-gradient-to-r from-[#0F766E] via-[#115E59] to-[#134E4A] text-white shadow-sm">
      <div className="w-full px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onSelectStep(1)}
          className="text-white flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded-xl px-1"
        >
          <PathCraftLogo />
          <span className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2 text-left">
            <span className="font-display text-lg sm:text-xl font-bold tracking-tight leading-none">
              PathCraft
            </span>
            <span className="text-[11px] sm:text-xs font-medium text-teal-100/90 leading-tight">
              — your career saarthi
            </span>
          </span>
        </button>

        <div className="flex items-center gap-3 shrink-0">
          {studentName.trim() && (
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold bg-white/15 px-3 py-1.5 rounded-full whitespace-nowrap">
              <span>{studentName.trim()}</span>
              {chosenStreamCode && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono font-bold">{chosenStreamCode}</span>
                </>
              )}
            </span>
          )}

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-[#E2543B] hover:bg-[#C9442D] rounded-full transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* 3 Step Tabs with distinct icons & colors */}
      <div className="w-full px-4 sm:px-6 lg:px-10 pb-3.5">
        <ol className="grid grid-cols-3 gap-2" aria-label="Journey steps">
          {STEPS.map((item) => {
            const isCurrent = item.step === currentStep;
            const isDone = item.step < currentStep || (item.step < maxUnlockedStep && !isCurrent);
            const isUnlocked = item.step <= maxUnlockedStep;
            const StepIcon = item.icon;

            return (
              <li key={item.step}>
                <button
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => isUnlocked && onSelectStep(item.step)}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`w-full flex items-center justify-center sm:justify-start gap-2.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    isCurrent
                      ? `bg-[#FAF7F2] ${item.activeText} shadow-sm ring-1 ${item.activeRing}`
                      : isDone
                      ? 'bg-white/20 text-white hover:bg-white/30 cursor-pointer'
                      : isUnlocked
                      ? 'bg-white/15 text-white hover:bg-white/25 cursor-pointer'
                      : 'bg-white/10 text-white/55 cursor-not-allowed'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      isCurrent ? item.badgeBg : 'bg-white/15 text-white'
                    }`}
                    aria-hidden="true"
                  >
                    {isDone ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <StepIcon className="w-4 h-4" />
                    )}
                  </span>
                  <span className="truncate">{item.title}</span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="mt-2.5 h-1.5 w-full bg-white/20 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-[#FF8A75] rounded-full"
            initial={false}
            animate={{ width: `${overallProgress}%` }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
      </div>
    </header>
  );
}
