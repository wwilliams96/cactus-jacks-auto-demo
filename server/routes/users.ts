import { Router } from "express";
import { v4 as uuidv4 } from "uuid";
import plaidClient from "../plaid.js";
import { getRecord, resetStore, updateRecord } from "../store.js";
import { clearEvents } from "../inspector.js";
import type { ApplicantFormData } from "../../src/lib/types.js";

const router = Router();

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return phone.trim();
}

router.post("/create", async (req, res, next) => {
  try {
    const body = req.body as Partial<ApplicantFormData>;
    const firstName = (body.firstName ?? "").trim();
    const lastName = (body.lastName ?? "").trim();
    const email = (body.email ?? "").trim();
    const phoneNumber = normalizePhone(body.phoneNumber ?? "");
    const dateOfBirth = (body.dateOfBirth ?? "").trim();
    const ssnDigits = (body.ssnLast4 ?? "").replace(/\D/g, "").slice(-4);
    const address = body.address;

    if (!firstName || !lastName || !email || !phoneNumber || !dateOfBirth || !address?.street || !address?.city || !address?.state || !address?.postalCode) {
      res.status(400).json({ error: "All identity and address fields are required." });
      return;
    }

    if (ssnDigits.length !== 4) {
      res.status(400).json({ error: "Last 4 digits of SSN are required." });
      return;
    }

    const clientUserId = `cj_${uuidv4()}`;

    const applicant: ApplicantFormData = {
      firstName,
      lastName,
      phoneNumber,
      email,
      ssnLast4: ssnDigits,
      consentAccepted: !!body.consentAccepted,
      personaId: body.personaId,
      dateOfBirth,
      address: {
        street: address.street.trim(),
        city: address.city.trim(),
        state: address.state.trim().toUpperCase(),
        postalCode: address.postalCode.trim(),
      },
      statedMonthlyIncome: Number(body.statedMonthlyIncome) || 4500,
      vehicleBudget: Number(body.vehicleBudget) || 20000,
    };

    const userCreateResponse = await plaidClient.userCreate({
      client_user_id: clientUserId,
      identity: {
        name: { given_name: firstName, family_name: lastName },
        date_of_birth: dateOfBirth,
        emails: [{ data: email, primary: true }],
        phone_numbers: [{ data: phoneNumber, primary: true }],
        addresses: [
          {
            street_1: applicant.address.street,
            city: applicant.address.city,
            region: applicant.address.state,
            country: "US",
            postal_code: applicant.address.postalCode,
            primary: true,
          },
        ],
        id_numbers: [{ value: ssnDigits, type: "us_ssn_last_4" as never }],
      } as never,
    });

    const plaidUserId = userCreateResponse.data.user_id;

    await updateRecord({
      clientUserId,
      plaidUserId,
      flowPath: null,
      reportReady: false,
      insightsVersion: "V2",
      instantReport: null,
      linkReportId: null,
      linkReport: null,
      applicant,
    });

    console.log(`Created Plaid user ${plaidUserId} (${firstName} ${lastName})`);
    res.json({ status: "success", plaidUserId });
  } catch (error) {
    next(error);
  }
});

router.post("/reset", async (_req, res, next) => {
  try {
    await resetStore();
    clearEvents();
    res.json({ status: "success" });
  } catch (error) {
    next(error);
  }
});

router.get("/current", (_req, res) => {
  const record = getRecord();
  res.json({
    hasUser: !!record.plaidUserId,
    plaidUserId: record.plaidUserId,
    flowPath: record.flowPath,
    reportReady: record.reportReady,
  });
});

export default router;
