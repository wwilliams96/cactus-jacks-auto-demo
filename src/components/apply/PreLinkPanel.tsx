"use client";

import { useCallback, useEffect, useState } from "react";
import { usePlaidLink } from "react-plaid-link";
import { createLinkToken } from "@/lib/api";
import { SANDBOX_LINK_HINT, type SandboxPersona } from "@/lib/personas";

type PreLinkPanelProps = {
  persona: SandboxPersona;
  missCode?: string;
  onLinkComplete: () => void;
};

export function PreLinkPanel({ persona, missCode, onLinkComplete }: PreLinkPanelProps) {
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [loadingToken, setLoadingToken] = useState(false);
  const [openRequested, setOpenRequested] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSandboxHint, setShowSandboxHint] = useState(true);

  const onSuccess = useCallback(() => {
    setOpenRequested(false);
    onLinkComplete();
  }, [onLinkComplete]);

  const onExit = useCallback(() => {
    setOpenRequested(false);
  }, []);

  const { open, ready } = usePlaidLink({
    token: linkToken,
    onSuccess,
    onExit,
  });

  useEffect(() => {
    if (openRequested && ready && linkToken) {
      open();
      setOpenRequested(false);
    }
  }, [openRequested, ready, linkToken, open]);

  const handleLaunchLink = async () => {
    setError(null);
    if (linkToken && ready) {
      open();
      return;
    }
    setLoadingToken(true);
    try {
      const res = await createLinkToken();
      setLinkToken(res.linkToken);
      setOpenRequested(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not initialize Plaid Link.");
    } finally {
      setLoadingToken(false);
    }
  };

  return (
    <section
      id="pre-link-panel"
      className="mt-8 overflow-hidden rounded-3xl border-2 border-[#08783a]/30 bg-white shadow-xl"
    >
      {/* Top status strip explaining the Instant Link miss cleanly for the demo */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-900/10 bg-[#edfcf2] px-6 py-3 text-xs text-[#0f2a1a]">
        <div className="flex items-center gap-2 font-semibold">
          <span className="inline-block h-2 w-2 rounded-full bg-amber-500" />
          Instant Link returned {missCode ?? "NO_MATCHING_USER"} — continue with Plaid Link below
        </div>
        <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#08783a] ring-1 ring-[#08783a]/20">
          Step 07 · Pre-Link Experience
        </span>
      </div>

      <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-12">
        {/* Left: User-facing Pre-Link mobile-inspired card (matching attached Pre-Link Messaging guide) */}
        <div className="lg:col-span-7">
          <div className="flex items-center justify-center gap-4 py-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#edfcf2] text-[#0d4d2e]">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="2" />
                <path d="M5 20a7 7 0 0 1 14 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
            <div className="h-px w-10 border-t-2 border-dashed border-[#14b85c]/60" />
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#0f2a1a] to-[#14b85c] text-white shadow-lg">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="5" y="11" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
            <div className="h-px w-10 border-t-2 border-dashed border-[#14b85c]/60" />
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#edfcf2] text-[#0d4d2e]">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M3 10h18M5 10v8M10 10v8M14 10v8M19 10v8M2 20h20M12 3l9 5H3l9-5Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>

          <div className="mt-4 text-center sm:text-left">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#0f2a1a]">
              Verify your financial data
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Securely link your primary bank account with Plaid to qualify for:
            </p>
          </div>

          {/* 1. Explain the benefit to the user */}
          <ul className="mt-5 space-y-3">
            <li className="flex items-start gap-3 rounded-xl bg-slate-50 p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0f2a1a] text-[#14b85c]">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M13 2L3 14h8l-1 8 11-12h-8l0-8Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                </svg>
              </span>
              <div>
                <div className="text-sm font-bold text-[#0f2a1a]">Faster approval process</div>
                <div className="text-xs text-slate-600">
                  Verify your income in seconds and skip hunting down paper pay stubs.
                </div>
              </div>
            </li>
            <li className="flex items-start gap-3 rounded-xl bg-slate-50 p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0f2a1a] text-[#14b85c]">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M4 19h16M7 15l3-3 3 2 4-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <div>
                <div className="text-sm font-bold text-[#0f2a1a]">Better loan offers &amp; payments sized to real income</div>
                <div className="text-xs text-slate-600">
                  Cash-flow insights help Cactus Jack&apos;s see your full financial picture—including gig and mixed income.
                </div>
              </div>
            </li>
            <li className="flex items-start gap-3 rounded-xl bg-slate-50 p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0f2a1a] text-[#14b85c]">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M5 12l4 4L19 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <div>
                <div className="text-sm font-bold text-[#0f2a1a]">Clearer buying power before you visit the lot</div>
                <div className="text-xs text-slate-600">
                  Walk into the showroom knowing your down payment, monthly estimate, and matching vehicles.
                </div>
              </div>
            </li>
          </ul>

          {/* 3. Prime Users */}
          <div className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs leading-relaxed text-slate-600">
            <span className="font-bold text-[#0f2a1a]">What to expect next: </span>
            Plaid will open a secure window where you&apos;ll choose your bank and sign in to share read-only account
            and income data. It takes under a minute and won&apos;t impact your credit score.
          </div>

          {/* 2. Emphasize security and privacy */}
          <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-500 sm:justify-start">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="text-[#08783a]" aria-hidden="true">
              <rect x="5" y="11" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" stroke="currentColor" strokeWidth="2" />
            </svg>
            <span>Your information is protected by 256-bit SSL encryption. Credentials are never stored by Cactus Jack&apos;s.</span>
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loadingToken}
            onClick={handleLaunchLink}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0f2a1a] via-[#136136] to-[#14b85c] px-6 py-4 text-base font-bold text-white shadow-lg transition hover:brightness-110 disabled:opacity-60"
          >
            {loadingToken ? "Preparing secure Plaid Link…" : "Link your bank instantly"}
          </button>
        </div>

        {/* Right: Presenter / Sandbox Guide */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/80 p-5 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0f2a1a]">
                Products Requested via Link
              </span>
              <span className="rounded bg-[#0f2a1a] px-2 py-0.5 font-mono text-[10px] text-[#14b85c]">
                CLIENT_USER
              </span>
            </div>
            <ul className="mt-3 space-y-2 text-xs text-slate-700">
              <li className="flex items-center justify-between rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200/80">
                <span className="font-semibold">LendScore V2</span>
                <span className="font-mono text-[11px] text-[#08783a]">AUTO + GENERALIST</span>
              </li>
              <li className="flex items-center justify-between rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200/80">
                <span className="font-semibold">Income Insights</span>
                <span className="font-mono text-[11px] text-slate-500">V2 · Replaces paystubs</span>
              </li>
              <li className="flex items-center justify-between rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200/80">
                <span className="font-semibold">Cash Flow Insights</span>
                <span className="font-mono text-[11px] text-slate-500">Balances &amp; volatility</span>
              </li>
              <li className="flex items-center justify-between rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200/80">
                <span className="font-semibold">Network Insights</span>
                <span className="font-mono text-[11px] text-slate-500">Lending &amp; BNPL signals</span>
              </li>
            </ul>
          </div>

          <div className="mt-5 rounded-xl border border-emerald-900/15 bg-white p-4">
            <button
              type="button"
              onClick={() => setShowSandboxHint((v) => !v)}
              className="flex w-full items-center justify-between text-left text-xs font-bold text-[#0f2a1a]"
            >
              <span>Sandbox Login Helper ({persona.name})</span>
              <span className="text-[11px] font-medium text-[#08783a]">{showSandboxHint ? "Hide" : "Show"}</span>
            </button>
            {showSandboxHint && (
              <div className="mt-2.5 space-y-2 text-xs text-slate-600">
                <p className="leading-relaxed">{SANDBOX_LINK_HINT}</p>
                <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
                  <div className="rounded-lg bg-slate-100 p-2">
                    <div className="text-[10px] uppercase text-slate-400">Username</div>
                    <div className="mt-0.5 break-all font-bold text-[#0f2a1a]">{persona.username}</div>
                  </div>
                  <div className="rounded-lg bg-slate-100 p-2">
                    <div className="text-[10px] uppercase text-slate-400">Password</div>
                    <div className="mt-0.5 font-bold text-[#0f2a1a]">{persona.password}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
