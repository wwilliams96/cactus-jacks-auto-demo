"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Header } from "@/components/brand/Header";
import { fetchCurrentSession } from "@/lib/api";
import type { CurrentSessionResponse } from "@/lib/types";

export default function ProcessingPage() {
  const router = useRouter();
  const [session, setSession] = useState<CurrentSessionResponse | null>(null);
  const [stage, setStage] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchCurrentSession()
      .then((data) => {
        if (!cancelled) setSession(data);
      })
      .catch(() => {});

    const t1 = setTimeout(() => setStage(1), 650);
    const t2 = setTimeout(() => setStage(2), 1400);
    const t3 = setTimeout(() => setStage(3), 2100);
    const t4 = setTimeout(() => {
      if (!cancelled) router.push("/garage");
    }, 2800);

    return () => {
      cancelled = true;
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [router]);

  const isInstant = session?.flowPath === "instant_hit";
  const autoScore = session?.report?.lendScore?.auto?.score;
  const genScore = session?.report?.lendScore?.generalist?.score;

  const steps = [
    {
      label: isInstant
        ? "Plaid Check Instant Link matched consumer profile (PLAID_NETWORK)"
        : "Plaid Link Consumer Report received (CLIENT_USER)",
      detail: isInstant
        ? "Retrieved precomputed LendScore V2 with zero bank login"
        : "Verified Income Insights, Cash Flow Insights & Network Insights",
    },
    {
      label: "Evaluating LendScore V2 · AUTO & GENERALIST",
      detail:
        autoScore != null || genScore != null
          ? `AUTO: ${autoScore?.toLocaleString() ?? "—"} · GENERALIST: ${genScore?.toLocaleString() ?? "—"} (1000–2000 scale)`
          : "Applying 1000–2000 auto underwriting tiers",
    },
    {
      label: "Sizing buying power, down payment & monthly estimate",
      detail: "Matching approved budget against Cactus Jack's showroom inventory",
    },
    {
      label: "Preparing My Garage",
      detail: "Loading your personalized pre-approval offer",
    },
  ];

  return (
    <div className="min-h-screen bg-[#f5f7f5]">
      <Header />

      <main className="mx-auto flex max-w-2xl flex-col items-center px-5 py-14">
        <div className="cj-card w-full rounded-3xl p-8 text-center sm:p-10">
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#08783a]">
            Step 08 · Application Processing
          </span>

          <div className="mx-auto mt-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#0f2a1a]">
            <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#14b85c] border-t-transparent" />
          </div>

          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-[#0f2a1a]">
            Preparing Your My Garage Offer…
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Feeding Plaid LendScore V2 ({isInstant ? "Instant Link" : "Plaid Link"}) into Cactus Jack&apos;s
            decisioning engine.
          </p>

          <ol className="mt-7 space-y-3 text-left">
            {steps.map((item, idx) => {
              const done = stage > idx;
              const active = stage === idx;
              return (
                <li
                  key={item.label}
                  className={`flex items-start gap-3 rounded-2xl border p-3.5 transition ${
                    done
                      ? "border-[#08783a]/30 bg-[#edfcf2]/70"
                      : active
                        ? "border-[#14b85c] bg-white shadow-sm"
                        : "border-slate-200 bg-slate-50/70 opacity-60"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      done
                        ? "bg-[#14b85c] text-[#0a1d12]"
                        : active
                          ? "bg-[#0f2a1a] text-[#14b85c]"
                          : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    {done ? "✓" : idx + 1}
                  </span>
                  <div>
                    <div className="text-sm font-bold text-[#0f2a1a]">{item.label}</div>
                    <div className="text-xs text-slate-600">{item.detail}</div>
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="mt-6">
            <Link href="/garage" className="text-xs font-bold text-[#08783a] hover:underline">
              Open My Garage now →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
