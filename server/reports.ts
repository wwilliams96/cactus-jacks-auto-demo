import type {
  ConsumerReportView,
  IncomeInsightsView,
  IncomeStreamView,
  InsightsAttributesView,
  LendScoreView,
  ScoreVariantView,
} from "../src/lib/types.js";

const INSTANT_MISS_CODES = new Set([
  "NO_MATCHING_USER",
  "NO_ELIGIBLE_ITEMS_ON_PROFILE",
  "REPORT_NOT_FOUND",
]);

const PENDING_CODES = new Set([
  "PRODUCT_NOT_READY",
  "REPORT_NOT_READY",
  "CONSUMER_REPORT_NOT_FOUND",
  "NO_ELIGIBLE_ITEMS_ON_USER",
]);

export const DECISION_STAGE = "DECISIONING";
export const PERMISSIBLE_PURPOSE = "EXTENSION_OF_CREDIT";

export const INSTANT_LINK_PRODUCTS = [
  {
    product: "cra_lend_score",
    version: "V2",
    options: { variants: ["GENERALIST", "AUTO"] },
  },
  { product: "cra_income_insights", version: "V2" },
  { product: "cra_cashflow_insights", version: "V2" },
  { product: "cra_network_insights", version: "V2" },
];

export const LINK_TOP_LEVEL_PRODUCTS = ["cra_base_report", "cra_income_insights"];

export function linkReportProducts(insightsVersion: "V2" | "V1") {
  return [
    {
      product: "cra_lend_score",
      version: "V2",
      options: { variants: ["GENERALIST", "AUTO"] },
    },
    {
      product: "cra_income_insights",
      version: "V2",
    },
    {
      product: "cra_cashflow_insights",
      version: insightsVersion,
    },
    {
      product: "cra_network_insights",
      version: insightsVersion,
    },
  ];
}

/** Stored-report reads reject generation options. Instant Link (no report_id) still sends them. */
export function reportRetrievalProducts(insightsVersion: "V2" | "V1") {
  return linkReportProducts(insightsVersion).map(({ product, version }) => ({ product, version }));
}

export function isInstantMiss(code?: string) {
  return !!code && INSTANT_MISS_CODES.has(code);
}

export function isPendingReportCode(code?: string) {
  return !!code && (PENDING_CODES.has(code) || /NOT_READY|IN_PROGRESS|PENDING/.test(code));
}

export function shouldFallbackInsightsToV1(errorCode?: string, errorMessage?: string) {
  const msg = (errorMessage ?? "").toLowerCase();
  if (
    msg.includes("cashflow_insights") ||
    msg.includes("network_insights") ||
    msg.includes("version") ||
    msg.includes("v2")
  ) {
    return true;
  }
  return errorCode === "INVALID_FIELD" || errorCode === "INVALID_PRODUCT" || errorCode === "PRODUCTS_NOT_SUPPORTED";
}

type RawScoreRow = {
  variant?: string;
  score?: number | null;
  reason_codes?: string[];
  error_code?: string | null;
};

type RawIncomeMetrics = {
  projected?: {
    monthly?: { gross_income?: number | null; net_income?: number | null };
    annual?: { gross_income?: number | null; net_income?: number | null };
  };
  current?: {
    monthly?: { gross_income?: number | null; net_income?: number | null };
    annual?: { gross_income?: number | null; net_income?: number | null };
  };
};

type RawIncomeStream = {
  income_stream_id?: string;
  description?: string | null;
  start_date?: string;
  end_date?: string;
  insights?: {
    income_provider?: { name?: string };
    income_category?: { primary?: string; secondary?: string };
    pay_frequency?: string;
    status?: string;
  };
  income_metrics?: RawIncomeMetrics;
  transactions?: unknown[];
};

type RawProductRow = {
  product?: string;
  version?: string;
  attributes?: Record<string, unknown> | null;
  scores?: RawScoreRow[];
  errors?: Array<{ error_code?: string; error_message?: string }>;
  metadata?: { generated_time?: string };
};

type RawReportResponse = {
  warnings?: unknown[];
  report?: {
    report_id?: string | null;
    scope?: string;
    products?: RawProductRow[];
  };
};

function sumNumbers(values: Array<number | null | undefined>): number | null {
  const present = values.filter((v): v is number => typeof v === "number" && !Number.isNaN(v));
  if (!present.length) return null;
  return present.reduce((sum, n) => sum + n, 0);
}

function warningCodes(warnings: unknown[] | undefined): string[] {
  return (warnings ?? [])
    .map((w) => {
      if (!w || typeof w !== "object") return null;
      const row = w as Record<string, unknown>;
      const code = row.warning_code ?? row.code ?? row.warning_type;
      return typeof code === "string" ? code : null;
    })
    .filter((code): code is string => !!code);
}

