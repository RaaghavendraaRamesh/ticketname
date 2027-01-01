import type { ReactNode } from "react";
import type { Role } from "@/lib/accounts";
import { AccountButtons } from "./account-buttons";

export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl bg-wash p-6">
      <h2 className="text-xl">{title}</h2>
      <div className="mt-2 text-muted">{children}</div>
    </div>
  );
}

export function SwitchPrompt({ title, roles }: { title: string; roles: Role[] }) {
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl">{title}</h1>
      <p className="mt-2 mb-5 text-muted">Choose a demo account to continue. There is no password.</p>
      <AccountButtons roles={roles} />
    </div>
  );
}

export function FormError({ state }: { state: { error: string } | null }) {
  return state && <p role="alert" className="rounded-xl bg-[#fde3e3] p-4 font-semibold text-invalid">{state.error}</p>;
}
