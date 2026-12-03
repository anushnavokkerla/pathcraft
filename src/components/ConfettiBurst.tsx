import { motion, AnimatePresence } from 'motion/react';

interface ConfettiBurstProps {
  burstKey: number;
}

const PARTICLES = [
  { x: -55, y: -65, color: '#0F766E', rotate: -35 },
  { x: 55, y: -60, color: '#E2543B', rotate: 40 },
  { x: -75, y: -20, color: '#F59E0B', rotate: -70 },
  { x: 75, y: -25, color: '#8B5CF6', rotate: 65 },
  { x: -35, y: -85, color: '#10B981', rotate: 20 },
  { x: 35, y: -80, color: '#14B8A6', rotate: -25 },
  { x: -20, y: -50, color: '#F97316', rotate: 50 },
  { x: 22, y: -52, color: '#22C55E', rotate: -55 },
  { x: -60, y: 15, color: '#0D9488', rotate: 80 },
  { x: 60, y: 18, color: '#FB7185', rotate: -80 },
  { x: 0, y: -90, color: '#E2543B', rotate: 15 },
  { x: -45, y: -40, color: '#FBBF24', rotate: -45 },
];

export function ConfettiBurst({ burstKey }: ConfettiBurstProps) {
  if (burstKey === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-1/3 z-50 flex items-center justify-center"
    >
      <AnimatePresence>
        <div key={burstKey} className="relative">
          {PARTICLES.map((p, idx) => (
            <motion.span
              key={idx}
              initial={{ opacity: 1, x: 0, y: 0, scale: 0.6, rotate: 0 }}
              animate={{
                opacity: [1, 1, 0],
                x: p.x,
                y: p.y,
                scale: [0.8, 1.2, 0.7],
                rotate: p.rotate,
              }}
              transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
              className="absolute w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: p.color }}
            />
          ))}
        </div>
      </AnimatePresence>
    </div>
  );
}
