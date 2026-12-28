import coverFront from '../assets/cover-front.webp';
import coverFrontSm from '../assets/cover-front-sm.webp';
import { AstrolabeMotif } from './AstrolabeMotif';

interface HeroSceneFallbackProps {
  editionLabel: string;
  caption?: string;
}

/**
 * Graceful static fallback for loading, reduced-motion, low-power,
 * or WebGL-unavailable environments. Always preserves the approved cover.
 */
export function HeroSceneFallback({ editionLabel, caption }: HeroSceneFallbackProps) {
  return (
    <div className="relative flex w-full items-center justify-center py-4">
      <AstrolabeMotif className="pointer-events-none absolute h-[112%] w-[112%] max-w-[520px] opacity-45" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 rounded-full opacity-25 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 28% 45%, var(--accent-crimson), transparent 62%), radial-gradient(circle at 76% 58%, var(--accent-teal), transparent 62%)',
        }}
      />
      <figure className="relative z-10 w-full max-w-[300px] sm:max-w-[340px]">
        <img
          src={coverFront}
          srcSet={`${coverFrontSm} 480w, ${coverFront} 900w`}
          sizes="(max-width: 640px) 300px, 340px"
          width={900}
          height={1350}
          alt="Front cover artwork for HUMAN ERROR by Raghav Singla"
          fetchPriority="high"
          decoding="async"
          className="w-full h-auto rounded-[var(--radius-sm)] border border-[var(--border-subtle)] shadow-[0_28px_72px_rgba(0,0,0,0.68)]"
        />
        <figcaption className="mt-3 text-center font-ui text-[10px] tracking-[0.16em] uppercase text-[var(--text-muted)]">
          {caption ?? editionLabel}
        </figcaption>
      </figure>
    </div>
  );
}
