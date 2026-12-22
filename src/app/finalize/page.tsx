"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PhoneShell } from "@/components/brand/Header";
import { fetchCurrentSession } from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import type { CurrentSessionResponse } from "@/lib/types";

export default function FinalizePage() {
  const [session, setSession] = useState<CurrentSessionResponse | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchCurrentSession()
      .then((data) => {
        if (!cancelled) setSession(data);
      })
      .catch(() => {
        if (!cancelled) setSession(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const income = session?.report?.incomeInsights;
  const incomeVerified = Boolean(
    income &&
      (income.streamCount > 0 ||
        income.projectedMonthlyNet != null ||
        income.projectedMonthlyGross != null ||
        income.currentMonthlyNet != null),
  );
  const first = session?.applicant?.firstName;

  return (
    <PhoneShell>
      <main className="mx-auto max-w-xl px-6 py-16 text-center">
        <h1 className="text-[30px] font-extrabold leading-tight">Finalize your approval</h1>
        {incomeVerified ? (
          <>
            <p className="mt-3 text-[15px] leading-snug text-[#5c6b62]">
              {first ? `${first}, your` : "Your"} income is already verified with Income Insights
              {income?.projectedMonthlyNet != null ? ` at ${formatCurrency(income.projectedMonthlyNet)} a month` : ""}.
              Bring a photo ID to the visit. A pay stub is not required.
            </p>
            <p className="mt-3 rounded-2xl bg-[#edfcf2] px-3 py-3 text-[13px] font-bold text-[#04581a]">
              No income documents to upload.
            </p>
          </>
        ) : (
          <p className="mt-3 text-[15px] leading-snug text-[#5c6b62]">
            Next you&apos;ll upload an ID and a recent pay stub, then answer a few questions about a co-buyer, the car,
            and a trade-in.
          </p>
        )}
        <Link href="/garage" className="cj-green-btn mt-8">
          Back to My Garage
        </Link>
      </main>
    </PhoneShell>
  );
}
