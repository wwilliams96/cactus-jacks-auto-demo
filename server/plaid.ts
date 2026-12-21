import "dotenv/config";
import { Configuration, PlaidApi, PlaidEnvironments } from "plaid";
import { friendlyEndpoint, recordEvent } from "./inspector.js";

const PLAID_ENV = (process.env.PLAID_ENV || "sandbox").toLowerCase() as keyof typeof PlaidEnvironments;
const plaidBase = PlaidEnvironments[PLAID_ENV] ?? PlaidEnvironments.sandbox;

const plaidConfig = new Configuration({
  basePath: plaidBase,
  baseOptions: {
    headers: {
      "PLAID-CLIENT-ID": process.env.PLAID_CLIENT_ID,
      "PLAID-SECRET": process.env.PLAID_SECRET,
      "Plaid-Version": "2020-09-14",
    },
  },
});

const plaidClient = new PlaidApi(plaidConfig);
const axiosClient = (plaidClient as unknown as { axios: import("axios").AxiosInstance }).axios;

type TimedConfig = {
  metadata?: { startedAt?: number };
  method?: string;
  url?: string;
  data?: unknown;
};

axiosClient.interceptors.request.use((config) => {
  (config as TimedConfig).metadata = { startedAt: Date.now() };
  return config;
});

axiosClient.interceptors.response.use(
  (response) => {
    const config = response.config as TimedConfig;
    const startedAt = config.metadata?.startedAt;
    let parsedBody: unknown = config.data;
    if (typeof config.data === "string") {
      try {
        parsedBody = JSON.parse(config.data);
      } catch {
        parsedBody = config.data;
      }
    }
    const data = response.data as { request_id?: string };
    recordEvent({
      durationMs: startedAt ? Date.now() - startedAt : null,
      method: (config.method || "GET").toUpperCase(),
      endpoint: friendlyEndpoint(config.url),
      status: response.status,
      request: parsedBody ?? null,
      response: response.data,
      requestId: data?.request_id,
      source: "plaid",
    });
    console.log(`Plaid API <- ${response.status} ${config.url}`);
    return response;
  },
  (error) => {
    const config = (error.config ?? {}) as TimedConfig;
    const startedAt = config.metadata?.startedAt;
    const data = error.response?.data as
      | { error_type?: string; error_code?: string; error_message?: string; request_id?: string }
      | undefined;
    let parsedBody: unknown = config.data;
    if (typeof config.data === "string") {
      try {
        parsedBody = JSON.parse(config.data);
      } catch {
        parsedBody = config.data;
      }
    }
    recordEvent({
      durationMs: startedAt ? Date.now() - startedAt : null,
      method: (config.method || "GET").toUpperCase(),
      endpoint: friendlyEndpoint(config.url),
      status: error.response?.status ?? null,
      request: parsedBody ?? null,
      response: data ?? { message: error.message },
      requestId: data?.request_id,
      errorType: data?.error_type,
      errorCode: data?.error_code,
      errorMessage: data?.error_message ?? error.message,
      source: "plaid",
    });
    if (data?.error_code) {
      console.error(
        `Plaid API <- ${error.response?.status} ${config.url}: ${data.error_type}/${data.error_code} — ${data.error_message} (request_id: ${data.request_id})`,
      );
    } else {
      console.error(`Plaid API <- ${config.url}: ${error.message}`);
    }
    return Promise.reject(error);
  },
);

export async function plaidPost<T>(path: string, body: unknown): Promise<T> {
  const payload =
    body && typeof body === "object"
      ? {
          client_id: process.env.PLAID_CLIENT_ID,
          secret: process.env.PLAID_SECRET,
          ...(body as Record<string, unknown>),
        }
      : body;
  const response = await axiosClient.post(`${plaidBase}${path}`, payload);
  return response.data as T;
}

export function extractPlaidError(error: unknown): {
  errorType?: string;
  errorCode?: string;
  errorMessage?: string;
} {
  const data = (
    error as {
      response?: { data?: { error_type?: string; error_code?: string; error_message?: string } };
      message?: string;
    }
  )?.response?.data;
  return {
    errorType: data?.error_type,
    errorCode: data?.error_code,
    errorMessage: data?.error_message ?? (error as { message?: string })?.message,
  };
}

export default plaidClient;
