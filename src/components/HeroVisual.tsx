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

/**
 * Full-width 3D hero background stage (no captions, labels, or decorative text beneath).
 * Gracefully degrades to the approved cover artwork on reduced motion / no WebGL.
 */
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
    <div className="relative h-full w-full">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-28 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 36% 58%, var(--accent-teal), transparent 52%), radial-gradient(circle at 64% 52%, var(--accent-crimson), transparent 52%)',
        }}
      />

      <SceneErrorBoundary fallback={fallback}>
        <Suspense fallback={fallback}>
          <LazyFracturedRealityScene paused={paused} onWebGLFailure={handleFailure} />
        </Suspense>
      </SceneErrorBoundary>

      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-pressed={paused}
        aria-label={paused ? 'Resume 3D scene motion' : 'Pause 3D scene motion'}
        className="absolute bottom-4 right-5 z-20 inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 px-2.5 text-[var(--text-secondary)] hover:border-[var(--accent-brass)] hover:text-[var(--text-heading)] transition-colors"
      >
        {paused ? (
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
