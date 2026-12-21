"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PhoneShell } from "@/components/brand/Header";
import { fetchCurrentSession } from "@/lib/api";

const STEPS = ["Learning About You…", "Creating Your Offer…", "Gathering Cars For You…"];

export default function ProcessingPage() {
  const router = useRouter();
  const [name, setName] = useState("your");
  const [active, setActive] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchCurrentSession()
      .then((session) => {
        if (!cancelled && session.applicant?.firstName) {
          setName(`${session.applicant.firstName}'s`);
        }
      })
      .catch(() => {});

    const timers = [
      setTimeout(() => setActive(1), 700),
      setTimeout(() => setActive(2), 1400),
      setTimeout(() => router.push("/garage"), 2600),
    ];
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [router]);

  return (
    <PhoneShell>
      <main className="mx-auto max-w-xl px-6 py-16 text-center">
        <p className="text-sm font-bold text-[#08783a]">Preparing your offer</p>
        <h1 className="mt-6 text-[34px] font-extrabold leading-tight tracking-tight text-[#101910]">
          Building {name} Personal Garage…
        </h1>
        <p className="mx-auto mt-3 max-w-[280px] text-[15px] text-[#5c6b62]">
          We’re calculating your custom offer and all the cars you can choose from.
        </p>

        <div className="relative mx-auto mt-8 flex h-52 w-52 items-center justify-center">
          <div className="absolute inset-0 animate-spin rounded-full border-[10px] border-[#e7f6ec] border-t-[#14b85c]" />
          <img src="/brand/logo-cactus.svg" alt="" className="relative h-24 w-auto" />
        </div>

        <ul className="mx-auto mt-8 max-w-[280px] space-y-3 text-left">
          {STEPS.map((label, index) => (
            <li key={label} className="flex items-center gap-3 text-[15px] font-semibold text-[#101910]">
              <span
                className={`h-3 w-3 rounded-full ${index <= active ? "bg-[#14b85c]" : "bg-[#d5ddd7]"}`}
              />
              {label}
            </li>
          ))}
        </ul>
      </main>
    </PhoneShell>
  );
}
