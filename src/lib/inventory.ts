export type VehicleItem = {
  id: string;
  year: number;
  make: string;
  model: string;
  trim: string;
  bodyType: "Sedan" | "SUV" | "Pickup" | "Hatchback";
  price: number;
  mileage: number;
  location: string;
  estMonthly: number;
  accent: string;
};

export const SAMPLE_INVENTORY: VehicleItem[] = [
  {
    id: "altima-2024",
    year: 2024,
    make: "Nissan",
    model: "Altima",
    trim: "2.5 SV",
    bodyType: "Sedan",
    price: 18995,
    mileage: 21400,
    location: "Phoenix · Camelback Rd",
    estMonthly: 359,
    accent: "from-emerald-900 to-emerald-700",
  },
  {
    id: "civic-2023",
    year: 2023,
    make: "Honda",
    model: "Civic",
    trim: "Sport",
    bodyType: "Sedan",
    price: 19995,
    mileage: 26850,
    location: "Mesa · Baseline Rd",
    estMonthly: 379,
    accent: "from-slate-800 to-slate-600",
  },
  {
    id: "rav4-2022",
    year: 2022,
    make: "Toyota",
    model: "RAV4",
    trim: "XLE FWD",
    bodyType: "SUV",
    price: 22495,
    mileage: 34200,
    location: "Phoenix · Bell Rd",
    estMonthly: 425,
    accent: "from-teal-900 to-emerald-800",
  },
  {
    id: "f150-2021",
    year: 2021,
    make: "Ford",
    model: "F-150",
    trim: "XLT SuperCrew",
    bodyType: "Pickup",
    price: 26995,
    mileage: 42100,
    location: "Arlington, TX · Division St",
    estMonthly: 509,
    accent: "from-zinc-800 to-stone-700",
  },
];
