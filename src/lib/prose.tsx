import type { ReactNode } from 'react';
import { Link } from 'react-router';

/**
 * Safely parses inline manuscript formatting (*italic* and [^n] footnote refs)
 * into React nodes without dangerouslySetInnerHTML.
 */
export function renderRichParagraph(text: string, paragraphIndex: number): ReactNode[] {
  const tokenRegex = /(\[\^\d+\]|\*[^*]+\*)/g;
  const parts = text.split(tokenRegex);

  return parts.map((segment, idx) => {
    const key = `${paragraphIndex}-${idx}`;
    if (segment.startsWith('[^') && segment.endsWith(']')) {
      const refNum = segment.slice(2, -1);
      return (
        <Link
          key={key}
          to={`/references#ref-${refNum}`}
          className="footnote-ref"
          aria-label={`Reference note ${refNum}`}
          title={`View reference ${refNum}`}
        >
          {refNum}
        </Link>
      );
    }
    if (segment.startsWith('*') && segment.endsWith('*') && segment.length > 2) {
      return <em key={key}>{segment.slice(1, -1)}</em>;
    }
    return <span key={key}>{segment}</span>;
  });
}
