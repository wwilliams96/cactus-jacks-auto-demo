"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/brand/Header";
import { PERSONAS, type SandboxPersona } from "@/lib/personas";
import { SAMPLE_INVENTORY } from "@/lib/inventory";
import { formatCurrency, formatNumber } from "@/lib/format";
import { STEP04_STORAGE_KEY } from "@/lib/api";
import type { Step04Draft } from "@/lib/types";

export default function HomePage() {
  const router = useRouter();
  const [form, setForm] = useState<Step04Draft>({
    firstName: "",
    lastName: "",
    phoneNumber: "",
    email: "",
    ssnLast4: "",
    consentAccepted: false,
    personaId: undefined,
  });
  const [showSsn, setShowSsn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyPersona = (persona: SandboxPersona) => {
    setError(null);
    setForm({
      firstName: persona.applicant.firstName,
      lastName: persona.applicant.lastName,
      phoneNumber: persona.applicant.phoneNumber,
      email: persona.applicant.email,
      ssnLast4: persona.applicant.ssnLast4,
      consentAccepted: true,
      personaId: persona.id,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const digits = form.ssnLast4.replace(/\D/g, "");
    if (!form.firstName.trim() || !form.lastName.trim() || !form.phoneNumber.trim() || !form.email.trim()) {
      setError("Please fill in your name, phone number, and email.");
      return;
    }
    if (digits.length !== 4) {
      setError("Please enter the last 4 digits of your SSN to check for Instant Link.");
      return;
    }
    if (!form.consentAccepted) {
      setError("Please accept the soft-check & Plaid Check authorization to continue.");
      return;
    }

    const payload: Step04Draft = {
      ...form,
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      phoneNumber: form.phoneNumber.trim(),
      email: form.email.trim(),
      ssnLast4: digits,
    };
    window.sessionStorage.setItem(STEP04_STORAGE_KEY, JSON.stringify(payload));
    router.push("/apply");
  };

  return (
    <div className="min-h-screen bg-[#f5f7f5]">
      <Header />

      {/* Hero + Live Get Approved Form (Step 04) */}
      <section className="cj-hero text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-12 lg:grid-cols-12 lg:py-16">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#14b85c]/40 bg-[#14b85c]/15 px-3 py-1 text-xs font-semibold text-[#83e8af]">
              <span className="h-2 w-2 rounded-full bg-[#14b85c]" />
              Zero impact on your credit · 13 AZ &amp; TX locations
            </div>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">
              We don&apos;t judge.
              <br />
              <span className="text-[#14b85c]">We deliver.</span>
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/80">
              Choose from hundreds of cars with zero impact on your credit. Start your pre-approval online in minutes—now
              powered by Plaid Check Instant Link and cash-flow underwriting.
            </p>

            {/* 3 steps from cactusjacksauto.com */}
            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {[
                { num: "STEP 1", title: "Tell us about you", desc: "Quick info + last 4 SSN" },
                { num: "STEP 2", title: "See your pre-approval", desc: "Instant buying power" },
                { num: "STEP 3", title: "Verify and drive", desc: "Skip the paper chase" },
              ].map((s) => (
                <div key={s.num} className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                  <div className="font-mono text-[10px] font-bold tracking-wider text-[#14b85c]">{s.num}</div>
                  <div className="mt-1 text-sm font-bold text-white">{s.title}</div>
                  <div className="mt-0.5 text-xs text-white/65">{s.desc}</div>
                </div>
              ))}
            </div>

            <div className="mt-7 flex items-center gap-3 text-xs text-white/75">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 font-bold text-[#f5c84b]">
                ★ 4.7 / 5
              </span>
              <span>Consistently rated by drivers across Arizona &amp; Texas</span>
            </div>
          </div>

          {/* Step 04 Live Get Approved Form */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl bg-white p-6 text-[#111c16] shadow-2xl sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#08783a]">
                    Step 04 · Live Get Approved Form
                  </span>
                  <h2 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#0f2a1a]">
                    Get Pre-Approved Online, Fast
                  </h2>
                </div>
              </div>

              {/* Sandbox persona quick-fill chips */}
              <div className="mt-4 rounded-2xl border border-emerald-900/10 bg-[#f4faf6] p-3">
                <div className="text-[11px] font-bold uppercase tracking-wide text-[#0d4d2e]">
                  Sandbox Demo Personas (1-Click Prefill)
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {PERSONAS.map((persona) => {
                    const selected = form.personaId === persona.id;
                    return (
                      <button
                        key={persona.id}
                        type="button"
                        onClick={() => applyPersona(persona)}
                        className={`rounded-xl border px-3 py-2 text-left transition ${
                          selected
                            ? "border-[#08783a] bg-[#0f2a1a] text-white"
                            : "border-slate-200 bg-white text-[#0f2a1a] hover:border-[#14b85c]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold">{persona.shortLabel}</span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              persona.expectedPath === "instant_hit"
                                ? selected
                                  ? "bg-[#14b85c] text-[#0a1d12]"
                                  : "bg-emerald-100 text-emerald-800"
                                : selected
                                  ? "bg-white/15 text-white"
                                  : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {persona.badge}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700" htmlFor="firstName">
                      First Name
                    </label>
                    <input
                      id="firstName"
                      type="text"
                      required
                      value={form.firstName}
                      onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                      placeholder="Maya"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#08783a] focus:ring-2 focus:ring-[#14b85c]/25"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700" htmlFor="lastName">
                      Last Name
                    </label>
                    <input
                      id="lastName"
                      type="text"
                      required
                      value={form.lastName}
                      onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                      placeholder="Chen"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#08783a] focus:ring-2 focus:ring-[#14b85c]/25"
                    />
                  </div>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700" htmlFor="phoneNumber">
                      Phone Number
                    </label>
                    <input
                      id="phoneNumber"
                      type="tel"
                      required
                      value={form.phoneNumber}
                      onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                      placeholder="+1 415 555 0011"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#08783a] focus:ring-2 focus:ring-[#14b85c]/25"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700" htmlFor="email">
                      Email Address
                    </label>
                    <input
                      id="email"
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="maya.chen@example.com"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#08783a] focus:ring-2 focus:ring-[#14b85c]/25"
                    />
                  </div>
                </div>

                {/* New Last 4 SSN field for Plaid Check Instant Link */}
                <div className="rounded-2xl border border-[#08783a]/30 bg-[#edfcf2]/55 p-3.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#0f2a1a]" htmlFor="ssnLast4">
                      Last 4 Digits of SSN
                    </label>
                    <span className="rounded-full bg-[#0f2a1a] px-2 py-0.5 text-[10px] font-bold text-[#14b85c]">
                      Enables Instant Link
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="select-none rounded-lg bg-white px-2.5 py-2 font-mono text-sm text-slate-400 ring-1 ring-slate-200">
                      •••-••-
                    </span>
                    <input
                      id="ssnLast4"
                      type={showSsn ? "text" : "password"}
                      inputMode="numeric"
                      maxLength={4}
                      required
                      value={form.ssnLast4}
                      onChange={(e) =>
                        setForm({ ...form, ssnLast4: e.target.value.replace(/\D/g, "").slice(0, 4) })
                      }
                      placeholder="1234"
                      className="w-28 rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm tracking-widest outline-none transition focus:border-[#08783a] focus:ring-2 focus:ring-[#14b85c]/25"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSsn((v) => !v)}
                      className="text-xs font-semibold text-[#08783a] hover:underline"
                    >
                      {showSsn ? "Hide" : "Show"}
                    </button>
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-600">
                    Used with Plaid Check to match an existing consumer profile securely—zero impact on your credit
                    score.
                  </p>
                </div>

                {/* Short consent line */}
                <label className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-600">
                  <input
                    type="checkbox"
                    checked={form.consentAccepted}
                    onChange={(e) => setForm({ ...form, consentAccepted: e.target.checked })}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#14b85c]"
                  />
                  <span>
                    I authorize Cactus Jack&apos;s Auto to obtain a Plaid Check Consumer Report (including Instant Link
                    network lookup when available) to evaluate my auto pre-approval with zero impact to my credit score.
                  </span>
                </label>

                {error && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#14b85c] px-6 py-3.5 text-base font-extrabold text-[#0a1d12] shadow-md transition hover:bg-[#10a050]"
                >
                  Continue to Application Details →
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Small Inventory Strip (reads as Cactus Jack's without a full catalog clone) */}
      <section className="mx-auto max-w-6xl px-5 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#08783a]">Featured Inventory</span>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#0f2a1a]">
              Hundreds of cars, one perfect match
            </h2>
          </div>
          <span className="text-xs text-slate-500">Illustrative showroom vehicles · Phoenix &amp; Dallas–Fort Worth</span>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SAMPLE_INVENTORY.map((car) => (
            <div key={car.id} className="cj-card overflow-hidden rounded-2xl">
              <div className={`relative flex h-32 flex-col justify-between bg-gradient-to-br ${car.accent} p-4 text-white`}>
                <span className="w-fit rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                  {car.bodyType}
                </span>
                <div>
                  <div className="text-lg font-extrabold leading-tight">
                    {car.year} {car.make} {car.model}
                  </div>
                  <div className="text-xs text-white/75">{car.trim}</div>
                </div>
              </div>
              <div className="p-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-xl font-extrabold text-[#0f2a1a]">{formatCurrency(car.price)}</span>
                  <span className="text-xs font-semibold text-[#08783a]">Est. {formatCurrency(car.estMonthly)}/mo</span>
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                  <span>{formatNumber(car.mileage)} mi</span>
                  <span>{car.location}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-5 text-xs text-slate-500">
          <span>Unofficial Plaid Check Sandbox Demo inspired by Cactus Jack&apos;s Auto (cactusjacksauto.com).</span>
          <span>2440 W Camelback Rd, Phoenix, AZ 85015 · Illustrative terms only</span>
        </div>
      </footer>
    </div>
  );
}
