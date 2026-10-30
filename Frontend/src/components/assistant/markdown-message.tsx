"use client";

import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { cn } from "@/lib/utils";

type MarkdownMessageProps = {
  content: string;
  className?: string;
};

/**
 * Renders assistant Markdown (tables, lists, bold) as readable HTML.
 */
export function MarkdownMessage({ content, className }: MarkdownMessageProps) {
  return (
    <div
      className={cn(
        "assistant-md w-full min-w-0 max-w-full text-sm leading-relaxed break-words overflow-hidden",
        "[&_p]:my-2 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0",
        "[&_ul]:my-2 [&_ul]:list-disc [&_ul]:pr-5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pr-5",
        "[&_li]:my-0.5",
        "[&_strong]:font-semibold",
        "[&_hr]:my-3 [&_hr]:border-border/50",
        "[&_code]:rounded [&_code]:bg-background/60 [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-[0.8em]",
        "[&_pre]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-background/60 [&_pre]:p-2",
        "[&_table]:my-3 [&_table]:w-full [&_table]:border-collapse [&_table]:text-xs",
        "[&_th]:border [&_th]:border-border/60 [&_th]:bg-background/50 [&_th]:px-2 [&_th]:py-1.5 [&_th]:text-right [&_th]:font-medium",
        "[&_td]:border [&_td]:border-border/50 [&_td]:px-2 [&_td]:py-1.5 [&_td]:text-right [&_td]:align-top",
        "[&_blockquote]:my-2 [&_blockquote]:border-r-2 [&_blockquote]:border-border [&_blockquote]:pr-3 [&_blockquote]:text-muted-foreground",
        className,
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => {
            const url = href ?? "#";
            const external = /^https?:\/\//i.test(url);
            if (external) {
              return (
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-2"
                >
                  {children}
                </a>
              );
            }
            return (
              <Link href={url} className="underline underline-offset-2">
                {children}
              </Link>
            );
          },
          table: ({ children }) => (
            <div className="my-2.5 max-w-full overflow-x-auto rounded-lg border border-border/50">
              <table className="w-full min-w-full border-collapse text-xs">
                {children}
              </table>
            </div>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
