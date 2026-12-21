"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Header } from "@/components/brand/Header";
import { InsightsShowcase } from "@/components/insights/InsightsShowcase";
import { fetchCurrentSession } from "@/lib/api";
import type { CurrentSessionResponse } from "@/lib/types";

export default function InsightsPage() {
  const router = useRouter();
  const [session, setSession] = useState<CurrentSessionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchCurrentSession()
      .then((data) => {
        if (!cancelled) setSession(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load Consumer Report.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#f5f7f5]">
      <Header />

      <main className="mx-auto max-w-5xl px-5 py-8 sm:py-10">
        {loading && (
          <div className="cj-card rounded-3xl p-10 text-center text-sm text-slate-600">
            Loading Consumer Report insights…
          </div>
        )}

        {!loading && (error || !session?.report) && (
          <div className="cj-card rounded-3xl p-8 text-center">
            <h1 className="text-xl font-extrabold text-[#0f2a1a]">No Linked Consumer Report Yet</h1>
            <p className="mt-2 text-sm text-slate-600">
              {error ?? "Complete Step 07 and connect a bank through Plaid Link to inspect returned insights."}
            </p>
            <Link
              href="/"
              className="mt-5 inline-block rounded-xl bg-[#14b85c] px-5 py-2.5 text-sm font-bold text-[#0a1d12]"
            >
              Return to Step 04
            </Link>
          </div>
        )}

        {!loading && session?.report && (
          <>
            {/* Banner */}
            <div className="cj-hero rounded-3xl p-6 text-white sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-2 rounded-full bg-[#14b85c]/20 px-3 py-1 font-mono text-[11px] font-bold text-[#83e8af]">
                    PLAID LINK COMPLETE · CLIENT_USER REPORT
                  </span>
                  <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                    Income Verified &amp; Plaid Check Insights Ready
                  </h1>
                  <p className="mt-1.5 max-w-2xl text-sm text-white/80">
                    Instead of asking {session.applicant?.firstName ?? "the applicant"} to upload pay stubs in Persona,
                    Plaid Link returned Income Insights, Cash Flow Insights, Network Insights, and LendScore V2 (AUTO
                    &amp; GENERALIST) in one step.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => router.push("/processing")}
                  className="shrink-0 rounded-xl bg-[#14b85c] px-6 py-3.5 text-sm font-extrabold text-[#0a1d12] shadow-lg transition hover:bg-[#10a050]"
                >
                  Continue to Application Processing →
                </button>
              </div>
            </div>

            {session.report.productErrors.length > 0 && (
              <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                <div className="font-bold">Sandbox product notices:</div>
                <ul className="mt-1 list-disc pl-4">
                  {session.report.productErrors.map((msg) => (
                    <li key={msg}>{msg}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-6">
              <InsightsShowcase
                report={session.report}
                statedMonthlyIncome={session.applicant?.statedMonthlyIncome}
              />
            </div>

            <div className="mt-8 flex justify-end">
              <button
                type="button"
                onClick={() => router.push("/processing")}
                className="rounded-xl bg-[#0f2a1a] px-7 py-4 text-base font-extrabold text-[#14b85c] shadow-lg transition hover:bg-[#173d28]"
              >
                Feed LendScore V2 into Application Processing (Step 08) →
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
