import type { ConsumerReportView } from "./types";
import { decodeReasonCode } from "./reasonCodes";

export type OfferTier = "approved" | "tighter" | "declined";

export type AutoOfferDecision = {
  tier: OfferTier;
  headline: string;
  subheadline: string;
  badge: string;
  primaryVariantUsed: "AUTO" | "GENERALIST" | "INCOME_FALLBACK";
  primaryScore: number | null;
  autoScore: number | null;
  generalistScore: number | null;
  buyingPower: number;
  downPayment: number;
  termMonths: number;
  aprPercent: number;
  estMonthlyPayment: number;
  verifiedMonthlyIncome: number | null;
  reasonCodes: { code: string; label: string }[];
  autoErrorCode: string | null;
  generalistErrorCode: string | null;
};

function monthlyPayment(principal: number, annualRatePct: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  const r = annualRatePct / 100 / 12;
  if (r === 0) return Math.round(principal / months);
  const factor = Math.pow(1 + r, months);
  return Math.round((principal * r * factor) / (factor - 1));
}

export function buildAutoOffer(
  report: ConsumerReportView | null,
  vehicleBudget = 20000,
  statedMonthlyIncome = 4500,
): AutoOfferDecision {
  const auto = report?.lendScore?.auto ?? null;
  const generalist = report?.lendScore?.generalist ?? null;
  const autoScore = auto?.score ?? null;
  const generalistScore = generalist?.score ?? null;

  const verifiedMonthlyIncome =
    report?.incomeInsights?.projectedMonthlyNet ??
    report?.incomeInsights?.projectedMonthlyGross ??
    report?.incomeInsights?.currentMonthlyNet ??
    report?.incomeInsights?.currentMonthlyGross ??
    null;

  let primaryVariantUsed: AutoOfferDecision["primaryVariantUsed"] = "AUTO";
  let primaryScore: number | null = autoScore;
  let activeReasonCodes = auto?.reasonCodes ?? [];

  if (primaryScore == null && generalistScore != null) {
    primaryVariantUsed = "GENERALIST";
    primaryScore = generalistScore;
    activeReasonCodes = generalist?.reasonCodes ?? [];
  } else if (primaryScore == null) {
    primaryVariantUsed = "INCOME_FALLBACK";
  }

  let tier: OfferTier = "tighter";
  if (primaryScore != null) {
    const isV2 = primaryScore >= 200;
    if (isV2) {
      if (primaryScore >= 1700) tier = "approved";
      else if (primaryScore >= 1400) tier = "tighter";
      else tier = "declined";
    } else {
      if (primaryScore >= 70) tier = "approved";
      else if (primaryScore >= 40) tier = "tighter";
      else tier = "declined";
    }
  } else {
    const incomeBasis = verifiedMonthlyIncome ?? statedMonthlyIncome;
    tier = incomeBasis >= 4200 ? "approved" : incomeBasis >= 2400 ? "tighter" : "declined";
  }

  const incomeForSizing = verifiedMonthlyIncome ?? statedMonthlyIncome;
  const reasons = activeReasonCodes.slice(0, 5).map((code) => ({
    code,
    label: decodeReasonCode(code),
  }));

  if (tier === "approved") {
    const scoreBoost = primaryScore != null && primaryScore >= 1850 ? 1.15 : 1.05;
    const rawPower = Math.min(34000, Math.max(20000, Math.round((vehicleBudget * scoreBoost) / 500) * 500));
    const incomeCap = Math.max(22000, Math.round((incomeForSizing * 5.2) / 500) * 500);
    const buyingPower = Math.min(rawPower, incomeCap);
    const downPayment = primaryScore != null && primaryScore >= 1820 ? 500 : 1000;
    const aprPercent = primaryScore != null && primaryScore >= 1820 ? 9.4 : 11.4;
    const termMonths = 72;
    const financed = Math.max(0, buyingPower - downPayment);
    const estMonthlyPayment = monthlyPayment(financed, aprPercent, termMonths);

    return {
      tier,
      headline: "You’re Pre-Approved!",
      subheadline: "Your buying power and personalized payment options are ready in My Garage.",
      badge: "Pre-Approved · Prime Auto Tier",
      primaryVariantUsed,
      primaryScore,
      autoScore,
      generalistScore,
      buyingPower,
      downPayment,
      termMonths,
      aprPercent,
      estMonthlyPayment,
      verifiedMonthlyIncome,
      reasonCodes: reasons,
      autoErrorCode: auto?.errorCode ?? null,
      generalistErrorCode: generalist?.errorCode ?? null,
    };
  }

  if (tier === "tighter") {
    const rawPower = Math.min(22000, Math.max(14500, Math.round((vehicleBudget * 0.9) / 500) * 500));
    const incomeCap = Math.max(15000, Math.round((incomeForSizing * 4.2) / 500) * 500);
    const buyingPower = Math.min(rawPower, incomeCap);
    const downPayment = 1950;
    const aprPercent = 15.9;
    const termMonths = 60;
    const financed = Math.max(0, buyingPower - downPayment);
    const estMonthlyPayment = monthlyPayment(financed, aprPercent, termMonths);

    return {
      tier,
      headline: "You’re Pre-Approved!",
      subheadline: "We matched you to an adjusted payment tier based on your current cash-flow profile.",
      badge: "Pre-Approved · Adjusted Terms",
      primaryVariantUsed,
      primaryScore,
      autoScore,
      generalistScore,
      buyingPower,
      downPayment,
      termMonths,
      aprPercent,
      estMonthlyPayment,
      verifiedMonthlyIncome,
      reasonCodes: reasons,
      autoErrorCode: auto?.errorCode ?? null,
      generalistErrorCode: generalist?.errorCode ?? null,
    };
  }

  return {
    tier: "declined",
    headline: "We couldn’t approve this application today",
    subheadline:
      "Based on the current cash-flow and LendScore signals, we’re unable to extend a solo offer right now. Adding a co-buyer or adjusting your down payment may open options.",
    badge: "Not Approved · Solo Application",
    primaryVariantUsed,
    primaryScore,
    autoScore,
    generalistScore,
    buyingPower: 0,
    downPayment: 0,
    termMonths: 0,
    aprPercent: 0,
    estMonthlyPayment: 0,
    verifiedMonthlyIncome,
    reasonCodes: reasons,
    autoErrorCode: auto?.errorCode ?? null,
    generalistErrorCode: generalist?.errorCode ?? null,
  };
}
