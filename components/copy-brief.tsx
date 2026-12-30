"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/button";

type CopyBriefProps = {
  brief: string;
  labels: { brief: string; copy: string; copied: string; failed: string };
};

/** The brief and its Copy button. The text is on the page, so it can also be copied by hand. */
export function CopyBrief({ brief, labels }: CopyBriefProps) {
  const text = useRef<HTMLPreElement>(null);
  const [result, setResult] = useState<"copied" | "failed">();

  async function copy() {
    // Emptied first, so screen readers announce the result of a second copy too.
    setResult(undefined);
    try {
      // Throws when the browser blocks the clipboard or doesn't have one.
      await navigator.clipboard.writeText(brief);
      setResult("copied");
    } catch {
      // Selects the text, so only the copy itself is left to do by hand.
      if (text.current) window.getSelection()?.selectAllChildren(text.current);
      setResult("failed");
    }
  }

  return (
    <>
      {/* It scrolls, so it takes focus: that lets the keyboard scroll it. */}
      <pre
        ref={text}
        tabIndex={0}
        role="region"
        aria-label={labels.brief}
        className="mt-4 max-h-64 overflow-y-auto rounded-avatar border border-border bg-surface p-4 type-mono-label whitespace-pre-wrap text-muted wrap-anywhere"
      >
        {/* The brief is always in English, whatever the language of the page. */}
        <code lang="en" className="font-mono">
          {brief}
        </code>
      </pre>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button onClick={copy}>{labels.copy}</Button>
        <p role="status" className="type-body-small text-muted">
          {result && labels[result]}
        </p>
      </div>
    </>
  );
}
