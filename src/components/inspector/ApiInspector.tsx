"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { INSPECTOR_CLEAR_EVENT, INSPECTOR_REFRESH_EVENT } from "@/lib/api";
import type { InspectorEvent } from "@/lib/types";

const POLL_MS = 2000;
const OPEN_WIDTH = "w-[400px]";

type InspectorSnapshot = {
  epoch?: number;
  events?: InspectorEvent[];
};

function pretty(value: unknown) {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function mergeEvents(current: InspectorEvent[], incoming: InspectorEvent[]) {
  const byId = new Map(current.map((event) => [event.id, event]));
  for (const event of incoming) byId.set(event.id, event);
  return [...byId.values()].sort((a, b) => a.timestamp.localeCompare(b.timestamp)).slice(-120);
}

export function ApiInspector() {
  const pathname = usePathname();
  const onDemo = pathname !== "/";
  const [userOpen, setUserOpen] = useState<boolean | null>(null);
  const [events, setEvents] = useState<InspectorEvent[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const epochRef = useRef(0);
  const open = userOpen ?? onDemo;

  useEffect(() => {
    let cancelled = false;

    const applySnapshot = (snapshot: InspectorSnapshot, mode: "replace" | "merge" = "replace") => {
      const incomingEpoch = snapshot.epoch ?? 0;
      if (incomingEpoch < epochRef.current) return;
      if (incomingEpoch > epochRef.current) {
        epochRef.current = incomingEpoch;
        setEvents(snapshot.events ?? []);
        if (!(snapshot.events ?? []).length) setSelectedId(null);
        return;
      }
      if (mode === "replace") {
        setEvents(snapshot.events ?? []);
        if (!(snapshot.events ?? []).length) setSelectedId(null);
        return;
      }
      setEvents((current) => mergeEvents(current, snapshot.events ?? []));
    };

    const refresh = async () => {
      try {
        const res = await fetch("/server/events/inspector", { cache: "no-store" });
        const data = (await res.json()) as InspectorSnapshot;
        if (!cancelled) applySnapshot(data, "replace");
      } catch {
        // ignore transient errors
      }
    };

    const clearLog = async () => {
      epochRef.current += 1;
      setEvents([]);
      setSelectedId(null);
      try {
        const res = await fetch("/server/events/clear", { method: "POST", cache: "no-store" });
        const data = (await res.json()) as InspectorSnapshot;
        if (!cancelled) applySnapshot({ epoch: data.epoch ?? epochRef.current, events: [] }, "replace");
      } catch {
        // keep local clear
      }
    };

    void refresh();
    const poll = setInterval(() => {
      void refresh();
    }, POLL_MS);
    window.addEventListener(INSPECTOR_REFRESH_EVENT, refresh);
    window.addEventListener(INSPECTOR_CLEAR_EVENT, clearLog);

    const source = new EventSource("/server/events/stream");
    source.addEventListener("inspector", (message) => {
      try {
        const event = JSON.parse((message as MessageEvent).data) as InspectorEvent;
        if (!cancelled) applySnapshot({ epoch: event.epoch ?? epochRef.current, events: [event] }, "merge");
      } catch {
        // ignore
      }
    });
    source.addEventListener("inspector-cleared", (message) => {
      try {
        const data = JSON.parse((message as MessageEvent).data) as InspectorSnapshot;
        if (!cancelled) applySnapshot({ epoch: data.epoch ?? epochRef.current + 1, events: [] }, "replace");
      } catch {
        if (!cancelled) {
          epochRef.current += 1;
          setEvents([]);
          setSelectedId(null);
        }
      }
    });

    return () => {
      cancelled = true;
      clearInterval(poll);
      window.removeEventListener(INSPECTOR_REFRESH_EVENT, refresh);
      window.removeEventListener(INSPECTOR_CLEAR_EVENT, clearLog);
      source.close();
    };
  }, []);

  const latestId = events[events.length - 1]?.id ?? null;
  useEffect(() => {
    if (latestId) setSelectedId(latestId);
  }, [latestId]);

  const selected = useMemo(
    () => events.find((event) => event.id === selectedId) ?? events[events.length - 1] ?? null,
    [events, selectedId],
  );

  return (
    <aside
      className={`sticky top-0 z-40 flex h-dvh shrink-0 flex-col border-l border-white/10 bg-[#0a1d12] text-white transition-[width] duration-200 max-lg:fixed max-lg:inset-y-0 max-lg:right-0 ${
        open ? `${OPEN_WIDTH} shadow-2xl` : "w-11"
      }`}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setUserOpen(!open)}
        className={`flex shrink-0 items-center gap-3 px-3 py-3 text-left ${
          open ? "justify-between border-b border-white/10" : "h-full flex-col justify-start pt-4"
        }`}
      >
        {open ? (
          <>
            <span className="text-sm font-semibold">Plaid API Inspector</span>
            <span className="text-[11px] text-white/60">
              {events.length} call{events.length === 1 ? "" : "s"} · Hide
            </span>
          </>
        ) : (
          <>
            <span className="text-[11px] font-semibold tracking-[0.18em] [writing-mode:vertical-rl]">
              API inspector
            </span>
            <span className="text-[10px] text-[#14b85c] [writing-mode:vertical-rl]">{events.length}</span>
          </>
        )}
      </button>

      {open && (
        <div className="flex min-h-0 flex-1 flex-col bg-[#0a1d12]">
          <div className="border-b border-white/10 bg-[#0f2a1a] px-4 py-2 text-[11px] text-white/65">
            Secrets &amp; last-4 SSN are redacted automatically.
          </div>

          <ol className="max-h-[38%] shrink-0 overflow-y-auto border-b border-white/10">
            {events.length === 0 && (
              <li className="px-4 py-6 text-xs leading-relaxed text-white/55">
                No Plaid calls yet. Complete Step 04 &amp; Step 07 to inspect <code>/user/create</code>,{" "}
                <code>/cra/report/get</code> (Instant Link), and on a miss <code>/link/token/create</code> +{" "}
                <code>CLIENT_USER</code> report retrieval.
              </li>
            )}
            {[...events].reverse().map((event) => {
              const failed = event.status != null && event.status >= 400;
              const isMiss =
                event.errorCode === "NO_MATCHING_USER" ||
                event.errorCode === "NO_ELIGIBLE_ITEMS_ON_PROFILE" ||
                event.errorCode === "REPORT_NOT_FOUND";
              return (
                <li key={event.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(event.id)}
                    className={`w-full border-b border-white/5 px-4 py-2.5 text-left text-xs transition ${
                      selected?.id === event.id ? "bg-white/10" : "hover:bg-white/5"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-mono font-semibold text-white">{event.endpoint}</span>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                          isMiss
                            ? "bg-amber-400/20 text-amber-300"
                            : failed
                              ? "bg-red-500/20 text-red-300"
                              : "bg-[#14b85c]/20 text-[#5ef09b]"
                        }`}
                      >
                        {event.source === "webhook" ? "HOOK" : event.status ?? "ERR"}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-white/50">
                      <span>{event.errorCode ? event.errorCode : event.method}</span>
                      <span>{event.durationMs != null ? `${event.durationMs}ms` : "event"}</span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="min-h-0 flex-1 overflow-y-auto p-4 font-mono text-[11px]">
            {selected ? (
              <div className="space-y-4">
                <div>
                  <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-white/50">
                    Request · {selected.method} {selected.endpoint}
                  </div>
                  <pre className="overflow-x-auto rounded-lg bg-black/35 p-3 text-[11px] leading-relaxed text-emerald-100/90">
                    {pretty(selected.request)}
                  </pre>
                </div>
                <div>
                  <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-white/50">
                    Response {selected.requestId ? `· ${selected.requestId}` : ""}
                  </div>
                  <pre className="overflow-x-auto rounded-lg bg-black/35 p-3 text-[11px] leading-relaxed text-white/85">
                    {pretty(selected.response)}
                  </pre>
                </div>
              </div>
            ) : (
              <div className="text-xs text-white/45">Select a call to view sanitized payloads.</div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
