"use client";

import { RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { resetDemo } from "@/app/actions";

export function ResetDemo() {
  const router = useRouter();
  const [message, setMessage] = useState<{ text: string; failed?: boolean }>();
  const [pending, startTransition] = useTransition();

  const reset = () =>
    startTransition(async () => {
      setMessage(undefined);
      const result = await resetDemo().catch(() => ({ error: "No connection. Check your internet and try again." }));
      setMessage(result ? { text: result.error, failed: true } : { text: "Demo restored to its starting state." });
      if (!result) router.refresh();
    });

  return (
    <div>
      <button type="button" disabled={pending} onClick={reset} className="btn btn-quiet w-full">
        <RotateCcw size={18} aria-hidden className={pending ? "animate-spin" : ""} />
        {pending ? "Resetting…" : "Reset demo"}
      </button>
      {message && (
        <p role="status" className={`mt-2 font-semibold ${message.failed ? "text-invalid" : "text-valid"}`}>{message.text}</p>
      )}
    </div>
  );
}
