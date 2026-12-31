import { useEffect, useRef } from 'react';
import { Star } from 'lucide-react';
import { trackEvent } from '../lib/analytics';
import { Reveal } from './Reveal';

interface ReaderTestimonial {
  readonly id: string;
  readonly reviewer: string;
  readonly rating: 5;
  readonly quote: string;
}

const READER_TESTIMONIALS: readonly ReaderTestimonial[] = [
  {
    id: 'shurjal-panat',
    reviewer: 'SHURJAL PANAT',
    rating: 5,
    quote: 'CRAZY BOOK BY RAGHAV SINGLA.. LOVED IT!',
  },
  {
    id: 'priyanshu',
    reviewer: 'PRIYANSHU',
    rating: 5,
    quote: 'NICE IDEOLOGY',
  },
  {
    id: 'arnav-arora',
    reviewer: 'ARNAV ARORA',
    rating: 5,
    quote: 'CONGRATS!! AMAZING BOOK',
  },
] as const;

const GOLD_STAR_COLOR = '#d4af5f';

export function ReaderTestimonials() {
  const sectionRef = useRef<HTMLElement>(null);
  const trackedRef = useRef(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || trackedRef.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting) && !trackedRef.current) {
          trackedRef.current = true;
          trackEvent('testimonials_view', { section: 'what_remains_with_the_reader' });
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="testimonials-heading"
      className="scroll-mt-20 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/45"
    >
      <div className="mx-auto max-w-[var(--container-max)] px-5 py-16 sm:px-8 md:py-24 space-y-12">
        <Reveal>
          <div className="mx-auto max-w-[46rem] space-y-3 text-center">
            <h2
              id="testimonials-heading"
              className="font-display text-3xl sm:text-5xl font-normal uppercase tracking-[0.06em] leading-[1.06] text-[var(--text-heading)]"
            >
              WHAT REMAINS WITH THE READER
            </h2>
            <p className="font-reading text-base sm:text-lg italic leading-[1.68] text-[var(--text-secondary)]">
              Real words. Real perspectives. A book that leaves an impression.
            </p>
            <div
              aria-hidden="true"
              className="mx-auto mt-4 h-px w-16 bg-[#d4af5f]/55"
            />
          </div>
        </Reveal>

        <div className="mx-auto grid max-w-xl grid-cols-1 gap-6 lg:max-w-none lg:grid-cols-3 lg:gap-7">
          {READER_TESTIMONIALS.map((item, idx) => (
            <Reveal key={item.id} delayMs={idx * 75} className="h-full">
              <article className="group relative flex h-full flex-col justify-between rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/85 px-7 py-8 sm:px-8 sm:py-9 transition-[transform,border-color,background-color] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-1 hover:border-[#d4af5f]/55 hover:bg-[var(--bg-surface)]">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px origin-left scale-x-0 bg-[#d4af5f]/80 transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-x-100"
                />

                <div className="space-y-6">
                  <div
                    role="img"
                    aria-label={`${item.rating} out of 5 stars`}
                    className="flex items-center gap-1.5"
                    data-testid={`testimonial-stars-${item.id}`}
                  >
                    {Array.from({ length: item.rating }).map((_, starIdx) => (
                      <Star
                        key={starIdx}
                        className="h-[18px] w-[18px] shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-105"
                        color={GOLD_STAR_COLOR}
                        fill={GOLD_STAR_COLOR}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    ))}
                  </div>

                  <blockquote className="relative pl-5 border-l border-[#d4af5f]/40 font-reading text-[1.12rem] sm:text-[1.18rem] leading-[1.68] tracking-[0.02em] text-[var(--text-primary)]">
                    &ldquo;{item.quote}&rdquo;
                  </blockquote>
                </div>

                <div className="mt-9 border-t border-[var(--border-subtle)]/80 pt-5">
                  <p className="font-display text-lg tracking-[0.14em] uppercase text-[var(--text-heading)]">
                    {item.reviewer}
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
