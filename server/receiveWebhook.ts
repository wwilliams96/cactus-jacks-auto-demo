import type { Request, Response, NextFunction } from "express";
import { updateRecord } from "./store.js";
import { recordEvent } from "./inspector.js";
import { notifyReportReady } from "./routes/events.js";

const APP_PORT = Number(process.env.APP_PORT || 3061);

export async function receiveWebhook(req: Request, res: Response, next: NextFunction) {
  try {
    const body = req.body as {
      webhook_type?: string;
      webhook_code?: string;
      report_id?: string;
    };
    console.log("Webhook received:", body.webhook_type, body.webhook_code, body.report_id ?? "");

    recordEvent({
      durationMs: null,
      method: "POST",
      endpoint: "/webhook",
      status: 200,
      request: body,
      response: { status: "received" },
      source: "webhook",
    });

    const isReady =
      (body.webhook_type === "CRA_REPORT" && body.webhook_code === "CRA_REPORT_READY") ||
      (body.webhook_type === "CHECK_REPORT" && body.webhook_code === "USER_CHECK_REPORT_READY");

    if (isReady) {
      await updateRecord({
        reportReady: true,
        ...(body.report_id ? { linkReportId: body.report_id } : {}),
      });
      notifyReportReady(body.report_id);
      // If received on the standalone webhook port, also notify the main API server.
      fetch(`http://127.0.0.1:${APP_PORT}/internal/report-ready`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId: body.report_id ?? null }),
      }).catch(() => {});
    }

    res.json({ status: "received" });
  } catch (error) {
    next(error);
  }
}

export function normalizeWebhookUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  return trimmed.endsWith("/server/receive_webhook") ? trimmed : `${trimmed}/server/receive_webhook`;
}

export function replitPublicOrigin(): string | null {
  const raw = process.env.REPLIT_DEV_DOMAIN || process.env.REPLIT_DOMAINS?.split(",")[0];
  if (!raw) return null;
  const host = raw.replace(/^https?:\/\//, "").trim();
  return host ? `https://${host}` : null;
}

export function applyReplitWebhookUrl() {
  if (process.env.WEBHOOK_URL) return;
  const origin = replitPublicOrigin();
  if (origin) {
    process.env.WEBHOOK_URL = `${origin}/server/receive_webhook`;
    console.log(`Replit webhook URL set to ${process.env.WEBHOOK_URL}`);
  }
}
