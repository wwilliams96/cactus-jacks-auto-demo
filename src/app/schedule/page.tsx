"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { PhoneShell } from "@/components/brand/Header";

const STORES = [
  { id: "camelback", name: "Cactus Jack's – Camelback", detail: "2440 W Camelback Rd, Phoenix, AZ", miles: "Closest to you" },
  { id: "fortworth", name: "Cactus Jack's – Fort Worth", detail: "Fort Worth, TX", miles: "41 miles from residency" },
];

const TIMES = ["9:00 AM", "9:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM", "12:00 PM", "12:30 PM", "1:00 PM", "1:30 PM", "2:00 PM", "2:30 PM", "3:00 PM", "3:30 PM", "4:00 PM", "4:30 PM", "5:00 PM", "5:30 PM"];

export default function SchedulePage() {
  const tomorrow = useMemo(() => {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    return date.toISOString().slice(0, 10);
  }, []);
  const [date, setDate] = useState(tomorrow);
  const [time, setTime] = useState("2:30 PM");
  const [store, setStore] = useState(STORES[0]);
  const [booked, setBooked] = useState(false);

  return (
    <PhoneShell>
      <main className="mx-auto max-w-xl px-6 py-12">
        {!booked ? (
          <>
            <p className="text-sm font-bold text-[#08783a]">Schedule your visit</p>
            <h1 className="mt-2 text-4xl font-extrabold leading-tight">Schedule your vehicle selection appointment</h1>
            <p className="mt-2 text-[14px] text-[#5c6b62]">
              We move fast — our average customer drives off in their new car in less than an hour!
            </p>
            <label className="mt-5 block text-[13px] font-bold">
              Select Date
              <input type="date" className="cj-input mt-1 border border-[#d7eee0]" value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            <p className="mt-4 text-[13px] font-bold">Select Time</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {TIMES.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setTime(slot)}
                  className={`rounded-xl border px-2 py-2 text-[12px] font-bold ${
                    time === slot ? "border-[#111] bg-[#111] text-white" : "border-[#e1e6e2] bg-white"
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
            <div className="mt-4 rounded-2xl border border-[#b7e7c9] bg-[#f4fbf6] p-3">
              <p className="text-[11px] font-bold text-[#08783a]">Auto-selected</p>
              {STORES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStore(item)}
                  className={`mt-2 block w-full rounded-xl px-3 py-2 text-left ${store.id === item.id ? "bg-white" : ""}`}
                >
                  <div className="text-[14px] font-extrabold">{item.name}</div>
                  <div className="text-[12px] text-[#5c6b62]">{item.miles}</div>
                </button>
              ))}
            </div>
            <button type="button" className="cj-green-btn mt-5" onClick={() => setBooked(true)}>
              Confirm and Schedule
            </button>
          </>
        ) : (
          <>
            <section className="rounded-3xl bg-[#2fbf6a] p-5 text-white">
              <p className="text-[14px]">See you {date}.</p>
              <h1 className="mt-1 text-[26px] font-extrabold leading-tight">
                Your visit is coming up! Scroll down for details on how to come prepared.
              </h1>
            </section>
            <section className="mt-4 rounded-3xl bg-[#0f2a1a] p-4 text-white">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#8dcea8]">Appointment</p>
              <p className="mt-2 text-[16px] font-extrabold">{store.name}</p>
              <p className="text-[13px] text-white/75">{store.detail}</p>
              <p className="mt-3 text-[14px] font-bold">
                {date} at {time}
              </p>
              <button type="button" className="mt-3 text-[13px] font-bold text-[#f3b4b4]" onClick={() => setBooked(false)}>
                Re-schedule
              </button>
            </section>
            <section className="mt-4">
              <p className="text-[14px] font-extrabold">Next: Confirm your identity</p>
              <p className="mt-1 text-[13px] text-[#5c6b62]">
                A short phone, ID, and fraud check so you spend less time at the store.
              </p>
              <Link href="/verify" className="cj-green-btn mt-4">
                Verify your identity
              </Link>
            </section>
          </>
        )}
      </main>
    </PhoneShell>
  );
}
