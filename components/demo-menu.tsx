"use client";

import { ChevronDown, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import type { Role } from "@/lib/accounts";
import { AccountButtons } from "./account-buttons";
import { ResetDemo } from "./reset-demo";

const HOME: Record<Role, string> = { fan: "/", organiser: "/dashboard", staff: "/scan" };

export function DemoMenu({ profile }: { profile: { id: string; name: string } | null }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="flex min-h-11 items-center gap-2 rounded-full border border-line py-1 pr-3 pl-1.5 text-sm font-bold whitespace-nowrap hover:border-ink"
      >
        <DemoLabel />
        {profile?.name ?? "Sign in"}
        <ChevronDown size={16} aria-hidden />
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="demo-menu-title"
        onClick={(event) => event.target === dialog.current && dialog.current.close()}
        className="mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-md rounded-t-3xl sm:mb-auto sm:rounded-3xl"
      >
        <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="demo-menu-title" className="text-xl">Demo accounts</h2>
            <button type="button" aria-label="Close" onClick={() => dialog.current?.close()} className="-mr-2 grid size-11 place-items-center">
              <X aria-hidden />
            </button>
          </div>
          <AccountButtons
            currentId={profile?.id}
            onSwitched={(role) => {
              dialog.current?.close();
              router.push(HOME[role]);
            }}
          />
          <div className="mt-5 border-t border-line pt-5">
            <ResetDemo onReset={() => router.refresh()} />
          </div>
          <p className="mt-4 text-sm text-muted">Every event, person and payment here is fictional.</p>
        </div>
      </dialog>
    </>
  );
}

export function DemoLabel() {
  return <span className="rounded-full bg-ink px-2.5 py-1 text-xs font-bold text-white">Demo</span>;
}
