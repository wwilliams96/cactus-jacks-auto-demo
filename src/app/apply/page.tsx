"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Header } from "@/components/brand/Header";
import { PreLinkPanel } from "@/components/apply/PreLinkPanel";
import {
  checkLinkReportStatus,
  createPlaidUser,
  runInstantLink,
  STEP04_STORAGE_KEY,
} from "@/lib/api";
import { findPersona, isInstantLinkMatchPhone, PERSONAS, type SandboxPersona } from "@/lib/personas";
import { formatCurrency, formatPhoneDisplay } from "@/lib/format";
import type { ApplicantFormData, Step04Draft } from "@/lib/types";

const DEFAULT_APPLICANT: ApplicantFormData = PERSONAS[0].applicant;

export default function ApplyDetailsPage() {
  const router = useRouter();
  const [form, setForm] = useState<ApplicantFormData>(DEFAULT_APPLICANT);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Instant Link miss state -> reveals PreLinkPanel at bottom of Step 07
  const [instantMiss, setInstantMiss] = useState<{ errorCode: string; errorMessage: string } | null>(null);
  const [buildingLinkReport, setBuildingLinkReport] = useState(false);
  const [pollDetail, setPollDetail] = useState<string | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const raw = window.sessionStorage.getItem(STEP04_STORAGE_KEY);
    if (!raw) return;
    try {
      const draft = JSON.parse(raw) as Step04Draft;
      const matched = findPersona(draft.personaId, draft.firstName, draft.lastName);
      setForm({
        ...matched.applicant,
        firstName: draft.firstName || matched.applicant.firstName,
        lastName: draft.lastName || matched.applicant.lastName,
        phoneNumber: draft.phoneNumber || matched.applicant.phoneNumber,
        email: draft.email || matched.applicant.email,
        ssnLast4: draft.ssnLast4 || matched.applicant.ssnLast4,
        consentAccepted: draft.consentAccepted ?? true,
        personaId: draft.personaId ?? matched.id,
      });
    } catch {
      // ignore invalid session draft
    }
  }, []);

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
    };
  }, []);

  const activePersona = useMemo(
    () => findPersona(form.personaId, form.firstName, form.lastName),
    [form.personaId, form.firstName, form.lastName],
  );

  const applyPersona = (persona: SandboxPersona) => {
    setError(null);
    setInstantMiss(null);
    setBuildingLinkReport(false);
    setForm({ ...persona.applicant });
    window.sessionStorage.setItem(
      STEP04_STORAGE_KEY,
      JSON.stringify({
        firstName: persona.applicant.firstName,
        lastName: persona.applicant.lastName,
        phoneNumber: persona.applicant.phoneNumber,
        email: persona.applicant.email,
        ssnLast4: persona.applicant.ssnLast4,
        consentAccepted: true,
        personaId: persona.id,
      }),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInstantMiss(null);
    setSubmitting(true);

    try {
      setStatusMessage("Creating Plaid Check user with identity & last 4 SSN…");
      await createPlaidUser(form);

      setStatusMessage("Checking Plaid Network via Instant Link (LendScore V2 GENERALIST & AUTO)…");
      const instant = await runInstantLink();

      if (instant.matched) {
        setStatusMessage("Instant Link hit! Feeding LendScore V2 into Application Processing…");
        router.push("/processing");
        return;
      }

      // Network miss -> remain on Step 07 and reveal Pre-Link messaging card at the bottom
      setInstantMiss({
        errorCode: instant.errorCode,
        errorMessage: instant.errorMessage,
      });
      setStatusMessage(null);
      setTimeout(() => {
        document.getElementById("pre-link-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to process application details.");
      setStatusMessage(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLinkComplete = () => {
    setBuildingLinkReport(true);
    setError(null);
    setPollDetail("Requesting Consumer Report (LendScore V2, Income, Cash Flow & Network Insights)…");

    let attempts = 0;
    const maxAttempts = 40;
    let finished = false;

    const source = new EventSource("/server/events/stream");
    source.addEventListener("report-ready", () => {
      if (!finished) {
        void pollOnce();
      }
    });

    const pollOnce = async () => {
      if (finished) return;
      attempts += 1;
      try {
        const res = await checkLinkReportStatus();
        if (res.status === "ready") {
          finished = true;
          source.close();
          router.push("/insights");
          return;
        }
        if (res.status === "failed") {
          finished = true;
          source.close();
          setBuildingLinkReport(false);
          setError(res.error);
          return;
        }
        setPollDetail(`Generating Consumer Report (${res.detail}) · attempt ${attempts}…`);
        if (attempts >= maxAttempts) {
          finished = true;
          source.close();
          setBuildingLinkReport(false);
          setError("Report generation timed out in Sandbox. Please retry.");
          return;
        }
        pollTimerRef.current = setTimeout(pollOnce, 2000);
      } catch (err) {
        finished = true;
        source.close();
        setBuildingLinkReport(false);
        setError(err instanceof Error ? err.message : "Failed while polling Consumer Report.");
      }
    };

    void pollOnce();
  };

  return (
    <div className="min-h-screen bg-[#f5f7f5]">
      <Header />

      <main className="mx-auto max-w-4xl px-5 py-8 sm:py-10">
        {/* Step 04 summary bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-900/15 bg-[#0f2a1a] px-5 py-3.5 text-xs text-white">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <span className="font-bold text-[#14b85c]">Step 04 Complete</span>
            <span className="font-semibold">
              {form.firstName} {form.lastName}
            </span>
            <span className="text-white/75">{formatPhoneDisplay(form.phoneNumber)}</span>
            <span className="text-white/75">{form.email}</span>
            <span className="font-mono text-white/80">SSN •••-••-{form.ssnLast4 || "••••"}</span>
          </div>
          <Link href="/" className="font-semibold text-[#83e8af] hover:underline">
            Edit Step 04
          </Link>
        </div>

        {/* Sandbox Persona switcher */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
          <div className="text-xs font-bold text-[#0f2a1a]">Switch Sandbox Persona:</div>
          <div className="flex flex-wrap gap-2">
            {PERSONAS.map((persona) => {
              const active = activePersona.id === persona.id;
              return (
                <button
                  key={persona.id}
                  type="button"
                  onClick={() => applyPersona(persona)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    active
                      ? "bg-[#0f2a1a] text-[#14b85c]"
                      : "bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-[#0f2a1a]"
                  }`}
                >
                  {persona.shortLabel} · {persona.badge}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 07 Application Details Card */}
        <div className="cj-card mt-6 rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#08783a]">
                Step 07 · Enter Application Details
              </span>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#0f2a1a] sm:text-3xl">
                Tell us a bit more to size your offer
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                We&apos;ll check if you&apos;re already in the Plaid Network for an instant decision—no bank login
                needed when matched.
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                isInstantLinkMatchPhone(form.phoneNumber)
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              {isInstantLinkMatchPhone(form.phoneNumber)
                ? "Sandbox Match Phone (+1 415 555 0011)"
                : "Non-Match Phone (Triggers Link Miss Path)"}
            </span>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-bold text-slate-700" htmlFor="dob">
                  Date of Birth
                </label>
                <input
                  id="dob"
                  type="date"
                  required
                  value={form.dateOfBirth}
                  onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#08783a] focus:ring-2 focus:ring-[#14b85c]/25"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700" htmlFor="statedIncome">
                  Stated Monthly Income
                </label>
                <input
                  id="statedIncome"
                  type="number"
                  min={500}
                  step={100}
                  required
                  value={form.statedMonthlyIncome}
                  onChange={(e) => setForm({ ...form, statedMonthlyIncome: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#08783a] focus:ring-2 focus:ring-[#14b85c]/25"
                />
                <div className="mt-1 text-[11px] text-slate-400">
                  {formatCurrency(form.statedMonthlyIncome)}/mo gross
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700" htmlFor="vehicleBudget">
                  Target Vehicle Budget
                </label>
                <input
                  id="vehicleBudget"
                  type="number"
                  min={8000}
                  max={45000}
                  step={500}
                  required
                  value={form.vehicleBudget}
                  onChange={(e) => setForm({ ...form, vehicleBudget: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#08783a] focus:ring-2 focus:ring-[#14b85c]/25"
                />
                <div className="mt-1 text-[11px] text-slate-400">
                  Looking around {formatCurrency(form.vehicleBudget)}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700" htmlFor="street">
                Street Address
              </label>
              <input
                id="street"
                type="text"
                required
                value={form.address.street}
                onChange={(e) => setForm({ ...form, address: { ...form.address, street: e.target.value } })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#08783a] focus:ring-2 focus:ring-[#14b85c]/25"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-bold text-slate-700" htmlFor="city">
                  City
                </label>
                <input
                  id="city"
                  type="text"
                  required
                  value={form.address.city}
                  onChange={(e) => setForm({ ...form, address: { ...form.address, city: e.target.value } })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#08783a] focus:ring-2 focus:ring-[#14b85c]/25"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700" htmlFor="state">
                  State
                </label>
                <input
                  id="state"
                  type="text"
                  maxLength={2}
                  required
                  value={form.address.state}
                  onChange={(e) =>
                    setForm({ ...form, address: { ...form.address, state: e.target.value.toUpperCase() } })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm uppercase outline-none focus:border-[#08783a] focus:ring-2 focus:ring-[#14b85c]/25"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700" htmlFor="zip">
                  ZIP Code
                </label>
                <input
                  id="zip"
                  type="text"
                  required
                  value={form.address.postalCode}
                  onChange={(e) => setForm({ ...form, address: { ...form.address, postalCode: e.target.value } })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#08783a] focus:ring-2 focus:ring-[#14b85c]/25"
                />
              </div>
            </div>

            {statusMessage && (
              <div className="flex items-center gap-3 rounded-xl border border-[#08783a]/30 bg-[#edfcf2] px-4 py-3 text-xs font-semibold text-[#0f2a1a]">
                <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#08783a] border-t-transparent" />
                <span>{statusMessage}</span>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            {!instantMiss && (
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[#14b85c] px-6 py-4 text-base font-extrabold text-[#0a1d12] shadow-md transition hover:bg-[#10a050] disabled:opacity-60"
              >
                {submitting ? "Checking Instant Link & LendScore V2…" : "See My Pre-Approval →"}
              </button>
            )}
          </form>
        </div>

        {/* Building Consumer Report overlay state after Plaid Link closes */}
        {buildingLinkReport && (
          <section className="cj-card mt-8 rounded-3xl border-2 border-[#14b85c] p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#edfcf2]">
              <span className="h-7 w-7 animate-spin rounded-full border-[3px] border-[#08783a] border-t-transparent" />
            </div>
            <h2 className="mt-4 text-xl font-extrabold text-[#0f2a1a]">
              Bank Connected! Retrieving Your Plaid Check Insights…
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Generating LendScore V2 (AUTO &amp; GENERALIST), Income Insights, Cash Flow Insights, and Network
              Insights.
            </p>
            {pollDetail && <div className="mt-3 font-mono text-xs text-[#08783a]">{pollDetail}</div>}
          </section>
        )}

        {/* Instant Link Miss -> Reveal Pre-Link Messaging Panel right at the bottom of Step 07 */}
        {instantMiss && !buildingLinkReport && (
          <PreLinkPanel
            persona={activePersona}
            missCode={instantMiss.errorCode}
            onLinkComplete={handleLinkComplete}
          />
        )}
      </main>
    </div>
  );
}
