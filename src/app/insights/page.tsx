"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PhoneShell } from "@/components/brand/Header";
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
    <PhoneShell>
      <main className="mx-auto max-w-4xl px-6 py-10">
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
            <div className="rounded-3xl bg-[#2fbf6a] p-5 text-white">
              <p className="text-[13px] font-bold">Income verified</p>
              <h1 className="mt-1 text-[26px] font-extrabold leading-tight">
                {session.applicant?.firstName ?? "You"}, your bank covered the pay stub.
              </h1>
              <p className="mt-2 text-[14px] leading-snug text-white/90">
                Plaid returned income, cash flow, and network insights plus LendScore. That replaces the document upload.
              </p>
              <button type="button" onClick={() => router.push("/processing")} className="mt-4 w-full rounded-full bg-[#111] py-3 text-[15px] font-extrabold">
                See my terms
              </button>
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

            <button type="button" onClick={() => router.push("/processing")} className="cj-green-btn mt-6">
              See my terms
            </button>
          </>
        )}
      </main>
    </PhoneShell>
  );
}
