"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PhoneShell, PresenterBar } from "@/components/brand/Header";
import { PERSONAS, type SandboxPersona } from "@/lib/personas";
import { SAMPLE_INVENTORY } from "@/lib/inventory";
import { formatCurrency } from "@/lib/format";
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
    consentAccepted: true,
  });
  const [sms, setSms] = useState(true);
  const [promo, setPromo] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activePersona, setActivePersona] = useState<string | null>(null);

  const applyPersona = (persona: SandboxPersona) => {
    setError(null);
    setActivePersona(persona.id);
    setSms(true);
    setPromo(true);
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
    if (!form.firstName.trim() || !form.lastName.trim() || !form.phoneNumber.trim() || !form.email.trim()) {
      setError("Enter your name, phone, and email.");
      return;
    }
    const payload: Step04Draft = {
      ...form,
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      phoneNumber: form.phoneNumber.trim(),
      email: form.email.trim(),
      ssnLast4: form.personaId ? form.ssnLast4 : "",
      consentAccepted: true,
    };
    window.sessionStorage.setItem(STEP04_STORAGE_KEY, JSON.stringify(payload));
    router.push("/apply");
  };

  return (
    <PhoneShell
      presenter={
        <PresenterBar>
          {PERSONAS.map((persona) => (
            <button
              key={persona.id}
              type="button"
              onClick={() => applyPersona(persona)}
              className={`rounded-full px-2 py-0.5 font-bold ${
                activePersona === persona.id ? "bg-[#0f2a1a] text-white" : "bg-white text-[#0f2a1a]"
              }`}
            >
              {persona.shortLabel.split(" ")[0]}
            </button>
          ))}
        </PresenterBar>
      }
    >
      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-8 px-6 py-10 lg:grid-cols-2 lg:py-14">
          <div>
            <h1 className="text-5xl font-extrabold leading-[0.98] tracking-tight text-[#111] xl:text-6xl">
              We don&apos;t judge.
              <br />
              <span className="text-[#2fbf6a]">We deliver.</span>
            </h1>
            <p className="mt-5 max-w-md text-lg leading-snug text-[#2a2a2a]">
              Choose from hundreds of cars with <strong>zero impact</strong> on your credit.
            </p>
            <form id="get-approved" onSubmit={handleSubmit} className="mt-8 rounded-[28px] bg-[#2fbf6a] px-6 py-6 text-white">
            <h2 className="text-[26px] font-extrabold leading-tight">Get Pre-Approved Online, Fast</h2>
            <p className="mt-2 text-[15px] leading-snug text-white/95">
              Unlock your personalized down payment and monthly payment in just a few clicks.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <input
                className="cj-input"
                placeholder="First Name"
                aria-label="First Name"
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              />
              <input
                className="cj-input"
                placeholder="Last Name"
                aria-label="Last Name"
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              />
              <input
                className="cj-input"
                placeholder="Phone Number"
                aria-label="Phone Number"
                inputMode="tel"
                value={form.phoneNumber}
                onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
              />
              <input
                className="cj-input"
                placeholder="Email"
                aria-label="Email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <p className="mt-3 text-[13px] leading-snug text-white/95">
              By clicking Get Approved, you agree to our <span className="font-bold underline">Terms</span> and{" "}
              <span className="font-bold underline">Privacy Policy</span> and to be contacted about your request.
            </p>

            <button type="submit" className="mt-3 w-full rounded-full bg-[#102117] py-3.5 text-[16px] font-extrabold text-white">
              Get Approved
            </button>

            <p className="mt-4 text-[12px] leading-snug text-white/95">
              By submitting, I consent to calls and emails from Cactus Jack&apos;s Auto about my inquiry, including calls
              using automated dialing or prerecorded, artificial, or AI-generated voices. See our Privacy Policy and
              Terms of Use.
            </p>
            <label className="mt-3 flex items-start gap-2 text-[13px] leading-snug text-white">
              <input type="checkbox" checked={sms} onChange={(e) => setSms(e.target.checked)} className="mt-0.5 accent-[#102117]" />
              <span>
                I agree to receive automated texts from Cactus Jack&apos;s Auto about my inquiry, appointments,
                prequalification, and application. See SMS Terms.
              </span>
            </label>
            <label className="mt-2 flex items-start gap-2 text-[13px] leading-snug text-white">
              <input type="checkbox" checked={promo} onChange={(e) => setPromo(e.target.checked)} className="mt-0.5 accent-[#102117]" />
              <span>
                I also agree to receive automated promotional texts from Cactus Jack&apos;s Auto about vehicles, specials,
                and offers.
              </span>
            </label>
            <p className="mt-3 text-[12px] leading-snug text-white/90">
              Both SMS choices are optional. Consent is not required to purchase or finance. Message frequency varies.
              Message and data rates may apply. Reply STOP to opt out or HELP for help. You may revoke consent at any
              time.
            </p>

            {error && <p className="mt-3 rounded-xl bg-white px-3 py-2 text-center text-xs font-bold text-[#9b1c1c]">{error}</p>}

          </form>
          </div>
          <div className="relative hidden min-h-[640px] overflow-hidden rounded-[32px] bg-[#143026] lg:block">
            <img src="/site/hero-bg.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />
            <img
              src="/site/hero-phone.webp"
              alt="You're approved on a phone, in front of Cactus Jack's inventory"
              className="absolute bottom-0 right-0 h-[92%] w-auto max-w-none object-contain"
            />
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-10 px-6 py-16 lg:grid-cols-3">
          <div>
            <img src="/site/feature-car.webp" alt="2024 Nissan Altima" className="h-40 w-full rounded-2xl object-cover" />
            <h2 className="mt-4 text-2xl font-extrabold">Hundreds of cars, one perfect match</h2>
            <p className="mt-2 text-[15px] text-[#5c6b62]">From budget-friendly to fully loaded, our massive inventory means you’ll never settle.</p>
            <p className="mt-3 font-extrabold">2024 Nissan Altima · {formatCurrency(18995)}</p>
            <a href="#inventory" className="mt-3 inline-block text-sm font-bold text-[#08783a] underline">Browse all cars</a>
          </div>
          <div>
            <h2 className="text-2xl font-extrabold">Get Pre-Approved Online, Fast</h2>
            <p className="mt-2 text-[15px] text-[#5c6b62]">Start your pre-approval from your phone. Documents come later.</p>
            <ol className="mt-4 space-y-2 text-[15px] font-semibold">
              <li>Step 1. Tell us about you.</li>
              <li>Step 2. See your pre-approval.</li>
              <li>Step 3. Verify and drive.</li>
            </ol>
          </div>
          <div>
            <img src="/site/keys.webp" alt="Driver with keys" className="h-40 w-full rounded-2xl object-cover" />
            <h2 className="mt-4 text-2xl font-extrabold">In and out, back on the road</h2>
            <p className="mt-2 text-[15px] text-[#5c6b62]">We get you into the right car and back on the road fast.</p>
          </div>
        </section>

        <section id="inventory" className="bg-[#f6f8f7] py-16">
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="text-3xl font-extrabold">Find your perfect fit</h2>
            <p className="mt-2 text-[#5c6b62]">Choose from hundreds of vehicles at any budget.</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["Cars", "424 available"],
                ["SUVs", "658 available"],
                ["Pickups", "58 available"],
                ["Vans", "30 available"],
              ].map(([label, count]) => (
                <a key={label} href={`/vehicle/${SAMPLE_INVENTORY[0].id}`} className="rounded-2xl bg-white p-5 font-extrabold shadow-sm">
                  {label}
                  <span className="mt-1 block text-sm font-semibold text-[#5c6b62]">{count}</span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section id="financing" className="mx-auto grid max-w-6xl items-center gap-8 px-6 py-16 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-extrabold">Financing that works for you, not the other way around</h2>
            <ul className="mt-4 space-y-2 text-[16px] font-semibold">
              <li>Any credit story is welcome</li>
              <li>Options for a wide range of budgets</li>
              <li>Made to fit your life</li>
            </ul>
            <a href="#get-approved" className="mt-6 inline-block rounded-full bg-[#143026] px-5 py-3 text-sm font-bold text-white">
              Get Approved
            </a>
          </div>
          <img src="/site/financing.webp" alt="Talking through financing" className="h-72 w-full rounded-[28px] object-cover" />
        </section>

        <section id="reviews" className="bg-[#f6f8f7] py-16">
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="text-3xl font-extrabold">Don’t just take our word for it</h2>
            <p className="mt-2 text-[#5c6b62]">Consistently rated 4.7/5 by clients on Google Reviews.</p>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {[
                ["Kailee Gustafson", "Had a great experience. Staff was friendly, patient, and helpful. I never felt rushed."],
                ["Alicia Sotelo", "Fast and easy loan process. Love it."],
                ["Juliet Gill", "Helpful and transparent. Clear with communication, pricing, and expectations."],
              ].map(([name, quote]) => (
                <figure key={name} className="rounded-2xl bg-white p-5">
                  <p className="text-[15px] leading-snug">“{quote}”</p>
                  <figcaption className="mt-3 text-sm font-bold">{name}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section id="locations" className="mx-auto grid max-w-6xl items-center gap-8 px-6 py-16 lg:grid-cols-2">
          <img src="/site/family.webp" alt="Family beside a vehicle" className="h-72 w-full rounded-[28px] object-cover" />
          <div>
            <h2 className="text-3xl font-extrabold">There’s a Cactus Jack’s closer than you think</h2>
            <p className="mt-2 text-[#5c6b62]">13 dealerships across Arizona and Texas.</p>
            <p className="mt-4 font-bold">Featured store · Cactus Jack’s Arlington</p>
            <p className="text-sm text-[#5c6b62]">Today: 10 AM – 6 PM · (817) 769-3000</p>
          </div>
        </section>
      </main>
    </PhoneShell>
  );
}
