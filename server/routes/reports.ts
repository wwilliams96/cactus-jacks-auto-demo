import { Router } from "express";
import plaidClient, { extractPlaidError, plaidPost } from "../plaid.js";
import {
  DECISION_STAGE,
  INSTANT_LINK_PRODUCTS,
  isInstantMiss,
  isPendingReportCode,
  linkReportProducts,
  PERMISSIBLE_PURPOSE,
  presentConsumerReport,
  reportRetrievalProducts,
  shouldFallbackInsightsToV1,
} from "../reports.js";
import { getRecord, updateRecord } from "../store.js";
import type { CurrentSessionResponse } from "../../src/lib/types.js";

const router = Router();

router.post("/instant", async (_req, res, next) => {
  try {
    const record = getRecord();
    if (!record.plaidUserId) {
      res.status(400).json({ error: "No Plaid user found." });
      return;
    }

    const body = {
      user_id: record.plaidUserId,
      scope: "PLAID_NETWORK",
      decision_stage: DECISION_STAGE,
      consumer_report_permissible_purpose: PERMISSIBLE_PURPOSE,
      products: INSTANT_LINK_PRODUCTS,
    };

    try {
      const data = await plaidPost<unknown>("/cra/report/get", body);
      await updateRecord({
        flowPath: "instant_hit",
        instantReport: data,
        reportReady: true,
      });
      console.log(`Instant Link HIT for ${record.plaidUserId}`);
      res.json({
        matched: true,
        report: presentConsumerReport(data, "PLAID_NETWORK"),
      });
    } catch (error) {
      const { errorCode, errorMessage } = extractPlaidError(error);
      if (isInstantMiss(errorCode)) {
        await updateRecord({
          flowPath: "link_miss",
          instantReport: null,
          reportReady: false,
        });
        console.log(`Instant Link MISS (${errorCode}) for ${record.plaidUserId}`);
        res.json({
          matched: false,
          errorCode: errorCode ?? "NO_MATCHING_USER",
          errorMessage: errorMessage ?? "No matching Plaid Check consumer profile found.",
        });
        return;
      }
      throw error;
    }
  } catch (error) {
    next(error);
  }
});

async function itemHealthError(userId: string): Promise<string | null> {
  try {
    const items = await plaidClient
      .userItemsGet({ user_id: userId })
      .then((r) => r.data.items ?? []);
    if (items.length === 0) return "No bank account is linked to this Plaid user yet.";
    const broken = items.find((item) => item.error);
    if (broken?.error) return `${broken.error.error_code}: ${broken.error.error_message}`;
    return null;
  } catch {
    return null;
  }
}

router.post("/link-status", async (_req, res, next) => {
  try {
    const record = getRecord();
    if (!record.plaidUserId) {
      res.status(400).json({ error: "No Plaid user found." });
      return;
    }

    if (record.linkReport) {
      res.json({
        status: "ready",
        report: presentConsumerReport(record.linkReport, "CLIENT_USER"),
      });
      return;
    }

    let reportId = record.linkReportId;
    let insightsVersion: "V2" | "V1" = record.insightsVersion || "V2";

    // Without a live webhook delivering the Link-generated report_id, request the report directly.
    if (!reportId) {
      const webhookUrl = process.env.WEBHOOK_URL?.trim();
      const createBody = (version: "V2" | "V1") => ({
        user_id: record.plaidUserId,
        scope: "CLIENT_USER",
        decision_stage: DECISION_STAGE,
        consumer_report_permissible_purpose: PERMISSIBLE_PURPOSE,
        days_requested: 365,
        products: linkReportProducts(version),
        ...(webhookUrl ? { webhook: webhookUrl } : {}),
      });

      try {
        const created = await plaidPost<{ report_id: string }>("/cra/report/create", createBody(insightsVersion));
        reportId = created.report_id;
        await updateRecord({ linkReportId: reportId, flowPath: "link_miss" });
        res.json({ status: "pending", detail: "REPORT_REQUESTED", reportId });
        return;
      } catch (error) {
        const { errorCode, errorMessage } = extractPlaidError(error);
        if (insightsVersion === "V2" && shouldFallbackInsightsToV1(errorCode, errorMessage)) {
          insightsVersion = "V1";
          const created = await plaidPost<{ report_id: string }>("/cra/report/create", createBody("V1"));
          reportId = created.report_id;
          await updateRecord({ linkReportId: reportId, insightsVersion: "V1", flowPath: "link_miss" });
          res.json({ status: "pending", detail: "REPORT_REQUESTED_V1", reportId });
          return;
        }
        if (isPendingReportCode(errorCode)) {
          res.json({ status: "pending", detail: errorCode ?? "WAITING_FOR_ITEM" });
          return;
        }
        const broken = await itemHealthError(record.plaidUserId);
        res.json({ status: "failed", error: broken ?? errorMessage ?? "Unable to create Consumer Report." });
        return;
      }
    }

    try {
      const data = await plaidPost<unknown>("/cra/report/get", {
        user_id: record.plaidUserId,
        report_id: reportId,
        scope: "CLIENT_USER",
        decision_stage: DECISION_STAGE,
        consumer_report_permissible_purpose: PERMISSIBLE_PURPOSE,
        products: reportRetrievalProducts(insightsVersion),
      });

      await updateRecord({
        flowPath: "link_miss",
        linkReport: data,
        reportReady: true,
      });

      res.json({
        status: "ready",
        report: presentConsumerReport(data, "CLIENT_USER"),
      });
    } catch (error) {
      const { errorCode, errorMessage } = extractPlaidError(error);
      if (isPendingReportCode(errorCode)) {
        const broken = await itemHealthError(record.plaidUserId);
        if (broken && !broken.startsWith("No bank account")) {
          res.json({ status: "failed", error: broken });
          return;
        }
        res.json({ status: "pending", detail: errorCode ?? "REPORT_GENERATING", reportId });
        return;
      }
      res.json({ status: "failed", error: errorMessage ?? "Unable to retrieve Consumer Report." });
    }
  } catch (error) {
    next(error);
  }
});

router.get("/current", (_req, res) => {
  const record = getRecord();
  const report =
    record.flowPath === "instant_hit" && record.instantReport
      ? presentConsumerReport(record.instantReport, "PLAID_NETWORK")
      : record.linkReport
        ? presentConsumerReport(record.linkReport, "CLIENT_USER")
        : null;

  let applicant: CurrentSessionResponse["applicant"] = null;
  if (record.applicant) {
    const { ssnLast4, ...rest } = record.applicant;
    applicant = {
      ...rest,
      ssnMasked: ssnLast4 ? `•••-••-${ssnLast4}` : "•••-••-••••",
    };
  }

  const response: CurrentSessionResponse = {
    hasUser: !!record.plaidUserId,
    plaidUserId: record.plaidUserId,
    flowPath: record.flowPath,
    reportReady: record.reportReady && !!report,
    applicant,
    report,
    idv: record.idv,
  };
  res.json(response);
});

export default router;
