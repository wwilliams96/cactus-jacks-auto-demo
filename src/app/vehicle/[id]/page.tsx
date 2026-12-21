"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { PhoneShell } from "@/components/brand/Header";
import { SAMPLE_INVENTORY } from "@/lib/inventory";
import { formatCurrency, formatNumber } from "@/lib/format";

export default function VehiclePage() {
  const params = useParams<{ id: string }>();
  const car = SAMPLE_INVENTORY.find((item) => item.id === params.id) ?? SAMPLE_INVENTORY[0];

  return (
    <PhoneShell>
      <main className="mx-auto max-w-3xl px-6 py-10">
        <div className="flex items-center justify-between px-4 py-2 text-[13px] font-bold text-[#5c6b62]">
          <Link href="/">‹ Back to results</Link>
          <span>1 of {SAMPLE_INVENTORY.length}</span>
        </div>
        <div className={`flex h-52 items-end bg-gradient-to-br ${car.accent} p-5 text-white`}>
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-white/70">{car.bodyType}</div>
            <div className="text-2xl font-extrabold">
              {car.year} {car.make} {car.model}
            </div>
          </div>
        </div>
        <div className="px-5 pt-4">
          <h1 className="text-[26px] font-extrabold leading-tight">
            {car.year} {car.make} {car.model} {car.trim}
          </h1>
          <p className="mt-1 text-[13px] text-[#5c6b62]">
            {formatNumber(car.mileage)} mi · {car.location}
          </p>
          <p className="mt-3 text-[32px] font-extrabold">{formatCurrency(car.price)}</p>
          <p className="mt-1 text-[12px] leading-snug text-[#5c6b62]">
            Price includes documentary fee. Plus applicable taxes, title and registration.
          </p>
          <Link href="/" className="cj-green-btn mt-6">
            Get Pre-Approved
          </Link>
        </div>
      </main>
    </PhoneShell>
  );
}
