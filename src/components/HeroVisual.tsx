import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { Pause, Play } from 'lucide-react';
import { HeroSceneFallback } from './HeroSceneFallback';

const LazyFracturedRealityScene = lazy(() => import('./FracturedRealityScene'));

class SceneErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

function detectWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

interface HeroVisualProps {
  editionLabel: string;
}

export function HeroVisual({ editionLabel }: HeroVisualProps) {
  const [canRender3D, setCanRender3D] = useState(false);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setCanRender3D(false);
      return;
    }
    setCanRender3D(detectWebGL());
  }, []);

  const handleFailure = useCallback(() => {
    setFailed(true);
  }, []);

  const fallback = <HeroSceneFallback editionLabel={editionLabel} />;

  if (!canRender3D || failed) {
    return fallback;
  }

  return (
    <div className="relative h-[420px] sm:h-[500px] lg:h-[560px] w-full">
      {/* Subtle atmospheric glow anchoring sculpture to obsidian canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full opacity-25 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 30% 48%, var(--accent-teal), transparent 56%), radial-gradient(circle at 72% 44%, var(--accent-crimson), transparent 56%)',
        }}
      />

      <SceneErrorBoundary fallback={fallback}>
        <Suspense fallback={fallback}>
          <LazyFracturedRealityScene paused={paused} onWebGLFailure={handleFailure} />
        </Suspense>
      </SceneErrorBoundary>

      <div className="absolute bottom-3 left-0 right-0 flex items-center justify-between px-2 pointer-events-none">
        <span className="font-ui text-[10px] tracking-[0.18em] uppercase text-[var(--text-muted)]">
          The Fractured Reality · Interactive Study
        </span>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          aria-label={paused ? 'Resume 3D scene motion' : 'Pause 3D scene motion'}
          className="pointer-events-auto inline-flex min-h-[34px] items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/85 px-2.5 font-ui text-[10px] tracking-[0.12em] uppercase text-[var(--text-secondary)] hover:border-[var(--accent-brass)] hover:text-[var(--text-heading)] transition-colors"
        >
          {paused ? (
            <>
              <Play className="h-3 w-3" aria-hidden="true" />
              <span>Play</span>
            </>
          ) : (
            <>
              <Pause className="h-3 w-3" aria-hidden="true" />
              <span>Pause</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
