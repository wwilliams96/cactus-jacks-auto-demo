import { Router } from "express";
import { CountryCode, IDNumberType, Products, type IdentityVerificationGetResponse } from "plaid";
import plaidClient from "../plaid.js";
import { getRecord, updateRecord } from "../store.js";
import type { IdvSummary } from "../../src/lib/types.js";

const router = Router();

const STEP_KEYS = [
  "accept_tos",
  "verify_sms",
  "kyc_check",
  "documentary_verification",
  "selfie_check",
  "watchlist_screening",
  "risk_check",
] as const;

const HIDDEN_STEPS = new Set(["not_applicable", "skipped"]);

function last4(value?: string | null) {
  const digits = (value ?? "").replace(/\D/g, "");
  return digits.length >= 4 ? digits.slice(-4) : null;
}

function selfieWasSkipped(summary: IdvSummary | null) {
  const selfie = summary?.steps.find((step) => step.name === "selfie_check");
  return !selfie || selfie.status === "skipped" || selfie.status === "not_applicable";
}

function summarize(data: IdentityVerificationGetResponse): IdvSummary {
  const user = data.user;
  const given = user.name?.given_name?.trim() ?? "";
  const family = user.name?.family_name?.trim() ?? "";
  const address = user.address;
  const addressLine = [address?.street, address?.city, address?.region, address?.postal_code].filter(Boolean).join(", ");
  const idType = user.id_number?.type;
  const ssnLast4 =
    idType === IDNumberType.UsSsn || idType === IDNumberType.UsSsnLast4 ? last4(user.id_number?.value) : null;

  return {
    id: data.id,
    status: data.status,
    steps: STEP_KEYS.map((name) => ({ name, status: data.steps[name] })).filter(
      (step) => step.name === "selfie_check" || !HIDDEN_STEPS.has(step.status),
    ),
    name: given || family ? `${given} ${family}`.trim() : null,
    dateOfBirth: user.date_of_birth ?? null,
    phoneNumber: user.phone_number ?? null,
    email: user.email_address ?? null,
    address: addressLine || null,
    ssnLast4,
  };
}

router.post("/link_token", async (_req, res, next) => {
  try {
    const templateId = process.env.PLAID_IDV_TEMPLATE_ID?.trim();
    if (!templateId) {
      res.status(400).json({
        error_message:
          "Set PLAID_IDV_TEMPLATE_ID in .env. Use a Sandbox template that verifies by SMS and requires a document.",
      });
      return;
    }

    const record = getRecord();
    const applicant = record.applicant;
    if (!record.clientUserId || !applicant) {
      res.status(400).json({ error_message: "Finish the application before verifying identity." });
      return;
    }

    const ssn = (applicant.ssnLast4 ?? "").replace(/\D/g, "");
    const response = await plaidClient.linkTokenCreate({
      user: {
        client_user_id: record.clientUserId,
        email_address: applicant.email,
        phone_number: applicant.phoneNumber,
        date_of_birth: applicant.dateOfBirth,
        name: { given_name: applicant.firstName, family_name: applicant.lastName },
        address: {
          street: applicant.address.street,
          city: applicant.address.city,
          region: applicant.address.state,
          postal_code: applicant.address.postalCode,
          country: "US",
        },
        ...(ssn.length === 4 ? { id_number: { value: ssn, type: IDNumberType.UsSsnLast4 } } : {}),
      },
      client_name: "Cactus Jack's Auto",
      products: [Products.IdentityVerification],
      country_codes: [CountryCode.Us],
      language: "en",
      identity_verification: { template_id: templateId },
    });

    res.json({ linkToken: response.data.link_token });
  } catch (error) {
    next(error);
  }
});

router.post("/complete", async (req, res, next) => {
  try {
    const record = getRecord();
    if (!record.clientUserId) {
      res.status(400).json({ error_message: "Finish the application before verifying identity." });
      return;
    }

    const identityVerificationId = String(req.body?.identityVerificationId ?? "").trim();
    if (!identityVerificationId) {
      res.status(400).json({ error_message: "Missing identity verification id." });
      return;
    }

    const response = await plaidClient.identityVerificationGet({
      identity_verification_id: identityVerificationId,
    });
    const data = response.data;
    if (data.client_user_id && data.client_user_id !== record.clientUserId) {
      res.status(400).json({ error_message: "This verification belongs to a different application." });
      return;
    }

    const summary = summarize(data);
    await updateRecord({ idv: summary });
    res.json({
      status: data.status,
      verified: data.status === "success",
      selfieSkipped: selfieWasSkipped(summary),
      idv: summary,
    });
  } catch (error) {
    next(error);
  }
});

router.get("/current", (_req, res) => {
  const idv = getRecord().idv;
  res.json({ idv });
});

export default router;
