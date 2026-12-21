import type { Metadata } from "next";
import { Raleway } from "next/font/google";
import { ApiInspector } from "@/components/inspector/ApiInspector";
import "./globals.css";

const raleway = Raleway({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-raleway",
});

export const metadata: Metadata = {
  title: "Cactus Jack's Auto · Pre-Approval & Plaid Check Demo",
  description:
    "Unofficial Plaid Check Sandbox demo showcasing Instant Link, LendScore V2 (AUTO & GENERALIST), and Plaid Link insights for Cactus Jack's Auto.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={raleway.variable}>
      <body className="antialiased">
        <div className="flex min-h-screen">
          <div className="min-w-0 flex-1 max-lg:pr-11">{children}</div>
          <ApiInspector />
        </div>
      </body>
    </html>
  );
}
