import type {
  ApplicantFormData,
  CurrentSessionResponse,
  IdvSummary,
  InstantCheckResponse,
  LinkStatusResponse,
} from "./types";

export const INSPECTOR_REFRESH_EVENT = "cj-inspector-refresh";
export const INSPECTOR_CLEAR_EVENT = "cj-inspector-clear";
export const STEP04_STORAGE_KEY = "cj_step04_draft";
export const IDV_TOKEN_KEY = "cj.idvLinkToken";
export const IDV_SELFIE_SEEN = "cj.idvSelfieSeen";

export function notifyInspectorRefresh() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(INSPECTOR_REFRESH_EVENT));
  }
}

export function notifyInspectorClear() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(INSPECTOR_CLEAR_EVENT));
  }
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as T & {
    error?: string;
    error_message?: string;
    error_code?: string;
  };
  notifyInspectorRefresh();
  if (!res.ok) {
    throw new Error(data.error_message || data.error || data.error_code || `Request failed (${res.status})`);
  }
  return data;
}

export async function createPlaidUser(applicant: ApplicantFormData) {
  return apiJson<{ status: string; plaidUserId: string }>("/server/users/create", {
    method: "POST",
    body: JSON.stringify(applicant),
  });
}

export async function runInstantLink() {
  return apiJson<InstantCheckResponse>("/server/reports/instant", {
    method: "POST",
  });
}

export async function createLinkToken() {
  return apiJson<{ linkToken: string; insightsVersion: "V2" | "V1" }>("/server/tokens/link", {
    method: "POST",
  });
}

export async function checkLinkReportStatus() {
  return apiJson<LinkStatusResponse>("/server/reports/link-status", {
    method: "POST",
  });
}

export async function fetchCurrentSession() {
  return apiJson<CurrentSessionResponse>("/server/reports/current", {
    method: "GET",
  });
}

export async function createIdvLinkToken() {
  return apiJson<{ linkToken: string }>("/server/idv/link_token", { method: "POST" });
}

export async function completeIdv(identityVerificationId: string) {
  return apiJson<{ status: string; verified: boolean; selfieSkipped: boolean; idv: IdvSummary }>(
    "/server/idv/complete",
    { method: "POST", body: JSON.stringify({ identityVerificationId }) },
  );
}

export async function resetDemoSession() {
  if (typeof window !== "undefined") {
    window.sessionStorage.removeItem(STEP04_STORAGE_KEY);
    window.sessionStorage.removeItem(IDV_TOKEN_KEY);
    window.sessionStorage.removeItem(IDV_SELFIE_SEEN);
  }
  const res = await apiJson<{ status: string }>("/server/users/reset", {
    method: "POST",
  });
  notifyInspectorClear();
  return res;
}
