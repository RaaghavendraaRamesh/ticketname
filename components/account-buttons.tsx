"use client";

import { LoaderCircle } from "lucide-react";
import { useState, useTransition } from "react";
import { switchAccount } from "@/app/actions";
import { ACCOUNTS, type AccountKey, type Role } from "@/lib/accounts";

export function AccountButtons({ roles, currentId, onSwitched }: { roles?: Role[]; currentId?: string; onSwitched?: (role: Role) => void }) {
  const [switching, setSwitching] = useState<AccountKey>();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const choose = (key: AccountKey) =>
    startTransition(async () => {
      setSwitching(key);
      setError("");
      const result = await switchAccount(key).catch(() => ({ error: "No connection. Check your internet and try again." }));
      if (result) setError(result.error);
      else onSwitched?.(ACCOUNTS[key].role);
    });

  return (
    <div className="grid gap-2">
      {(Object.keys(ACCOUNTS) as AccountKey[])
        .filter((key) => !roles || roles.includes(ACCOUNTS[key].role))
        .map((key) => {
          const { id, name, about } = ACCOUNTS[key];
          const current = id === currentId;
          return (
            <button
              key={key}
              type="button"
              disabled={pending}
              onClick={() => choose(key)}
              className={`flex min-h-16 items-center gap-3 rounded-xl border-2 px-4 text-left ${current ? "border-accent" : "border-line hover:border-ink"}`}
            >
              <span className="grow">
                <span className="block font-bold">{name}</span>
                <span className="block text-sm text-muted">{about}</span>
              </span>
              {pending && switching === key ? (
                <LoaderCircle className="animate-spin" aria-label="Switching" />
              ) : (
                current && <span className="text-sm font-bold text-accent">Using now</span>
              )}
            </button>
          );
        })}
      {error && <p role="alert" className="font-semibold text-invalid">{error}</p>}
    </div>
  );
}
