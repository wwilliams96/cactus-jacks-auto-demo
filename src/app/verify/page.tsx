"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePlaidLink } from "react-plaid-link";
import type { PlaidLinkError, PlaidLinkOnExitMetadata, PlaidLinkOnSuccessMetadata } from "react-plaid-link";
import { PhoneShell } from "@/components/brand/Header";
import { IDV_SELFIE_SEEN, completeIdv, createIdvLinkToken, fetchCurrentSession } from "@/lib/api";
import { IDV_SMS_CODE } from "@/lib/personas";
import type { IdvSummary } from "@/lib/types";

const STEP_LABELS: Record<string, string> = {
  accept_tos: "Terms",
  verify_sms: "Phone",
  kyc_check: "Data source",
  documentary_verification: "Document",
  selfie_check: "Selfie",
  watchlist_screening: "Watchlist",
  risk_check: "Fraud risk",
};

function stepLabel(status: string) {
  if (status === "success" || status === "manually_approved") return "Passed";
  if (status === "failed" || status === "manually_rejected") return "Failed";
  if (status === "pending_review") return "Pending review";
  if (status === "skipped") return "Skipped";
  if (status === "not_applicable") return "Not run";
  return status.replace(/_/g, " ");
}

function exitMessage(error: PlaidLinkError | null) {
  if (!error) return null;
  return error.display_message || error.error_message || error.error_code || "Identity verification closed.";
}

function IdvLauncher({
  token,
  onSuccess,
  onExit,
}: {
  token: string;
  onSuccess: (metadata: PlaidLinkOnSuccessMetadata) => void;
  onExit: (error: PlaidLinkError | null, metadata: PlaidLinkOnExitMetadata) => void;
}) {
  const { open, ready, error } = usePlaidLink({
    token,
    onSuccess: (_publicToken, metadata) => onSuccess(metadata),
    onExit,
  });

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => open(), 250);
    return () => window.clearTimeout(timer);
  }, [ready, open]);

  return (
    <button type="button" className="cj-green-btn mt-5" disabled={!ready} onClick={() => open()}>
      {ready ? "Open identity check" : error ? "Identity check failed to load" : "Opening identity check…"}
    </button>
  );
}

export default function VerifyPage() {
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [missingUser, setMissingUser] = useState(false);
  const [result, setResult] = useState<IdvSummary | null>(null);
  const [recording, setRecording] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchCurrentSession()
      .then((session) => {
        if (cancelled) return;
        if (!session.hasUser) {
          setMissingUser(true);
          setError("Finish the application before verifying identity.");
          return;
        }
        return createIdvLinkToken();
      })
      .then((response) => {
        if (cancelled || !response) return;
        setToken(response.linkToken);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not open identity verification.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const finish = async (identityVerificationId: string) => {
    setWorking(true);
    setError(null);
    try {
      const response = await completeIdv(identityVerificationId);
      setResult(response.idv);
      if (response.verified && response.selfieSkipped && sessionStorage.getItem(IDV_SELFIE_SEEN) !== "1") {
        setRecording(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read the verification result.");
    } finally {
      setWorking(false);
    }
  };

  return (
    <PhoneShell>
      <main className="mx-auto max-w-xl px-6 py-12">
        {recording && result ? (
          <>
            <p className="text-sm font-bold text-[#08783a]">Selfie check</p>
            <h1 className="mt-2 text-4xl font-extrabold leading-tight">A recording of the selfie step</h1>
            <p className="mt-2 text-[14px] text-[#5c6b62]">
              Sandbox skips the live selfie. This recording is what that step looks like. The result stays skipped.
            </p>
            <video src="/idv/selfie.mp4" controls autoPlay muted playsInline className="mt-5 w-full rounded-2xl bg-black" />
            <button
              type="button"
              className="cj-green-btn mt-5"
              onClick={() => {
                sessionStorage.setItem(IDV_SELFIE_SEEN, "1");
                setRecording(false);
              }}
            >
              See the verification result
            </button>
          </>
        ) : result ? (
          <>
            <p className="text-sm font-bold text-[#08783a]">Identity</p>
            <h1 className="mt-2 text-4xl font-extrabold leading-tight">
              {result.status === "success" ? "Identity verified" : "Identity needs a closer look"}
            </h1>
            <p className="mt-2 text-[14px] text-[#5c6b62]">
              {result.status === "success"
                ? "Phone, document, and fraud checks are in. Your visit stays on the calendar."
                : `Status: ${result.status.replace(/_/g, " ")}. A specialist will review this before the visit.`}
            </p>
            {result.name && <p className="mt-4 text-[15px] font-bold">{result.name}</p>}
            <ul className="mt-4 divide-y divide-[#d7eee0] rounded-2xl border border-[#d7eee0]">
              {result.steps.map((step) => (
                <li key={step.name} className="flex items-center justify-between px-4 py-3 text-[14px]">
                  <span className="font-semibold">{STEP_LABELS[step.name] ?? step.name}</span>
                  <span className={step.status === "failed" ? "font-bold text-[#9b2c2c]" : "text-[#5c6b62]"}>
                    {stepLabel(step.status)}
                  </span>
                </li>
              ))}
            </ul>
            <Link href="/underwriting" className="cj-green-btn mt-5">
              Open the underwriting file
            </Link>
          </>
        ) : (
          <>
            <p className="text-sm font-bold text-[#08783a]">Before your visit</p>
            <h1 className="mt-2 text-4xl font-extrabold leading-tight">Confirm your identity</h1>
            <p className="mt-2 text-[14px] text-[#5c6b62]">
              Plaid checks your phone, a photo of your ID, and fraud risk. The sandbox SMS code is {IDV_SMS_CODE}. Any photo of an ID works.
            </p>
            {error && <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            {working && <p className="mt-4 text-[14px] text-[#5c6b62]">Reading the verification result…</p>}
            {token && !working && (
              <IdvLauncher
                token={token}
                onSuccess={(metadata) => {
                  const identityVerificationId = metadata.link_session_id;
                  if (!identityVerificationId) {
                    setError("Link did not return a verification id.");
                    return;
                  }
                  void finish(identityVerificationId);
                }}
                onExit={(exitError) => {
                  const message = exitMessage(exitError);
                  if (message) setError(message);
                }}
              />
            )}
            {missingUser && (
              <Link href="/" className="cj-green-btn mt-5">
                Back to Get Pre-Approved
              </Link>
            )}
          </>
        )}
      </main>
    </PhoneShell>
  );
}
