"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PhoneShell } from "@/components/brand/Header";
import { PreLinkPanel } from "@/components/apply/PreLinkPanel";
import { checkLinkReportStatus, fetchCurrentSession, STEP04_STORAGE_KEY } from "@/lib/api";
import { findPersona } from "@/lib/personas";
import type { Step04Draft } from "@/lib/types";

export default function ConnectPage() {
  const router = useRouter();
  const [personaId, setPersonaId] = useState<string | undefined>();
  const [ready, setReady] = useState(false);
  const [building, setBuilding] = useState(false);
  const [detail, setDetail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const raw = window.sessionStorage.getItem(STEP04_STORAGE_KEY);
    if (raw) {
      try {
        const draft = JSON.parse(raw) as Step04Draft;
        setPersonaId(draft.personaId);
      } catch {
        // ignore a bad draft
      }
    }
    fetchCurrentSession()
      .then((session) => {
        if (!session.hasUser) router.replace("/");
        else setReady(true);
      })
      .catch(() => router.replace("/"));
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [router]);

  const persona = findPersona(personaId);

  const onLinkComplete = () => {
    setBuilding(true);
    setError(null);
    setDetail("Building your offer…");
    let attempts = 0;
    let finished = false;
    const source = new EventSource("/server/events/stream");
    const stop = () => {
      finished = true;
      source.close();
    };
    const poll = async () => {
      if (finished) return;
      attempts += 1;
      try {
        const res = await checkLinkReportStatus();
        if (res.status === "ready") {
          stop();
          router.push("/processing");
          return;
        }
        if (res.status === "failed") {
          stop();
          setBuilding(false);
          setError(res.error);
          return;
        }
        setDetail("Checking income, cash flow, and your scores…");
        if (attempts >= 40) {
          stop();
          setBuilding(false);
          setError("This is taking longer than usual. Try linking again.");
          return;
        }
        timer.current = setTimeout(() => void poll(), 2000);
      } catch (err) {
        stop();
        setBuilding(false);
        setError(err instanceof Error ? err.message : "Couldn’t finish the bank connection.");
      }
    };
    source.addEventListener("report-ready", () => {
      if (!finished) void poll();
    });
    void poll();
  };

  return (
    <PhoneShell>
      {!ready ? (
        <p className="px-6 py-16 text-center text-sm text-[#5c6b62]">Loading…</p>
      ) : building ? (
        <main className="mx-auto max-w-xl px-6 py-16 text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-[3px] border-[#14b85c] border-t-transparent" />
          <h1 className="mt-5 text-[26px] font-extrabold">Bank connected</h1>
          <p className="mt-2 text-[14px] text-[#5c6b62]">{detail}</p>
        </main>
      ) : (
        <main className="mx-auto max-w-xl px-6 py-12">
          <PreLinkPanel persona={persona} onLinkComplete={onLinkComplete} />
          {error && <p className="mt-4 rounded-2xl bg-[#fdecec] px-3 py-3 text-center text-[13px] font-bold text-[#9b1c1c]">{error}</p>}
        </main>
      )}
    </PhoneShell>
  );
}
