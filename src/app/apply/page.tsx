"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PhoneShell, PresenterBar } from "@/components/brand/Header";
import { createPlaidUser, runInstantLink, STEP04_STORAGE_KEY } from "@/lib/api";
import { findPersona, PERSONAS, type SandboxPersona } from "@/lib/personas";
import type { ApplicantFormData, Step04Draft } from "@/lib/types";

const EMPTY: ApplicantFormData = {
  ...PERSONAS[0].applicant,
  firstName: "",
  lastName: "",
  phoneNumber: "",
  email: "",
  ssnLast4: "",
};

export default function ApplyDetailsPage() {
  const router = useRouter();
  const [form, setForm] = useState<ApplicantFormData>(EMPTY);
  const [ready, setReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const raw = window.sessionStorage.getItem(STEP04_STORAGE_KEY);
    if (!raw) {
      router.replace("/");
      return;
    }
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
        consentAccepted: true,
        personaId: draft.personaId ?? matched.id,
      });
      setReady(true);
    } catch {
      router.replace("/");
    }
  }, [router]);

  const persona = useMemo(
    () => findPersona(form.personaId, form.firstName, form.lastName),
    [form.personaId, form.firstName, form.lastName],
  );

  const applyPersona = (next: SandboxPersona) => {
    setError(null);
    setForm({ ...next.applicant });
    window.sessionStorage.setItem(
      STEP04_STORAGE_KEY,
      JSON.stringify({
        firstName: next.applicant.firstName,
        lastName: next.applicant.lastName,
        phoneNumber: next.applicant.phoneNumber,
        email: next.applicant.email,
        ssnLast4: next.applicant.ssnLast4,
        consentAccepted: true,
        personaId: next.id,
      }),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const last4 = form.ssnLast4.replace(/\D/g, "");
    if (last4.length !== 4) {
      setError("Enter the last 4 digits of your Social Security number.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      setStatusMessage("Checking the Plaid network…");
      await createPlaidUser({ ...form, ssnLast4: last4 });
      const instant = await runInstantLink();
      if (instant.matched) {
        router.push("/processing");
        return;
      }
      router.push("/connect");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t continue this application.");
      setStatusMessage(null);
    } finally {
      setSubmitting(false);
    }
  };

  const first = form.firstName || "there";

  return (
    <PhoneShell
      presenter={
        <PresenterBar>
          {PERSONAS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => applyPersona(item)}
              className={`rounded-full px-2 py-0.5 font-bold ${
                persona.id === item.id ? "bg-[#0f2a1a] text-white" : "bg-white text-[#0f2a1a]"
              }`}
            >
              {item.shortLabel.split(" ")[0]}
            </button>
          ))}
        </PresenterBar>
      }
    >
      {!ready ? (
        <div className="px-6 py-16 text-center text-sm text-[#5c6b62]">Loading your application…</div>
      ) : (
        <form onSubmit={handleSubmit} className="mx-auto max-w-xl px-6 py-12">
          <p className="text-sm font-bold text-[#08783a]">Application details</p>
          <h1 className="mt-2 text-4xl font-extrabold leading-[1.1] tracking-tight text-[#101910]">
            <span className="text-[#14b85c]">{first}</span>, just one more step to create your personalized terms!
          </h1>
          <p className="mt-2 text-[14px] leading-snug text-[#5c6b62]">
            After this step you’ll see all the cars you can choose from in our huge inventory based on your terms.
          </p>

          <label className="mt-5 block text-[13px] font-bold">
            Address*
            <input
              required
              className="cj-input mt-1 border border-[#e1e6e2]"
              value={form.address.street}
              onChange={(e) => setForm({ ...form, address: { ...form.address, street: e.target.value } })}
            />
          </label>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="text-[13px] font-bold">
              City
              <input
                required
                className="cj-input mt-1 border border-[#e1e6e2]"
                value={form.address.city}
                onChange={(e) => setForm({ ...form, address: { ...form.address, city: e.target.value } })}
              />
            </label>
            <label className="text-[13px] font-bold">
              State*
              <input
                required
                maxLength={2}
                className="cj-input mt-1 border border-[#e1e6e2] uppercase"
                value={form.address.state}
                onChange={(e) => setForm({ ...form, address: { ...form.address, state: e.target.value.toUpperCase() } })}
              />
            </label>
          </div>
          <label className="mt-3 block text-[13px] font-bold">
            Zip
            <input
              required
              className="cj-input mt-1 border border-[#e1e6e2]"
              value={form.address.postalCode}
              onChange={(e) => setForm({ ...form, address: { ...form.address, postalCode: e.target.value } })}
            />
          </label>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="text-[13px] font-bold">
              Net income (after taxes)*
              <input
                required
                type="number"
                min={500}
                className="cj-input mt-1 border border-[#e1e6e2]"
                value={form.statedMonthlyIncome}
                onChange={(e) => setForm({ ...form, statedMonthlyIncome: Number(e.target.value) })}
              />
            </label>
            <label className="text-[13px] font-bold">
              Pay frequency
              <select className="cj-input mt-1 border border-[#e1e6e2]" defaultValue="Monthly" aria-label="Pay frequency">
                <option>Weekly</option>
                <option>Bi-weekly</option>
                <option>Monthly</option>
              </select>
            </label>
          </div>

          <label className="mt-3 block text-[13px] font-bold">
            Date of birth*
            <input
              required
              type="date"
              className="cj-input mt-1 border border-[#e1e6e2]"
              value={form.dateOfBirth}
              onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
            />
          </label>

          <label className="mt-3 block text-[13px] font-bold">
            Social Security Number*
            <input
              required
              inputMode="numeric"
              maxLength={4}
              placeholder="Last 4"
              className="cj-input mt-1 border border-[#e1e6e2] tracking-[0.25em]"
              value={form.ssnLast4}
              onChange={(e) => setForm({ ...form, ssnLast4: e.target.value.replace(/\D/g, "").slice(0, 4) })}
            />
            <span className="mt-1 block text-[12px] font-medium text-[#5c6b62]">
              Last 4 only. This helps us verify your identity, but don’t worry, it won’t affect your credit.
            </span>
          </label>

          <label className="mt-4 flex items-start gap-2 text-[12px] leading-snug text-[#3c4a40]">
            <input type="checkbox" defaultChecked className="mt-0.5 accent-[#14b85c]" />
            <span>I don’t have a Social Security Number</span>
          </label>
          <p className="mt-3 text-[11px] leading-snug text-[#5c6b62]">
            By submitting this form I agree and certify: the information is correct and that I am the age of majority.
            This is a soft pre-approval and won’t change my credit score.
          </p>

          {statusMessage && (
            <p className="mt-4 rounded-2xl bg-[#edfcf2] px-3 py-3 text-center text-[13px] font-bold text-[#0f2a1a]">
              {statusMessage}
            </p>
          )}
          {error && (
            <p className="mt-4 rounded-2xl bg-[#fdecec] px-3 py-3 text-center text-[13px] font-bold text-[#9b1c1c]">{error}</p>
          )}

          <button type="submit" disabled={submitting} className="cj-green-btn mt-5">
            {submitting ? "Checking…" : "See My Terms"}
          </button>
        </form>
      )}
    </PhoneShell>
  );
}
