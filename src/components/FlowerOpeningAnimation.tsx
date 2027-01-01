import React from 'react';
import { X } from 'lucide-react';
import { getFlowerDesignMeta } from '../lib/flowers';
import { FlowerBouquetArt } from './FlowerBouquetArt';
import type { FlowerDesignId } from '../types';

interface FlowerOpeningAnimationProps {
  design: FlowerDesignId;
  recipientName?: string;
  onComplete: () => void;
  durationMs?: number;
}

function PetalSvg({
  shape,
  color,
}: {
  shape: 'round' | 'pointed' | 'heart' | 'narrow' | 'tiny';
  color: string;
}) {
  if (shape === 'heart') {
    return (
      <svg viewBox="0 0 24 24" className="w-full h-full" fill={color}>
        <path d="M12 21 C8 16 2 12 3 6.5 C4 3 8 2 11 5.5 L12 7 L13 5.5 C16 2 20 3 21 6.5 C22 12 16 16 12 21 Z" />
      </svg>
    );
  }
  if (shape === 'pointed') {
    return (
      <svg viewBox="0 0 24 24" className="w-full h-full" fill={color}>
        <path d="M12 2 C18 8 18 16 12 22 C6 16 6 8 12 2 Z" />
      </svg>
    );
  }
  if (shape === 'narrow') {
    return (
      <svg viewBox="0 0 24 24" className="w-full h-full" fill={color}>
        <ellipse cx="12" cy="12" rx="4.6" ry="10.5" />
      </svg>
    );
  }
  if (shape === 'tiny') {
    return (
      <svg viewBox="0 0 24 24" className="w-full h-full" fill={color}>
        {[0, 72, 144, 216, 288].map((a) => (
          <circle
            key={a}
            cx={12 + Math.cos((a * Math.PI) / 180) * 5.4}
            cy={12 + Math.sin((a * Math.PI) / 180) * 5.4}
            r="4.4"
          />
        ))}
        <circle cx="12" cy="12" r="2.2" fill="#FDE68A" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-full h-full" fill={color}>
      <path d="M12 3 C18 4 21 10 19 16 C17 21 10 22 6 18 C2 13 5 5 12 3 Z" />
    </svg>
  );
}

// Deterministic scattered drifting petals so layout stays stable across renders
const PETAL_SEEDS = [
  { left: 6, size: 18, delay: 0.05, dur: 3.1, drift: 38, rot: 25 },
  { left: 14, size: 14, delay: 0.25, dur: 2.8, drift: -28, rot: 70 },
  { left: 22, size: 22, delay: 0.1, dur: 3.4, drift: 44, rot: 110 },
  { left: 29, size: 15, delay: 0.48, dur: 2.9, drift: -34, rot: 15 },
  { left: 37, size: 19, delay: 0.18, dur: 3.2, drift: 30, rot: 140 },
  { left: 46, size: 13, delay: 0.56, dur: 2.7, drift: -22, rot: 45 },
  { left: 53, size: 21, delay: 0.08, dur: 3.5, drift: 36, rot: 95 },
  { left: 61, size: 16, delay: 0.34, dur: 3.0, drift: -40, rot: 180 },
  { left: 69, size: 20, delay: 0.22, dur: 3.3, drift: 26, rot: 60 },
  { left: 77, size: 14, delay: 0.52, dur: 2.85, drift: -36, rot: 120 },
  { left: 85, size: 19, delay: 0.14, dur: 3.15, drift: 34, rot: 35 },
  { left: 92, size: 16, delay: 0.42, dur: 3.05, drift: -30, rot: 155 },
  { left: 18, size: 12, delay: 0.72, dur: 2.75, drift: 28, rot: 85 },
  { left: 42, size: 17, delay: 0.65, dur: 3.1, drift: -32, rot: 210 },
  { left: 58, size: 15, delay: 0.78, dur: 2.95, drift: 24, rot: 50 },
  { left: 73, size: 18, delay: 0.62, dur: 3.25, drift: -26, rot: 135 },
  { left: 88, size: 13, delay: 0.85, dur: 2.8, drift: -22, rot: 195 },
  { left: 9, size: 15, delay: 0.9, dur: 2.9, drift: 32, rot: 10 },
];

const SPARKLE_SPOTS = [
  { top: '26%', left: '34%', delay: 0.35, size: 14 },
  { top: '22%', left: '66%', delay: 0.65, size: 12 },
  { top: '40%', left: '24%', delay: 0.5, size: 10 },
  { top: '44%', left: '75%', delay: 0.8, size: 13 },
  { top: '58%', left: '30%', delay: 0.95, size: 10 },
  { top: '55%', left: '70%', delay: 0.45, size: 11 },
];

export function FlowerOpeningAnimation({
  design,
  recipientName,
  onComplete,
  durationMs = 3400,
}: FlowerOpeningAnimationProps) {
  const meta = getFlowerDesignMeta(design);
  const [fading, setFading] = React.useState(false);

  React.useEffect(() => {
    if (!meta) {
      onComplete();
      return;
    }

    const fadeTimer = window.setTimeout(() => {
      setFading(true);
    }, Math.max(durationMs - 550, 900));

    const doneTimer = window.setTimeout(() => {
      onComplete();
    }, durationMs);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [meta, durationMs, onComplete]);

  if (!meta) return null;

  const handleSkip = () => {
    setFading(true);
    window.setTimeout(onComplete, 260);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Flower animation: ${meta.name}`}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-5 transition-opacity duration-500 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background: `radial-gradient(circle at 50% 42%, #FFFFFF 0%, ${meta.bgTint} 56%, ${meta.borderTint}55 100%)`,
      }}
    >
      {/* Drifting matching petals */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {PETAL_SEEDS.map((p, idx) => (
          <span
            key={idx}
            className="animate-petal-drift absolute top-0 block"
            style={
              {
                left: `${p.left}%`,
                width: `${p.size}px`,
                height: `${p.size}px`,
                animationDelay: `${p.delay}s`,
                animationDuration: `${p.dur}s`,
                '--petal-drift': `${p.drift}px`,
                transform: `rotate(${p.rot}deg)`,
              } as React.CSSProperties
            }
          >
            <PetalSvg
              shape={meta.petalShape}
              color={meta.petalColors[idx % meta.petalColors.length]}
            />
          </span>
        ))}
      </div>

      {/* Soft twinkling sparkle motes */}
      <div className="absolute inset-0 pointer-events-none">
        {SPARKLE_SPOTS.map((s, idx) => (
          <svg
            key={idx}
            viewBox="0 0 24 24"
            className="animate-sparkle absolute"
            style={{
              top: s.top,
              left: s.left,
              width: `${s.size}px`,
              height: `${s.size}px`,
              animationDelay: `${s.delay}s`,
            }}
            fill={meta.accent}
            aria-hidden="true"
          >
            <path d="M12 1 L14.6 9.4 L23 12 L14.6 14.6 L12 23 L9.4 14.6 L1 12 L9.4 9.4 Z" />
          </svg>
        ))}
      </div>

      {/* Skip control */}
      <button
        type="button"
        onClick={handleSkip}
        className="absolute top-5 right-5 z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[#FFFFFF]/85 hover:bg-[#FFFFFF] border border-[#FFADC9] text-[#872249] hover:text-[#4A0D25] rounded-sm backdrop-blur-sm transition-colors"
      >
        Lewati
        <X className="w-3.5 h-3.5" />
      </button>

      {/* Center animated bouquet */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="animate-bouquet-rise">
          <div className="animate-bouquet-sway drop-shadow-[0_24px_40px_rgba(245,27,110,0.2)]">
            <FlowerBouquetArt
              design={meta.id}
              animated
              className="w-[248px] h-[268px] sm:w-[300px] sm:h-[325px]"
            />
          </div>
        </div>

        <div className="animate-flower-caption mt-4 space-y-1.5">
          <p
            className="text-[11px] uppercase tracking-[0.22em] font-medium"
            style={{ color: meta.accent }}
          >
            {meta.name}
          </p>
          <p className="font-serif italic text-2xl sm:text-3xl text-[#4A0D25]">
            {recipientName?.trim()
              ? `Sebuket kecil untuk ${recipientName.trim()}`
              : 'Sebuket kecil untukmu'}
          </p>
          <p className="text-xs text-[#872249]">{meta.meaning}</p>
        </div>
      </div>
    </div>
  );
}
