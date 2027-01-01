"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

// Reloads the page's data when a matching ticket changes. Realtime applies row
// level security, so people are only told about tickets they are allowed to see.
export function LiveRefresh({ filter, showStatus }: { filter?: string; showStatus?: boolean }) {
  const router = useRouter();
  const [live, setLive] = useState(false);

  useEffect(() => {
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    );
    const channel = supabase.channel(`tickets:${filter ?? "all"}`);
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;

    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 200);
    };
    // Phones pause connections in the background, so catch up on return.
    const onVisible = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVisible);

    supabase.realtime.setAuth().then(() => {
      if (stopped) return;
      channel
        .on("postgres_changes", { event: "*", schema: "public", table: "tickets", filter }, refresh)
        .subscribe((status) => {
          setLive(status === "SUBSCRIBED");
          if (status === "SUBSCRIBED") refresh(); // anything missed while connecting
        });
    });

    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, [filter, router]);

  if (!showStatus) return null;
  return (
    <span role="status" className="inline-flex items-center gap-2 text-sm font-bold">
      <span aria-hidden className={`size-2.5 rounded-full ${live ? "bg-valid" : "bg-line"}`} />
      {live ? "Live" : "Connecting…"}
    </span>
  );
}
