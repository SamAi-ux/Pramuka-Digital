import { useMemo } from 'react';
import { sanitizeRichHtml } from '../utils/richContent';

interface RichContentViewerProps {
  html: string;
  className?: string;
}

export function RichContentViewer({ html, className = '' }: RichContentViewerProps) {
  const safeHtml = useMemo(() => sanitizeRichHtml(html), [html]);

  if (!safeHtml) {
    return (
      <p className="text-sm text-cokelat/70 dark:text-[#B8A39B]">
        Belum ada keterangan tertulis untuk konten ini.
      </p>
    );
  }

  return (
    <div
      className={`scout-rich-content text-sm sm:text-[15px] leading-relaxed text-cokelat/90 dark:text-[#EDE2D8] break-words
        [&_h1]:font-display [&_h1]:text-xl [&_h1]:sm:text-2xl [&_h1]:font-bold [&_h1]:text-cokelat [&_h1]:dark:text-[#FAF8F5] [&_h1]:mt-4 [&_h1]:mb-2
        [&_h2]:font-display [&_h2]:text-lg [&_h2]:sm:text-xl [&_h2]:font-bold [&_h2]:text-cokelat [&_h2]:dark:text-[#FAF8F5] [&_h2]:mt-4 [&_h2]:mb-2
        [&_h3]:font-display [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-cokelat [&_h3]:dark:text-[#FAF8F5] [&_h3]:mt-3 [&_h3]:mb-1.5
        [&_p]:my-2
        [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-2 [&_ul]:space-y-1
        [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-2 [&_ol]:space-y-1
        [&_blockquote]:border-l-4 [&_blockquote]:border-cokelat/40 [&_blockquote]:dark:border-[#E8C597]/40 [&_blockquote]:pl-3.5 [&_blockquote]:py-1 [&_blockquote]:my-3 [&_blockquote]:italic [&_blockquote]:text-cokelat/80 [&_blockquote]:dark:text-[#D7C4B8]
        [&_a]:text-hijau [&_a]:dark:text-[#81C784] [&_a]:underline [&_a]:font-medium [&_a]:break-all hover:[&_a]:opacity-80
        [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-xl [&_img]:my-3 [&_img]:border [&_img]:border-khaki/30 [&_img]:dark:border-[#3E2D26]
        [&_video]:w-full [&_video]:rounded-xl [&_video]:my-3 [&_video]:bg-black
        [&_[data-scout-video]]:relative [&_[data-scout-video]]:w-full [&_[data-scout-video]]:aspect-video [&_[data-scout-video]]:my-3 [&_[data-scout-video]]:overflow-hidden [&_[data-scout-video]]:rounded-xl [&_[data-scout-video]]:border [&_[data-scout-video]]:border-khaki/30 [&_[data-scout-video]]:dark:border-[#3E2D26]
        [&_iframe]:w-full [&_iframe]:h-full [&_iframe]:border-0
        ${className}`}
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  );
}
