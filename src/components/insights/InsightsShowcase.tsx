"use client";

import { useState } from "react";
import type { ConsumerReportView, IdvSummary } from "@/lib/types";
import { formatAttributeLabel, formatAttributeValue, formatCurrency } from "@/lib/format";
import { LendScorePanel } from "./LendScoreCard";

const CASHFLOW_PRIORITY = [
  "accounts_count",
  "depository_latest_balance_user_sum_1d",
  "net_income_amt_sum_90d",
  "payment_behavior_nsf_late_fees_count_30d",
  "total_balance",
  "average_monthly_inflow",
  "average_monthly_outflow",
  "net_cashflow_90d",
];

const NETWORK_PRIORITY = [
  "plaid_conn_user_days_since_first_conn_bnpl_primary",
  "plaid_conn_user_days_since_first_conn_auto_loan_primary",
  "plaid_conn_user_days_since_first_conn_banking_primary",
  "plaid_conn_user_days_since_first_conn_all",
  "plaid_conn_user_lifetime_lending_count",
  "plaid_conn_user_active_lending_count_90d",
  "num_lending_apps",
  "num_bnpl_apps",
  "num_cash_advance_apps",
];

const FRAUD_KEY = /nsf|overdraft|late_fee|cash_advance|lending|bnpl|negative|fraud/i;

function fraudSignals(report: ConsumerReportView) {
  const rows: { key: string; value: unknown; source: string }[] = [];
  const sources: Array<[string, Record<string, unknown> | undefined]> = [
    ["Cash flow", report.cashflowInsights?.attributes],
    ["Network", report.networkInsights?.attributes],
  ];
  for (const [source, attributes] of sources) {
    if (!attributes) continue;
    for (const [key, value] of Object.entries(attributes)) {
      if (!FRAUD_KEY.test(key) || value == null || typeof value === "object") continue;
      rows.push({ key, value, source });
      if (rows.length >= 6) return rows;
    }
  }
  return rows;
}

function pickHighlights(attrs: Record<string, unknown>, priority: string[], max = 6) {
  const entries = Object.entries(attrs).filter(([, value]) => value !== null && value !== undefined && typeof value !== "object");
  const picked: [string, unknown][] = [];
  const used = new Set<string>();

  for (const key of priority) {
    if (key in attrs && attrs[key] != null && typeof attrs[key] !== "object") {
      picked.push([key, attrs[key]]);
      used.add(key);
    }
  }
  for (const entry of entries) {
    if (picked.length >= max) break;
    if (!used.has(entry[0])) {
      picked.push(entry);
      used.add(entry[0]);
    }
  }
  return { highlights: picked, all: entries };
}

