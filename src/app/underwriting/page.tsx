"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PhoneShell } from "@/components/brand/Header";
import { InsightsShowcase } from "@/components/insights/InsightsShowcase";
import { fetchCurrentSession } from "@/lib/api";
import type { CurrentSessionResponse } from "@/lib/types";

export default function UnderwritingPage() {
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
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load the underwriting file.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const name = session?.applicant ? `${session.applicant.firstName} ${session.applicant.lastName}` : "This applicant";

  return (
    <PhoneShell>
      <main className="mx-auto max-w-4xl px-6 py-10">
        <p className="text-sm font-bold text-[#08783a]">Underwriting file</p>
        <h1 className="mt-2 text-4xl font-extrabold leading-tight">What Plaid returned</h1>
        <p className="mt-2 max-w-2xl text-[14px] text-[#5c6b62]">
          LendScore, income, cash flow, and fraud signals for the application in progress. This file stays available from the header.
        </p>

        {loading && <div className="cj-card mt-6 rounded-3xl p-10 text-center text-sm text-slate-600">Loading the file…</div>}

        {!loading && (error || !session?.report) && (
          <div className="cj-card mt-6 rounded-3xl p-8 text-center">
            <h2 className="text-xl font-extrabold text-[#0f2a1a]">No products yet</h2>
            <p className="mt-2 text-sm text-slate-600">
              {error ?? "Run an application first. The file fills in after Instant Link or the bank connection returns a report."}
            </p>
            <Link href="/" className="cj-green-btn mt-5">
              Get Pre-Approved
            </Link>
          </div>
        )}

        {!loading && session?.report && (
          <>
            <div className="mt-6 rounded-3xl bg-[#0f2a1a] p-5 text-white">
              <p className="text-[12px] font-bold uppercase tracking-wide text-[#8dcea8]">{session.flowPath === "instant_hit" ? "Instant Link" : "Bank connected"}</p>
              <p className="mt-1 text-[22px] font-extrabold">{name}</p>
            </div>
            {session.report.productErrors.length > 0 && (
              <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                <div className="font-bold">Sandbox product notices</div>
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
                idv={session.idv}
              />
            </div>
            <Link href="/garage" className="cj-green-btn mt-6">
              Back to My Garage
            </Link>
          </>
        )}
      </main>
    </PhoneShell>
  );
}
