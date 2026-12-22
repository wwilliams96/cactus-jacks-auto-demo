import fs from "fs/promises";
import type { ApplicantFormData, FlowPath, IdvSummary } from "../src/lib/types.js";

export type UserRecord = {
  clientUserId: string | null;
  plaidUserId: string | null;
  flowPath: FlowPath | null;
  reportReady: boolean;
  insightsVersion: "V2" | "V1";
  instantReport: unknown | null;
  linkReportId: string | null;
  linkReport: unknown | null;
  applicant: ApplicantFormData | null;
  idv: IdvSummary | null;
};

const USER_DATA_FILE = "user_data.json";

const DEFAULT_RECORD: UserRecord = {
  clientUserId: null,
  plaidUserId: null,
  flowPath: null,
  reportReady: false,
  insightsVersion: "V2",
  instantReport: null,
  linkReportId: null,
  linkReport: null,
  applicant: null,
  idv: null,
};

let userRecord: UserRecord = { ...DEFAULT_RECORD };

const readFromDisk = async (): Promise<UserRecord | null> => {
  try {
    const data = await fs.readFile(USER_DATA_FILE, { encoding: "utf8" });
    return JSON.parse(data) as UserRecord;
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    if (err.code === "ENOENT") return null;
    throw error;
  }
};

export const loadStore = async () => {
  try {
    const record = await readFromDisk();
    userRecord = record ? { ...DEFAULT_RECORD, ...record } : { ...DEFAULT_RECORD };
    if (record) console.log("Loaded session from user_data.json.");
    else console.log("No user_data.json found. Starting fresh.");
  } catch (error) {
    console.error("Error loading user_data.json:", error);
  }
};

export const getRecord = () => userRecord;

export const updateRecord = async (updates: Partial<UserRecord>) => {
  try {
    const onDisk = await readFromDisk();
    if (onDisk) userRecord = { ...DEFAULT_RECORD, ...onDisk };
  } catch (error) {
    console.error("Error reading user_data.json before update:", error);
  }
  userRecord = { ...userRecord, ...updates };
  try {
    await fs.writeFile(USER_DATA_FILE, JSON.stringify(userRecord, null, 2), {
      encoding: "utf8",
      mode: 0o600,
    });
  } catch (error) {
    console.error("Error writing user_data.json:", error);
  }
};

export const resetStore = async () => {
  userRecord = { ...DEFAULT_RECORD };
  try {
    await fs.writeFile(USER_DATA_FILE, JSON.stringify(userRecord, null, 2), {
      encoding: "utf8",
      mode: 0o600,
    });
  } catch (error) {
    console.error("Error resetting user_data.json:", error);
  }
};
