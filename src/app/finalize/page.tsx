"use client";

import Link from "next/link";
import { PhoneShell } from "@/components/brand/Header";

export default function FinalizePage() {
  return (
    <PhoneShell>
      <main className="mx-auto max-w-xl px-6 py-16 text-center">
        <h1 className="text-[30px] font-extrabold leading-tight">Finalize your approval</h1>
        <p className="mt-3 text-[15px] leading-snug text-[#5c6b62]">
          Next you&apos;ll upload an ID and answer a few questions about a co-buyer, the car, and a trade-in. If you
          linked a bank, income is already verified and a pay stub isn&apos;t required.
        </p>
        <Link href="/garage" className="cj-green-btn mt-8">
          Back to My Garage
        </Link>
      </main>
    </PhoneShell>
  );
}
