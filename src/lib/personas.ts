import type { ApplicantFormData } from "./types";

export type SandboxPersona = {
  id: string;
  name: string;
  shortLabel: string;
  badge: string;
  pathSummary: string;
  expectedPath: "instant_hit" | "link_miss";
  username: string;
  password: string;
  applicant: ApplicantFormData;
};

export const INSTANT_LINK_MATCH_PHONE = "+14155550011";

/** Sandbox Identity Verification always accepts this SMS code. */
export const IDV_SMS_CODE = "11111";

export function isInstantLinkMatchPhone(phone?: string | null) {
  return (phone ?? "").replace(/\D/g, "") === "14155550011";
}

export const SANDBOX_LINK_HINT =
  "In Plaid Link, pick First Platypus Bank (non-OAuth). Choose Add a new account if saved accounts appear, ignore the user_good helper, and use the username below. Password is pass_good, except Sam Rivera, which is {}.";

export const PERSONAS: SandboxPersona[] = [
  {
    id: "maya",
    name: "Maya Chen",
    shortLabel: "Maya Chen",
    badge: "Instant Link Hit",
    pathSummary: "Plaid Network match (+1 415 555 0011) · No bank login",
    expectedPath: "instant_hit",
    username: "user_credit_profile_excellent",
    password: "pass_good",
    applicant: {
      firstName: "Maya",
      lastName: "Chen",
      phoneNumber: "+14155550011",
      email: "maya.chen@example.com",
      ssnLast4: "6789",
      consentAccepted: true,
      personaId: "maya",
      dateOfBirth: "1988-04-12",
      address: {
        street: "2440 W Camelback Rd",
        city: "Phoenix",
        state: "AZ",
        postalCode: "85015",
      },
      statedMonthlyIncome: 6800,
      vehicleBudget: 24000,
    },
  },
  {
    id: "jordan",
    name: "Jordan Ellis",
    shortLabel: "Jordan Ellis",
    badge: "Miss → Plaid Link",
    pathSummary: "Network miss · Connects bank · Gig / mixed income",
    expectedPath: "link_miss",
    username: "user_credit_profile_good",
    password: "pass_good",
    applicant: {
      firstName: "Jordan",
      lastName: "Ellis",
      phoneNumber: "+14155550012",
      email: "jordan.ellis@example.com",
      ssnLast4: "4821",
      consentAccepted: true,
      personaId: "jordan",
      dateOfBirth: "1992-09-03",
      address: {
        street: "4112 N Central Ave",
        city: "Phoenix",
        state: "AZ",
        postalCode: "85012",
      },
      statedMonthlyIncome: 4600,
      vehicleBudget: 19500,
    },
  },
  {
    id: "sam",
    name: "Sam Rivera",
    shortLabel: "Sam Rivera",
    badge: "Miss → Mixed Income",
    pathSummary: "Network miss · Connects bank · Password is {}",
    expectedPath: "link_miss",
    username: "user_bank_income",
    password: "{}",
    applicant: {
      firstName: "Sam",
      lastName: "Rivera",
      phoneNumber: "+14155550013",
      email: "sam.rivera@example.com",
      ssnLast4: "3094",
      consentAccepted: true,
      personaId: "sam",
      dateOfBirth: "1995-01-22",
      address: {
        street: "1820 W Baseline Rd",
        city: "Mesa",
        state: "AZ",
        postalCode: "85202",
      },
      statedMonthlyIncome: 5200,
      vehicleBudget: 21000,
    },
  },
  {
    id: "alex",
    name: "Alex Nguyen",
    shortLabel: "Alex Nguyen",
    badge: "Miss → Decline",
    pathSummary: "Network miss · Connects bank · Distressed cash flow",
    expectedPath: "link_miss",
    username: "user_credit_profile_poor",
    password: "pass_good",
    applicant: {
      firstName: "Alex",
      lastName: "Nguyen",
      phoneNumber: "+14155550014",
      email: "alex.nguyen@example.com",
      ssnLast4: "9102",
      consentAccepted: true,
      personaId: "alex",
      dateOfBirth: "1990-11-18",
      address: {
        street: "905 E Indian School Rd",
        city: "Phoenix",
        state: "AZ",
        postalCode: "85014",
      },
      statedMonthlyIncome: 3100,
      vehicleBudget: 16000,
    },
  },
];

export function findPersona(personaId?: string, firstName?: string, lastName?: string): SandboxPersona {
  if (personaId) {
    const byId = PERSONAS.find((p) => p.id === personaId);
    if (byId) return byId;
  }
  if (firstName || lastName) {
    const byName = PERSONAS.find(
      (p) =>
        p.applicant.firstName.toLowerCase() === (firstName ?? "").toLowerCase() &&
        p.applicant.lastName.toLowerCase() === (lastName ?? "").toLowerCase(),
    );
    if (byName) return byName;
  }
  return PERSONAS[1];
}
