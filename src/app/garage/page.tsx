"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Header } from "@/components/brand/Header";
import { LendScorePanel } from "@/components/insights/LendScoreCard";
import { InsightsShowcase } from "@/components/insights/InsightsShowcase";
import { fetchCurrentSession, resetDemoSession } from "@/lib/api";
import { buildAutoOffer } from "@/lib/offer";
import { SAMPLE_INVENTORY } from "@/lib/inventory";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import type { CurrentSessionResponse } from "@/lib/types";

export default function MyGaragePage() {
  const router = useRouter();
  const [session, setSession] = useState<CurrentSessionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showInsightsDrawer, setShowInsightsDrawer] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchCurrentSession()
      .then((data) => {
        if (!cancelled) setSession(data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const decision = useMemo(() => {
    if (!session?.report) return null;
    return buildAutoOffer(
      session.report,
      session.applicant?.vehicleBudget ?? 20000,
      session.applicant?.statedMonthlyIncome ?? 4500,
    );
  }, [session]);

  const handleRunAnother = async () => {
    await resetDemoSession().catch(() => {});
    router.push("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f5f7f5]">
        <Header />
        <main className="mx-auto max-w-5xl px-5 py-12">
          <div className="cj-card rounded-3xl p-10 text-center text-sm text-slate-600">Loading My Garage…</div>
        </main>
      </div>
    );
  }

  if (!session?.report || !decision) {
    return (
      <div className="min-h-screen bg-[#f5f7f5]">
        <Header />
        <main className="mx-auto max-w-3xl px-5 py-12">
          <div className="cj-card rounded-3xl p-8 text-center">
            <h1 className="text-2xl font-extrabold text-[#0f2a1a]">My Garage is Empty</h1>
            <p className="mt-2 text-sm text-slate-600">
              Start an application on Step 04 to see Instant Link or Plaid Link decisioning in action.
            </p>
            <Link
              href="/"
              className="mt-5 inline-block rounded-xl bg-[#14b85c] px-6 py-3 text-sm font-extrabold text-[#0a1d12]"
            >
              Start Step 04 Get Approved →
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const isInstant = session.flowPath === "instant_hit";
  const matchedVehicles =
    decision.tier === "declined"
      ? []
      : SAMPLE_INVENTORY.filter((car) => car.price <= decision.buyingPower);

  return (
    <div className="min-h-screen bg-[#f5f7f5]">
      <Header />

      <main className="mx-auto max-w-5xl px-5 py-8 sm:py-10">
        {/* Step 09 My Garage Hero */}
        <section
          className={`rounded-3xl p-6 text-white shadow-xl sm:p-8 ${
            decision.tier === "declined"
              ? "bg-gradient-to-br from-slate-900 via-slate-800 to-rose-950"
              : "cj-hero"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/15 px-3 py-1 font-mono text-[11px] font-bold">
                STEP 09 · MY GARAGE
              </span>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  isInstant
                    ? "bg-[#14b85c] text-[#0a1d12]"
                    : "bg-sky-400/20 text-sky-200 ring-1 ring-sky-300/40"
                }`}
              >
                {isInstant
                  ? "Plaid Instant Link Hit · Zero Bank Login"
                  : "Plaid Link + Verified Income, Cash Flow & Network Insights"}
              </span>
            </div>
            <span className="text-xs text-white/75">
              Applicant: {session.applicant?.firstName} {session.applicant?.lastName} ({session.applicant?.ssnMasked})
            </span>
          </div>

          <div className="mt-5">
            <div className="text-xs font-bold uppercase tracking-wider text-[#83e8af]">{decision.badge}</div>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">{decision.headline}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/80">{decision.subheadline}</p>
          </div>

          {decision.tier !== "declined" ? (
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-white/70">Buying Power</div>
                <div className="mt-1 text-3xl font-extrabold text-[#14b85c]">
                  {formatCurrency(decision.buyingPower)}
                </div>
                <div className="mt-0.5 text-[11px] text-white/65">Max vehicle price</div>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-white/70">Est. Down Payment</div>
                <div className="mt-1 text-3xl font-extrabold text-white">{formatCurrency(decision.downPayment)}</div>
                <div className="mt-0.5 text-[11px] text-white/65">Illustrative down</div>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-white/70">Est. Monthly</div>
                <div className="mt-1 text-3xl font-extrabold text-white">
                  {formatCurrency(decision.estMonthlyPayment)}
                  <span className="text-sm font-semibold text-white/70">/mo</span>
                </div>
                <div className="mt-0.5 text-[11px] text-white/65">
                  {decision.termMonths} mo · {formatPercent(decision.aprPercent)} illustrative APR
                </div>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-white/70">
                  Primary Decision Score
                </div>
                <div className="mt-1 text-3xl font-extrabold text-white">
                  {decision.primaryScore != null ? decision.primaryScore.toLocaleString() : "—"}
                </div>
                <div className="mt-0.5 text-[11px] text-white/65">
                  LendScore V2 ({decision.primaryVariantUsed})
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-white/15 bg-white/10 p-5">
              <div className="text-sm font-bold text-white">Recommended Next Steps in Cactus Jack&apos;s Journey</div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-white/80">
                <li>Invite a co-buyer (Customer Journey frames 18 &amp; 27–29) to strengthen combined cash flow.</li>
                <li>Consider a lower-priced vehicle or higher down payment to improve payment-to-income ratio.</li>
              </ul>
            </div>
          )}

          {/* Next-step preview actions from Step 09 */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {decision.tier !== "declined" && (
              <>
                <span className="rounded-xl bg-[#14b85c] px-5 py-2.5 text-xs font-extrabold text-[#0a1d12]">
                  Schedule a Store Visit (Next Journey Step · Out of Demo Scope)
                </span>
                {isInstant ? (
                  <span className="rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white">
                    Finalize Approval · ID Check
                  </span>
                ) : (
                  <span className="rounded-xl border border-[#14b85c]/50 bg-[#14b85c]/15 px-4 py-2.5 text-xs font-semibold text-[#83e8af]">
                    ✓ Income Already Verified via Plaid Link
                  </span>
                )}
              </>
            )}
            <button
              type="button"
              onClick={handleRunAnother}
              className="ml-auto rounded-xl border border-white/25 bg-white/5 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/15"
            >
              Run another persona →
            </button>
          </div>
        </section>

        {/* Underwriting / LendScore V2 Decisioning Breakdown */}
        <section className="mt-8">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#08783a]">
                Underwriting Decisioning Inputs
              </span>
              <h2 className="mt-0.5 text-xl font-extrabold text-[#0f2a1a]">
                Plaid LendScore V2 · AUTO &amp; GENERALIST
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              1700+ Prime Approve · 1400–1699 Adjusted Terms · &lt;1400 Not Approved
            </span>
          </div>

          <div className="mt-4">
            <LendScorePanel lendScore={session.report.lendScore} />
          </div>
        </section>

        {/* If Link path, allow expanding full Income, Cash Flow & Network Insights right on My Garage */}
        {!isInstant && (
          <section className="mt-8">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#08783a]/25 bg-white px-5 py-4">
              <div>
                <div className="text-sm font-extrabold text-[#0f2a1a]">
                  Income Insights, Cash Flow Insights &amp; Network Insights
                </div>
                <div className="text-xs text-slate-500">
                  Returned from Plaid Link (scope: CLIENT_USER) — verified monthly income:{" "}
                  <strong className="text-[#0f2a1a]">{formatCurrency(decision.verifiedMonthlyIncome)}</strong>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  href="/insights"
                  className="text-xs font-bold text-[#08783a] hover:underline"
                >
                  Open full Insights page
                </Link>
                <button
                  type="button"
                  onClick={() => setShowInsightsDrawer((v) => !v)}
                  className="rounded-xl bg-[#0f2a1a] px-4 py-2 text-xs font-bold text-[#14b85c]"
                >
                  {showInsightsDrawer ? "Hide insights" : "Inspect insights here"}
                </button>
              </div>
            </div>

            {showInsightsDrawer && (
              <div className="mt-4">
                <InsightsShowcase
                  report={session.report}
                  statedMonthlyIncome={session.applicant?.statedMonthlyIncome}
                  compact
                />
              </div>
            )}
          </section>
        )}

        {/* Matching Showroom Vehicles (when approved) */}
        {matchedVehicles.length > 0 && (
          <section className="mt-8">
            <div className="flex items-end justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#08783a]">
                  Ready to Test Drive
                </span>
                <h2 className="mt-0.5 text-xl font-extrabold text-[#0f2a1a]">
                  Vehicles within your {formatCurrency(decision.buyingPower)} buying power
                </h2>
              </div>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {matchedVehicles.map((car) => (
                <div key={car.id} className="cj-card overflow-hidden rounded-2xl">
                  <div className={`flex h-28 flex-col justify-between bg-gradient-to-br ${car.accent} p-4 text-white`}>
                    <span className="w-fit rounded-full bg-[#14b85c] px-2.5 py-0.5 text-[10px] font-extrabold text-[#0a1d12]">
                      Fits Your Approval
                    </span>
                    <div className="text-base font-extrabold">
                      {car.year} {car.make} {car.model} {car.trim}
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="flex items-baseline justify-between">
                      <span className="text-lg font-extrabold text-[#0f2a1a]">{formatCurrency(car.price)}</span>
                      <span className="text-xs font-semibold text-[#08783a]">
                        Down from {formatCurrency(decision.downPayment)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                      <span>{formatNumber(car.mileage)} mi</span>
                      <span>{car.location}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <p className="mt-8 text-center text-[11px] text-slate-400">
          Illustrative offer terms generated for Plaid Sandbox demonstration purposes only. Not a live credit decision
          or official Cactus Jack&apos;s Auto application.
        </p>
      </main>
    </div>
  );
}
