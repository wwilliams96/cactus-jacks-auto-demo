"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { resetDemoSession } from "@/lib/api";

const STEPS = [
  { href: "/", step: "04", label: "Get Approved" },
  { href: "/apply", step: "07", label: "Application Details" },
  { href: "/processing", step: "08", label: "Processing" },
  { href: "/garage", step: "09", label: "My Garage" },
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();

  const handleStartOver = async () => {
    try {
      await resetDemoSession();
    } catch {
      // ignore
    }
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0f2a1a] text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#14b85c]/20 ring-1 ring-[#14b85c]/50">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M12 3v18M12 9h3a2 2 0 0 0 2-2V5.5M12 13H9a2 2 0 0 1-2-2V9.5"
                stroke="#14b85c"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <div className="leading-tight">
            <div className="text-base font-extrabold tracking-tight text-white">
              Cactus Jack&apos;s <span className="text-[#14b85c]">Auto</span>
            </div>
            <div className="text-[10px] font-medium tracking-wide text-white/60">
              PLAID CHECK SANDBOX DEMO · NOT A LIVE CREDIT DECISION
            </div>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Customer journey steps">
          {STEPS.map((item) => {
            const active =
              item.href === pathname ||
              (item.href === "/apply" && pathname === "/insights");
            return (
              <span
                key={item.step}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                  active
                    ? "bg-[#14b85c] text-[#0a1d12]"
                    : "text-white/65"
                }`}
              >
                <span className="font-mono text-[10px] opacity-80">{item.step}</span>
                {item.label}
              </span>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 text-xs">
          <span className="hidden text-white/70 xl:inline">(602) 560-8260</span>
          <button
            type="button"
            onClick={handleStartOver}
            className="rounded-lg border border-white/20 bg-white/5 px-3 py-1.5 font-semibold text-white transition hover:bg-white/15"
          >
            Start over
          </button>
        </div>
      </div>
    </header>
  );
}
