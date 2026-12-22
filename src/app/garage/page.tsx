"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PhoneShell } from "@/components/brand/Header";
import { fetchCurrentSession } from "@/lib/api";
import { buildAutoOffer } from "@/lib/offer";
import { formatCurrency } from "@/lib/format";
import type { CurrentSessionResponse } from "@/lib/types";

export default function MyGaragePage() {
  const [session, setSession] = useState<CurrentSessionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [down, setDown] = useState(1500);

  useEffect(() => {
    let cancelled = false;
    fetchCurrentSession()
      .then((data) => {
        if (cancelled) return;
        setSession(data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const decision = useMemo(() => {
    if (!session?.report) return null;
    return buildAutoOffer(
      session.report,
      session.applicant?.vehicleBudget ?? 20000,
      session.applicant?.statedMonthlyIncome ?? 4500,
    );
  }, [session]);

  useEffect(() => {
    if (decision && decision.tier !== "declined" && decision.downPayment > 0) {
      setDown(decision.downPayment);
    }
  }, [decision]);

  const first = session?.applicant?.firstName || "there";

  if (loading) {
    return (
      <PhoneShell>
        <p className="px-6 py-16 text-center text-sm text-[#5c6b62]">Opening My Garage…</p>
      </PhoneShell>
    );
  }

  if (!session?.report || !decision) {
    return (
      <PhoneShell>
        <main className="px-6 py-16 text-center">
          <h1 className="text-[28px] font-extrabold">My Garage is empty</h1>
          <p className="mt-2 text-[14px] text-[#5c6b62]">Get approved on the homepage to see your buying power.</p>
          <Link href="/" className="cj-green-btn mt-6">
            Get Approved
          </Link>
        </main>
      </PhoneShell>
    );
  }

  if (decision.tier === "declined") {
    return (
      <PhoneShell>
        <main className="px-6 pb-12 pt-10 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#f6e7a8] text-2xl font-black">
            !
          </div>
          <h1 className="mt-6 text-[30px] font-extrabold leading-tight">We can&apos;t pre-approve you online right now</h1>
          <p className="mt-3 text-[15px] leading-snug text-[#5c6b62]">
            Thanks for applying, {first}. Based on what we have, we can&apos;t give you an online pre-approval today.
            That isn&apos;t the end of the road. Our specialists work with all kinds of credit every day, and they&apos;d
            like to talk through your options.
          </p>
          <a href="tel:+16025608260" className="cj-green-btn mt-8">
            Talk to a Specialist
          </a>
          <p className="mt-4 text-[14px] font-bold underline">Find a Store</p>
          <p className="mt-8 text-[12px] text-[#8b948e]">
            LendScore V2 AUTO {decision.autoScore ?? "—"} · GENERALIST {decision.generalistScore ?? "—"}
          </p>
        </main>
      </PhoneShell>
    );
  }

  const buyingPower = Math.max(8000, decision.buyingPower - decision.downPayment + down);
  const income = session.report.incomeInsights;
  const incomeVerified = Boolean(
    income &&
      (income.streamCount > 0 ||
        income.projectedMonthlyNet != null ||
        income.projectedMonthlyGross != null ||
        income.currentMonthlyNet != null),
  );

  return (
    <PhoneShell>
      <main className="mx-auto max-w-5xl px-6 py-10">
        <section className="relative overflow-hidden bg-[#2fbf6a] px-5 pb-5 pt-6 text-white">
          <div className="pointer-events-none absolute inset-0 opacity-70">
            {["left-6 top-4", "right-10 top-6", "left-16 top-16", "right-6 top-20"].map((pos) => (
              <span key={pos} className={`absolute ${pos} h-1.5 w-1.5 rounded-full bg-[#f5c84b]`} />
            ))}
          </div>
          <p className="text-[15px] font-semibold">Congratulations, {first}!</p>
          <h1 className="mt-1 text-[28px] font-extrabold leading-tight">
            You&apos;re pre-approved! Check out your buying power and see your next steps below.
          </h1>
        </section>

        <section className="px-5 pt-5">
          <p className="text-center text-[15px] font-extrabold">Drag to see how your down payment changes your buying power</p>
          <input
            type="range"
            min={500}
            max={6000}
            step={100}
            value={down}
            onChange={(e) => setDown(Number(e.target.value))}
            className="mt-4 w-full accent-[#14b85c]"
            aria-label="Down payment"
          />
          <div className="mt-1 flex justify-between text-[12px] text-[#8b948e]">
            <span>$500</span>
            <span>$6,000</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-center">
            <div>
              <div className="text-[12px] text-[#5c6b62]">Your Down Payment</div>
              <div className="text-[22px] font-extrabold">{formatCurrency(down)}</div>
            </div>
            <div>
              <div className="text-[12px] text-[#5c6b62]">Buying Power</div>
              <div className="text-[22px] font-extrabold text-[#14b85c]">{formatCurrency(buyingPower)}</div>
            </div>
          </div>
          <p className="mt-2 text-center text-[11px] text-[#8b948e]">
            From LendScore V2 AUTO {decision.autoScore ?? "—"} and GENERALIST {decision.generalistScore ?? "—"}
          </p>
        </section>

        <section className="mx-4 mt-5 rounded-3xl bg-[#0f2a1a] p-4 text-white">
          <p className="text-[12px] font-bold text-[#8dcea8]">Step 1: Schedule Your Visit</p>
          <p className="mt-1 text-[14px] leading-snug text-white/85">Lock in a time to pick up your new ride!</p>
          <Link href="/schedule" className="mt-3 flex w-full items-center justify-center rounded-full bg-[#2fbf6a] py-3 text-[15px] font-extrabold">
            Pick a day and time
          </Link>
        </section>

        <section className="mx-4 mt-3 rounded-3xl border border-[#e6ebe7] p-4">
          <p className="text-[12px] font-bold text-[#5c6b62]">Step 2: Finalize your approval</p>
          <p className="mt-1 text-[14px] text-[#3c4a40]">Two short steps. Do them now and spend less time at the dealership.</p>
          <ol className="mt-3 space-y-3 text-[13px]">
            <li>
              <div className="font-extrabold">1. {incomeVerified ? "Upload your ID" : "Upload your documents"}</div>
              <p className="text-[#5c6b62]">
                {incomeVerified
                  ? "A photo ID for the visit. Income Insights already verified your income, so a pay stub is not required."
                  : "Your ID and latest pay stub. We check them securely before your visit."}
              </p>
            </li>
            <li>
              <div className="font-extrabold">2. Answer a few final questions</div>
              <p className="text-[#5c6b62]">
                {incomeVerified ? "Co-buyer, the car you want, and a trade-in." : "Co-buyer, income, the car you want, trade-in."}
              </p>
            </li>
          </ol>
          {incomeVerified && (
            <p className="mt-3 rounded-2xl bg-[#edfcf2] px-3 py-2 text-[12px] font-bold text-[#04581a]">
              Income verified
              {income?.projectedMonthlyNet != null ? ` · ${formatCurrency(income.projectedMonthlyNet)} / month` : ""}. No
              income documents needed.
            </p>
          )}
          <Link href="/finalize" className="cj-green-btn mt-4">
            Finalize My Approval
          </Link>
        </section>
      </main>
    </PhoneShell>
  );
}
