"use client";

import type { LendScoreView, ScoreVariantView } from "@/lib/types";
import { decodeReasonCode } from "@/lib/reasonCodes";

function scorePercent(score: number | null): number {
  if (score == null) return 0;
  if (score >= 200) {
    return Math.max(0, Math.min(100, ((score - 1000) / 1000) * 100));
  }
  return Math.max(0, Math.min(100, score));
}

function tierBadge(score: number | null) {
  if (score == null) return { label: "Unavailable", cls: "bg-slate-100 text-slate-600" };
  const v2 = score >= 200;
  if ((v2 && score >= 1700) || (!v2 && score >= 70)) {
    return { label: "Approve Band (1700+)", cls: "bg-emerald-100 text-emerald-800" };
  }
  if ((v2 && score >= 1400) || (!v2 && score >= 40)) {
    return { label: "Tighter Terms (1400–1699)", cls: "bg-amber-100 text-amber-800" };
  }
  return { label: "Below Offer Line (<1400)", cls: "bg-rose-100 text-rose-800" };
}

function VariantTile({
  title,
  subtitle,
  variant,
  isPrimary,
}: {
  title: string;
  subtitle: string;
  variant: ScoreVariantView | null;
  isPrimary?: boolean;
}) {
  const score = variant?.score ?? null;
  const pct = scorePercent(score);
  const badge = tierBadge(score);

  return (
    <div
      className={`rounded-2xl border p-5 ${
        isPrimary ? "border-[#08783a] bg-[#edfcf2]/60" : "border-slate-200 bg-white"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0f2a1a]">{title}</span>
            {isPrimary && (
              <span className="rounded-full bg-[#0f2a1a] px-2 py-0.5 text-[10px] font-bold text-[#14b85c]">
                Decision Driver
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}>{badge.label}</span>
      </div>

      <div className="mt-4 flex items-baseline gap-2">
        <span className="text-4xl font-extrabold tracking-tight text-[#0f2a1a]">
          {score != null ? score.toLocaleString() : "—"}
        </span>
        <span className="text-xs font-medium text-slate-500">/ 2,000 (V2 scale: 1000–2000)</span>
      </div>

      {variant?.errorCode && (
        <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">
          Variant note: <span className="font-mono">{variant.errorCode}</span>
        </p>
      )}

      <div className="mt-3">
        <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-[#14b85c] transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-400">
          <span>1000</span>
          <span>1400</span>
          <span>1700</span>
          <span>2000</span>
        </div>
      </div>

      {variant && variant.reasonCodes.length > 0 && (
        <div className="mt-4 border-t border-slate-200/80 pt-3">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Top Reason Codes
          </div>
          <ul className="mt-1.5 space-y-1">
            {variant.reasonCodes.slice(0, 4).map((code) => {
              const decoded = decodeReasonCode(code);
              return (
                <li key={code} className="flex items-start gap-2 text-xs text-slate-700">
                  <span className="mt-0.5 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                    {code}
                  </span>
                  <span className={decoded === code ? "text-slate-500" : ""}>
                    {decoded === code ? "LendScore V2 factor (map via Plaid V2 model docs)" : decoded}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

export function LendScorePanel({ lendScore }: { lendScore: LendScoreView | null }) {
  if (!lendScore) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
        LendScore V2 data is not present on this report.
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <VariantTile
        title="LendScore V2 · AUTO"
        subtitle="Auto-lending credit risk model"
        variant={lendScore.auto}
        isPrimary
      />
      <VariantTile
        title="LendScore V2 · GENERALIST"
        subtitle="Broad consumer cash-flow risk model"
        variant={lendScore.generalist}
      />
    </div>
  );
}
