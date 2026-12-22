export type FlowPath = "instant_hit" | "link_miss";

export type Step04Draft = {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  email: string;
  ssnLast4: string;
  consentAccepted: boolean;
  personaId?: string;
};

export type ApplicantFormData = Step04Draft & {
  dateOfBirth: string;
  address: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
  };
  statedMonthlyIncome: number;
  vehicleBudget: number;
};

export type ScoreVariantView = {
  variant: string;
  score: number | null;
  reasonCodes: string[];
  errorCode: string | null;
};

export type LendScoreView = {
  auto: ScoreVariantView | null;
  generalist: ScoreVariantView | null;
  scores: ScoreVariantView[];
  generatedTime?: string;
};

export type IncomeStreamView = {
  id: string;
  name: string;
  category: string;
  payFrequency?: string;
  status?: string;
  projectedMonthlyGross: number | null;
  projectedMonthlyNet: number | null;
  currentMonthlyGross: number | null;
  currentMonthlyNet: number | null;
  startDate?: string;
  endDate?: string;
  transactionCount: number;
};

export type IncomeInsightsView = {
  projectedMonthlyNet: number | null;
  projectedMonthlyGross: number | null;
  projectedAnnualGross: number | null;
  currentMonthlyNet: number | null;
  currentMonthlyGross: number | null;
  streamCount: number;
  streams: IncomeStreamView[];
  generatedTime?: string;
};

export type InsightsAttributesView = {
  version: string;
  attributes: Record<string, unknown>;
  generatedTime?: string;
};

export type ConsumerReportView = {
  scope: "PLAID_NETWORK" | "CLIENT_USER";
  reportId: string | null;
  warnings: string[];
  productErrors: string[];
  lendScore: LendScoreView | null;
  incomeInsights: IncomeInsightsView | null;
  cashflowInsights: InsightsAttributesView | null;
  networkInsights: InsightsAttributesView | null;
};

export type InstantCheckResponse =
  | {
      matched: true;
      report: ConsumerReportView;
    }
  | {
      matched: false;
      errorCode: string;
      errorMessage: string;
    };

export type LinkStatusResponse =
  | {
      status: "pending";
      detail: string;
      reportId?: string;
    }
  | {
      status: "ready";
      report: ConsumerReportView;
    }
  | {
      status: "failed";
      error: string;
    };

export type IdvStep = {
  name: string;
  status: string;
};

export type IdvSummary = {
  id: string;
  status: string;
  steps: IdvStep[];
  name: string | null;
  dateOfBirth: string | null;
  phoneNumber: string | null;
  email: string | null;
  address: string | null;
  ssnLast4: string | null;
};

export type CurrentSessionResponse = {
  hasUser: boolean;
  plaidUserId: string | null;
  flowPath: FlowPath | null;
  reportReady: boolean;
  applicant: Omit<ApplicantFormData, "ssnLast4"> & { ssnMasked: string } | null;
  report: ConsumerReportView | null;
  idv: IdvSummary | null;
};

export type InspectorEvent = {
  id: string;
  timestamp: string;
  durationMs: number | null;
  method: string;
  endpoint: string;
  status: number | null;
  request: unknown;
  response: unknown;
  requestId?: string;
  errorType?: string;
  errorCode?: string;
  errorMessage?: string;
  source: "plaid" | "webhook";
  epoch?: number;
};
