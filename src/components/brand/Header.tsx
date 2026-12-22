"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { resetDemoSession } from "@/lib/api";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-[#edf0ee] bg-white">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-6 py-3.5">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="Cactus Jack's Auto home">
          <img src="/brand/logo-cactus.svg" alt="" className="h-8 w-auto" />
          <img src="/brand/logo-wordmark.svg" alt="Cactus Jack's" className="h-[18px] w-auto" />
        </Link>
        <nav className="hidden items-center gap-5 text-[14px] font-semibold text-[#1c1c1c] lg:flex">
          <Link href="/#get-approved" className="hover:text-[#08783a]">
            Get Approved
          </Link>
          <Link href="/#inventory" className="hover:text-[#08783a]">
            Find a Car
          </Link>
          <a href="#locations" className="hover:text-[#08783a]">
            Locations
          </a>
          <a href="#financing" className="hover:text-[#08783a]">
            Finance
          </a>
          <a href="#reviews" className="hover:text-[#08783a]">
            Learn More
          </a>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <a
            href="tel:+18177696990"
            className="hidden h-10 w-10 items-center justify-center rounded-full border border-[#e4e8e5] text-[#143026] sm:flex"
            aria-label="Call Cactus Jack's"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M7 3h3l2 5-2 1a12 12 0 0 0 5 5l1-2 5 2v3c0 1-1 2-2 2C10 19 5 14 5 5c0-1 1-2 2-2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            </svg>
          </a>
          <span className="hidden rounded-full bg-[#f3f5f4] px-4 py-2 text-[13px] font-bold text-[#1c1c1c] sm:inline">
            Make a Payment
          </span>
          <Link
            href="/underwriting"
            className="rounded-full border border-[#143026] px-4 py-2 text-[13px] font-bold text-[#143026]"
          >
            Underwriting file
          </Link>
          <Link href="/garage" className="rounded-full bg-[#143026] px-4 py-2 text-[13px] font-bold text-white">
            My Garage
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-[#e6ebe7] bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 sm:grid-cols-3">
        <div>
          <div className="flex items-center gap-2">
            <img src="/brand/logo-cactus.svg" alt="" className="h-7 w-auto" />
            <img src="/brand/logo-wordmark.svg" alt="Cactus Jack's" className="h-4 w-auto" />
          </div>
          <p className="mt-4 text-[13px] font-bold text-[#1c1c1c]">Business Hours</p>
          <p className="mt-1 text-[13px] leading-relaxed text-[#5c6b62]">AZ: Mon–Fri 10 AM–7 PM · Sat 9 AM–6 PM</p>
          <p className="text-[13px] leading-relaxed text-[#5c6b62]">TX: Mon–Fri 10 AM–6 PM · Sat 9 AM–5 PM</p>
        </div>
        <div>
          <p className="text-[13px] font-bold text-[#1c1c1c]">Learn more</p>
          <div className="mt-2 flex flex-col gap-1 text-[13px] text-[#3c4a40]">
            <Link href="/">Home</Link>
            <Link href="/#get-approved">Get Approved</Link>
            <Link href="/#inventory">Find a Car</Link>
            <a href="#locations">Locations</a>
          </div>
        </div>
        <div className="text-[13px] text-[#5c6b62]">
          <p>Copyright © Cactus Jack’s Auto. All rights reserved.</p>
          <p className="mt-2">sales@cactusjacksauto.com</p>
          <p className="mt-4 text-[12px]">Financing provided by Auto Now Financial Services, Inc.</p>
          <p className="mt-2 text-[11px]">Unofficial Plaid Check sandbox demo. Not a live credit decision.</p>
        </div>
      </div>
    </footer>
  );
}

export function PresenterBar({ children }: { children?: ReactNode }) {
  const startOver = async () => {
    try {
      await resetDemoSession();
    } catch {
      // best-effort sandbox reset
    }
    window.location.assign("/");
  };
  return (
    <div className="border-b border-[#d7eee0] bg-[#f4fbf6]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-6 py-2 text-[12px] text-[#3c4a40]">
        <span className="font-bold uppercase tracking-[0.14em] text-[#08783a]">Sandbox</span>
        <div className="flex flex-wrap items-center gap-2">
          {children}
          <button type="button" onClick={startOver} className="font-bold text-[#0f2a1a] underline">
            Start over
          </button>
        </div>
      </div>
    </div>
  );
}

export function PhoneShell({ children, tools }: { children: ReactNode; tools?: ReactNode }) {
  return (
    <div className="min-h-screen bg-white">
      <PresenterBar>{tools}</PresenterBar>
      <SiteHeader />
      {children}
      <SiteFooter />
    </div>
  );
}

export function SiteChrome({ children, tools }: { children: ReactNode; tools?: ReactNode }) {
  return <PhoneShell tools={tools}>{children}</PhoneShell>;
}
