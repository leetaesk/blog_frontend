import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import DOMPurify from 'dompurify';
import Lightbox from 'yet-another-react-lightbox';
import Zoom from 'yet-another-react-lightbox/plugins/zoom';
import 'yet-another-react-lightbox/styles.css';

const plugins = [Zoom];

export default function PostContent({ content }: { content: string }) {
  const [index, setIndex] = useState(-1);
  const opener = useRef<HTMLImageElement | null>(null);
  const markup = useMemo(() => ({ __html: DOMPurify.sanitize(content) }), [content]);
  const [slides, setSlides] = useState<{ src: string; alt: string }[]>([]);
  const images = useRef<HTMLImageElement[]>([]);
  const container = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const body = container.current;
    if (!body) return;
    images.current = Array.from(body.querySelectorAll<HTMLImageElement>('img[src]')).filter(
      (img) => img.getAttribute('src')?.trim() && !img.closest('a,button'),
    );
    images.current.forEach((img, i) => {
      const alt =
        img.alt ||
        img.closest('figure')?.querySelector('figcaption')?.textContent ||
        `사진 ${i + 1}`;
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', alt + ' 크게 보기');
      img.tabIndex = 0;
    });
  }, [markup]);

  function open(target: EventTarget) {
    if (!(target instanceof HTMLImageElement)) return;
    const selected = images.current.indexOf(target);
    if (selected < 0) return;
    opener.current = target;
    setSlides(images.current.map((img) => ({ src: img.currentSrc || img.src, alt: img.alt })));
    setIndex(selected);
  }

  return (
    <>
      <div
        className="prose prose-lg post-content dark:prose-invert prose-p:text-textDark dark:prose-p:text-textWhite prose-h3:text-textDark dark:prose-h3:text-textWhite prose-strong:text-textDark dark:prose-strong:text-textWhite max-w-none"
        ref={container}
        dangerouslySetInnerHTML={markup}
        onClick={(e) => open(e.target)}
        onKeyDown={(e) => {
          if (e.target instanceof HTMLImageElement && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            open(e.target);
          }
        }}
      />
      {slides.length > 0 && (
        <Lightbox
          open={index >= 0}
          index={Math.max(0, index)}
          close={() => setIndex(-1)}
          slides={slides}
          plugins={plugins}
          zoom={{ scrollToZoom: true, maxZoomPixelRatio: 4 }}
          controller={{ closeOnBackdropClick: true, aria: true }}
          carousel={{ finite: true, preload: 1 }}
          render={
            slides.length === 1 ? { buttonPrev: () => null, buttonNext: () => null } : undefined
          }
          labels={{
            Close: '닫기',
            Previous: '이전 사진',
            Next: '다음 사진',
            'Zoom in': '확대',
            'Zoom out': '축소',
          }}
          on={{ exited: () => opener.current?.focus({ preventScroll: true }) }}
        />
      )}
    </>
  );
}
