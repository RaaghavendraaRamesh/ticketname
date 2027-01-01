"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { groupCode } from "@/lib/format";

export function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <>
      <p data-testid="code" className="mx-auto mt-3 max-w-64 font-mono text-[15px] leading-relaxed select-all">{groupCode(code)}</p>
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
        className="mx-auto mt-1 flex min-h-11 items-center gap-2 px-3 font-bold text-accent"
      >
        {copied ? <><Check size={18} aria-hidden /> Copied</> : <><Copy size={18} aria-hidden /> Copy code</>}
      </button>
    </>
  );
}