function AttributePanel({
  title,
  subtitle,
  version,
  attributes,
  priority,
}: {
  title: string;
  subtitle: string;
  version: string;
  attributes: Record<string, unknown>;
  priority: string[];
}) {
  const [expanded, setExpanded] = useState(false);
  const { highlights, all } = pickHighlights(attributes, priority, 6);

  return (
    <div className="cj-card rounded-2xl p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-extrabold text-[#0f2a1a]">{title}</h3>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        <span className="rounded-full bg-[#edfcf2] px-2.5 py-1 font-mono text-[11px] font-bold text-[#08783a]">
          {version} · {all.length} attribute{all.length === 1 ? "" : "s"}
        </span>
      </div>

      {highlights.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">
          No scalar attributes were returned for this sandbox user. Check the Plaid API Inspector for the raw payload.
        </p>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {highlights.map(([key, value]) => (
            <div key={key} className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <div className="text-[11px] font-medium text-slate-500">{formatAttributeLabel(key)}</div>
              <div className="mt-1 text-lg font-extrabold text-[#0f2a1a]">{formatAttributeValue(key, value)}</div>
              <div className="mt-0.5 truncate font-mono text-[10px] text-slate-400" title={key}>
                {key}
              </div>
            </div>
          ))}
        </div>
      )}

      {all.length > highlights.length && (
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="text-xs font-bold text-[#08783a] hover:underline"
          >
            {expanded ? "Hide full attribute catalog" : `Show all ${all.length} returned attributes`}
          </button>
          {expanded && (
            <div className="mt-3 max-h-64 overflow-y-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-100 text-[10px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Attribute</th>
                    <th className="px-3 py-2 text-right">Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {all.map(([key, value]) => (
                    <tr key={key}>
                      <td className="px-3 py-2">
                        <div className="font-medium text-slate-800">{formatAttributeLabel(key)}</div>
                        <div className="font-mono text-[10px] text-slate-400">{key}</div>
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-semibold text-[#0f2a1a]">
                        {formatAttributeValue(key, value)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function InsightsShowcase({
  report,
  statedMonthlyIncome,
  idv = null,
  compact = false,
}: {
  report: ConsumerReportView;
  statedMonthlyIncome?: number;
  idv?: IdvSummary | null;
  compact?: boolean;
}) {
  const income = report.incomeInsights;
  const verifiedMonthly =
    income?.projectedMonthlyNet ??
    income?.projectedMonthlyGross ??
    income?.currentMonthlyNet ??
    income?.currentMonthlyGross ??
    null;

  return (
    <div className="space-y-6">
      {!compact && (
        <div>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#0f2a1a]">
            LendScore V2 · Ready for Application Processing
          </h2>
          <LendScorePanel lendScore={report.lendScore} />
        </div>
      )}

      {/* 1. Income Insights (replaces paystub upload) */}
      <div className="cj-card rounded-2xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-extrabold text-[#0f2a1a]">Income Insights</h3>
              <span className="rounded-full bg-[#0f2a1a] px-2.5 py-0.5 text-[10px] font-bold text-[#14b85c]">
                Replaces Paystub Upload
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Verified directly from bank cash-flow history — satisfies Cactus Jack&apos;s income verification step
              without manual document uploads.
            </p>
          </div>
          <span className="rounded-full bg-[#edfcf2] px-2.5 py-1 font-mono text-[11px] font-bold text-[#08783a]">
            V2 · {income?.streamCount ?? 0} stream{(income?.streamCount ?? 0) === 1 ? "" : "s"}
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#08783a]/30 bg-[#edfcf2]/60 p-4">
            <div className="text-[11px] font-semibold text-[#08783a]">Verified Monthly Income</div>
            <div className="mt-1 text-2xl font-extrabold text-[#0f2a1a]">{formatCurrency(verifiedMonthly)}</div>
            <div className="mt-0.5 text-[11px] text-slate-500">Projected net/gross</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="text-[11px] font-semibold text-slate-500">Stated Monthly Income</div>
            <div className="mt-1 text-2xl font-extrabold text-slate-800">{formatCurrency(statedMonthlyIncome)}</div>
            <div className="mt-0.5 text-[11px] text-slate-500">From Step 07 form</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="text-[11px] font-semibold text-slate-500">Projected Monthly Gross</div>
            <div className="mt-1 text-2xl font-extrabold text-slate-800">
              {formatCurrency(income?.projectedMonthlyGross ?? income?.currentMonthlyGross)}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">Modeled gross</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="text-[11px] font-semibold text-slate-500">Projected Annual Gross</div>
            <div className="mt-1 text-2xl font-extrabold text-slate-800">
              {formatCurrency(income?.projectedAnnualGross)}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">Annualized estimate</div>
          </div>
        </div>

        {income && income.streams.length > 0 ? (
          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Income Source</th>
                  <th className="px-4 py-2.5">Category</th>
                  <th className="px-4 py-2.5">Frequency</th>
                  <th className="px-4 py-2.5 text-right">Monthly Net</th>
                  <th className="px-4 py-2.5 text-right">Monthly Gross</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {income.streams.map((stream) => (
                  <tr key={stream.id}>
                    <td className="px-4 py-2.5 font-semibold text-[#0f2a1a]">{stream.name}</td>
                    <td className="px-4 py-2.5 text-slate-600">{stream.category}</td>
                    <td className="px-4 py-2.5 text-slate-600">{stream.payFrequency ?? "—"}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-[#0f2a1a]">
                      {formatCurrency(stream.projectedMonthlyNet ?? stream.currentMonthlyNet)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-600">
                      {formatCurrency(stream.projectedMonthlyGross ?? stream.currentMonthlyGross)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 text-xs text-slate-500">
            No recurring income streams detected for this borrower profile.
          </p>
        )}
      </div>

      {/* 2. Cash Flow Insights */}
      {report.cashflowInsights && (
        <AttributePanel
          title="Cash Flow Insights"
          subtitle="Aggregated depository balances, inflows/outflows, NSF/late fees, and spending volatility"
          version={report.cashflowInsights.version}
          attributes={report.cashflowInsights.attributes}
          priority={CASHFLOW_PRIORITY}
        />
      )}

      {/* 3. Network Insights */}
      {report.networkInsights && (
        <AttributePanel
          title="Network Insights"
          subtitle="Differentiated risk signals from Plaid Network connection history (lending, BNPL, cash advances, EWA)"
          version={report.networkInsights.version}
          attributes={report.networkInsights.attributes}
          priority={NETWORK_PRIORITY}
        />
      )}

      <FraudPanel report={report} idv={idv} />
    </div>
  );
}

function identityStepLabel(status: string) {
  if (status === "success" || status === "manually_approved") return "Passed";
  if (status === "failed" || status === "manually_rejected") return "Failed";
  if (status === "skipped" || status === "not_applicable") return "Skipped";
  return status.replace(/_/g, " ");
}

const IDV_LABELS: Record<string, string> = {
  verify_sms: "Phone",
  kyc_check: "Data source",
  documentary_verification: "Document",
  selfie_check: "Selfie",
  watchlist_screening: "Watchlist",
  risk_check: "Fraud risk",
};

function FraudPanel({ report, idv }: { report: ConsumerReportView; idv: IdvSummary | null }) {
  const signals = fraudSignals(report);
  const verified = idv?.status === "success";
  return (
    <div className="cj-card rounded-2xl p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold text-[#0f2a1a]">Fraud</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Cash-flow and network risk signals from this file, plus the identity check after the visit is booked.
          </p>
        </div>
        <span className="rounded-full bg-[#edfcf2] px-2.5 py-1 text-[11px] font-bold text-[#08783a]">
          {verified ? "Identity verified" : idv ? idv.status.replace(/_/g, " ") : "Identity check after booking"}
        </span>
      </div>
      {report.warnings.length > 0 && (
        <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-950">
          {report.warnings.join(", ").replace(/_/g, " ")}
        </p>
      )}
      {signals.length > 0 ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {signals.map((signal) => (
            <div key={signal.key} className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <div className="text-[11px] font-medium text-slate-500">{formatAttributeLabel(signal.key)}</div>
              <div className="mt-1 text-lg font-extrabold text-[#0f2a1a]">
                {formatAttributeValue(signal.key, signal.value)}
              </div>
              <div className="mt-0.5 text-[10px] uppercase tracking-wide text-slate-400">{signal.source}</div>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-4 text-sm text-slate-500">No fraud signals were flagged on the cash-flow or network attributes.</p>
      )}
      {idv && idv.steps.length > 0 && (
        <ul className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200">
          {idv.steps.map((step) => (
            <li key={step.name} className="flex items-center justify-between px-3 py-2 text-sm">
              <span className="font-semibold text-[#0f2a1a]">{IDV_LABELS[step.name] ?? step.name}</span>
              <span className="text-slate-500">{identityStepLabel(step.status)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
