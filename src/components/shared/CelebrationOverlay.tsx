import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

interface CelebrationOverlayProps {
  emoji: string;
  heading: string;
  subheading?: string;
  onDismiss: () => void;
  /** Auto-dismiss delay in ms (also dismisses on tap). */
  durationMs?: number;
}

const CONFETTI_COLORS = ['#22c55e', '#16a34a', '#ffffff', '#a7f3d0', '#4ade80'];

interface Piece {
  id: number;
  left: number;
  size: number;
  delay: number;
  duration: number;
  color: string;
  rotate: number;
}

// Randomness is a side effect — generate confetti outside render.
function makeConfetti(): Piece[] {
  return Array.from({ length: 40 }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    size: 6 + Math.random() * 10,
    delay: Math.random() * 0.6,
    duration: 1.8 + Math.random() * 1.6,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    rotate: Math.random() * 360,
  }));
}

export function CelebrationOverlay({
  emoji,
  heading,
  subheading,
  onDismiss,
  durationMs = 2500,
}: CelebrationOverlayProps) {
  // Lazy initializer runs makeConfetti() once, off the render path.
  const [pieces] = useState<Piece[]>(makeConfetti);

  useEffect(() => {
    const timer = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(timer);
  }, [onDismiss, durationMs]);

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex animate-fade-in flex-col items-center justify-center bg-ink/90 px-8 text-center backdrop-blur-sm"
      onClick={onDismiss}
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {pieces.map((p) => (
          <span
            key={p.id}
            className="absolute top-0 block"
            style={{
              left: `${p.left}%`,
              width: p.size,
              height: p.size,
              background: p.color,
              borderRadius: 2,
              transform: `rotate(${p.rotate}deg)`,
              animation: `confetti-fall ${p.duration}s linear ${p.delay}s forwards`,
            }}
          />
        ))}
      </div>

      <div className="relative animate-pop text-7xl">{emoji}</div>
      <h2 className="relative mt-5 text-2xl font-bold text-white">{heading}</h2>
      {subheading && (
        <p className="relative mt-2 max-w-xs text-[15px] text-muted">{subheading}</p>
      )}
    </div>,
    document.body,
  );
}