function parseIncomeInsights(row?: RawProductRow): IncomeInsightsView | null {
  if (!row?.attributes) return null;
  const attrs = row.attributes as {
    income_streams?: RawIncomeStream[];
    user_summary?: { income_metrics?: RawIncomeMetrics[] } | null;
  };

  const rawStreams = Array.isArray(attrs.income_streams) ? attrs.income_streams : [];
  const streams: IncomeStreamView[] = rawStreams.map((stream, idx) => ({
    id: stream.income_stream_id ?? `stream-${idx}`,
    name:
      stream.insights?.income_provider?.name ||
      stream.description ||
      stream.insights?.income_category?.secondary ||
      stream.insights?.income_category?.primary ||
      "Verified Income Stream",
    category:
      stream.insights?.income_category?.secondary ||
      stream.insights?.income_category?.primary ||
      "Income",
    payFrequency: stream.insights?.pay_frequency,
    status: stream.insights?.status,
    projectedMonthlyGross: stream.income_metrics?.projected?.monthly?.gross_income ?? null,
    projectedMonthlyNet: stream.income_metrics?.projected?.monthly?.net_income ?? null,
    currentMonthlyGross: stream.income_metrics?.current?.monthly?.gross_income ?? null,
    currentMonthlyNet: stream.income_metrics?.current?.monthly?.net_income ?? null,
    startDate: stream.start_date,
    endDate: stream.end_date,
    transactionCount: Array.isArray(stream.transactions) ? stream.transactions.length : 0,
  }));

  const summaryMetrics = attrs.user_summary?.income_metrics?.[0];

  const projectedMonthlyNet =
    summaryMetrics?.projected?.monthly?.net_income ?? sumNumbers(streams.map((s) => s.projectedMonthlyNet));
  const projectedMonthlyGross =
    summaryMetrics?.projected?.monthly?.gross_income ?? sumNumbers(streams.map((s) => s.projectedMonthlyGross));
  const currentMonthlyNet =
    summaryMetrics?.current?.monthly?.net_income ?? sumNumbers(streams.map((s) => s.currentMonthlyNet));
  const currentMonthlyGross =
    summaryMetrics?.current?.monthly?.gross_income ?? sumNumbers(streams.map((s) => s.currentMonthlyGross));
  const projectedAnnualGross =
    summaryMetrics?.projected?.annual?.gross_income ??
    (projectedMonthlyGross != null ? Math.round(projectedMonthlyGross * 12) : null);

  return {
    projectedMonthlyNet,
    projectedMonthlyGross,
    projectedAnnualGross,
    currentMonthlyNet,
    currentMonthlyGross,
    streamCount: streams.length,
    streams,
    generatedTime: row.metadata?.generated_time,
  };
}

export function presentConsumerReport(
  payload: unknown,
  scope: "PLAID_NETWORK" | "CLIENT_USER",
): ConsumerReportView {
  const data = (payload ?? {}) as RawReportResponse;
  const products = data.report?.products ?? [];
  const find = (name: string) => products.find((p) => p.product === name);

  const lendRow = find("cra_lend_score");
  const incomeRow = find("cra_income_insights");
  const cashflowRow = find("cra_cashflow_insights");
  const networkRow = find("cra_network_insights");

  const scores: ScoreVariantView[] = (lendRow?.scores ?? []).map((s) => ({
    variant: s.variant ?? "GENERALIST",
    score: typeof s.score === "number" ? s.score : null,
    reasonCodes: Array.isArray(s.reason_codes) ? s.reason_codes : [],
    errorCode: s.error_code ?? null,
  }));

  const lendScore: LendScoreView | null = lendRow
    ? {
        auto: scores.find((s) => s.variant === "AUTO") ?? null,
        generalist: scores.find((s) => s.variant === "GENERALIST") ?? null,
        scores,
        generatedTime: lendRow.metadata?.generated_time,
      }
    : null;

  const incomeInsights = parseIncomeInsights(incomeRow);

  const cashflowInsights: InsightsAttributesView | null = cashflowRow
    ? {
        version: cashflowRow.version ?? "V2",
        attributes: (cashflowRow.attributes ?? {}) as Record<string, unknown>,
        generatedTime: cashflowRow.metadata?.generated_time,
      }
    : null;

  const networkInsights: InsightsAttributesView | null = networkRow
    ? {
        version: networkRow.version ?? "V2",
        attributes: (networkRow.attributes ?? {}) as Record<string, unknown>,
        generatedTime: networkRow.metadata?.generated_time,
      }
    : null;

  const productErrors = products.flatMap((row) =>
    (row.errors ?? [])
      .map((err) => err.error_message || err.error_code)
      .filter((msg): msg is string => !!msg)
      .map((msg) => `${row.product ?? "product"}: ${msg}`),
  );

  return {
    scope,
    reportId: data.report?.report_id ?? null,
    warnings: warningCodes(data.warnings),
    productErrors,
    lendScore,
    incomeInsights,
    cashflowInsights,
    networkInsights,
  };
}
