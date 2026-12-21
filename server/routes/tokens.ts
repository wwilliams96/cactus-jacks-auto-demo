import { Router } from "express";
import { extractPlaidError, plaidPost } from "../plaid.js";
import {
  DECISION_STAGE,
  LINK_TOP_LEVEL_PRODUCTS,
  linkReportProducts,
  PERMISSIBLE_PURPOSE,
  shouldFallbackInsightsToV1,
} from "../reports.js";
import { getRecord, updateRecord } from "../store.js";

const router = Router();

router.post("/link", async (_req, res, next) => {
  try {
    const record = getRecord();
    if (!record.plaidUserId || !record.clientUserId) {
      res.status(400).json({ error: "No Plaid user found. Submit application details first." });
      return;
    }

    const webhookUrl = process.env.WEBHOOK_URL?.trim();

    const buildBody = (insightsVersion: "V2" | "V1") => ({
      user_id: record.plaidUserId,
      user: { client_user_id: record.clientUserId },
      client_name: "Cactus Jack's Auto",
      language: "en",
      country_codes: ["US"],
      enable_multi_item_link: true,
      consumer_report_permissible_purpose: PERMISSIBLE_PURPOSE,
      products: LINK_TOP_LEVEL_PRODUCTS,
      cra_report_parameter: {
        scope: "CLIENT_USER",
        decision_stage: DECISION_STAGE,
        days_requested: 365,
        products: linkReportProducts(insightsVersion),
      },
      ...(webhookUrl ? { webhook: webhookUrl } : {}),
    });

    let insightsVersion: "V2" | "V1" = "V2";
    let tokenResponse: { link_token: string };

    try {
      tokenResponse = await plaidPost<{ link_token: string }>("/link/token/create", buildBody("V2"));
    } catch (error) {
      const { errorCode, errorMessage } = extractPlaidError(error);
      if (shouldFallbackInsightsToV1(errorCode, errorMessage)) {
        console.warn("Sandbox rejected V2 Cash Flow/Network Insights on Link token — retrying those two at V1.");
        insightsVersion = "V1";
        tokenResponse = await plaidPost<{ link_token: string }>("/link/token/create", buildBody("V1"));
      } else {
        throw error;
      }
    }

    await updateRecord({
      insightsVersion,
      linkReportId: null,
      linkReport: null,
      reportReady: false,
    });

    res.json({
      linkToken: tokenResponse.link_token,
      insightsVersion,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
