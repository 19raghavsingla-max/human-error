interface AstrolabeMotifProps {
  className?: string;
}

/**
 * Restrained concentric hairline geometry echoing the astronomical rings
 * on the approved HUMAN ERROR cover artwork. Purely decorative.
 */
export function AstrolabeMotif({ className = '' }: AstrolabeMotifProps) {
  return (
    <svg
      viewBox="0 0 600 600"
      fill="none"
      aria-hidden="true"
      className={`astrolabe-arc ${className}`}
    >
      <circle cx="300" cy="300" r="286" stroke="var(--accent-brass)" strokeWidth="0.6" strokeOpacity="0.22" />
      <circle cx="300" cy="300" r="236" stroke="var(--accent-brass)" strokeWidth="0.6" strokeOpacity="0.16" />
      <circle cx="300" cy="300" r="176" stroke="var(--accent-crimson)" strokeWidth="0.7" strokeOpacity="0.18" />
      <line x1="300" y1="6" x2="300" y2="594" stroke="var(--accent-brass)" strokeWidth="0.5" strokeOpacity="0.12" />
      <line x1="6" y1="300" x2="594" y2="300" stroke="var(--accent-brass)" strokeWidth="0.5" strokeOpacity="0.12" />
      <line x1="88" y1="512" x2="512" y2="88" stroke="var(--text-primary)" strokeWidth="0.5" strokeOpacity="0.08" />
      <circle cx="300" cy="64" r="3" stroke="var(--accent-brass)" strokeWidth="0.8" strokeOpacity="0.32" />
      <circle cx="300" cy="536" r="2.5" stroke="var(--accent-crimson)" strokeWidth="0.8" strokeOpacity="0.3" />
    </svg>
  );
}
