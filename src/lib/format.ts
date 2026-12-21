export function formatCurrency(value: number | null | undefined, maximumFractionDigits = 0): string {
  if (value == null || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits,
  }).format(value);
}

export function formatNumber(value: number | null | undefined, maximumFractionDigits = 0): string {
  if (value == null || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits }).format(value);
}

export function formatPercent(value: number | null | undefined, digits = 1): string {
  if (value == null || Number.isNaN(value)) return "—";
  return `${value.toFixed(digits)}%`;
}

export function formatPhoneDisplay(phone?: string | null): string {
  if (!phone) return "—";
  const digits = phone.replace(/\D/g, "");
  const ten = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  if (ten.length === 10) {
    return `(${ten.slice(0, 3)}) ${ten.slice(3, 6)}-${ten.slice(6)}`;
  }
  return phone;
}

export function formatAttributeLabel(key: string): string {
  return key
    .replace(/^plaid_conn_user_/, "Plaid network · ")
    .replace(/^payment_behavior_/, "Payment behavior · ")
    .replace(/^depository_/, "Depository · ")
    .replace(/_/g, " ")
    .replace(/\b(\d+)d\b/g, "($1d)")
    .replace(/\bnsf\b/gi, "NSF")
    .replace(/\bbnpl\b/gi, "BNPL")
    .replace(/\bewa\b/gi, "EWA")
    .replace(/\bamt\b/gi, "amount")
    .replace(/\bconn\b/gi, "connection")
    .replace(/^\w/, (c) => c.toUpperCase());
}

export function formatAttributeValue(key: string, value: unknown): string {
  if (value == null) return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") {
    const lower = key.toLowerCase();
    if (/(balance|income|amt|amount|inflow|outflow|spend|sum|avg|median|fee_amt)/.test(lower) && !/count|days|ratio|pct|rate/.test(lower)) {
      return formatCurrency(value, Math.abs(value) < 100 ? 2 : 0);
    }
    if (/(ratio|rate|pct|percent|volatility)/.test(lower) && Math.abs(value) <= 10) {
      return value.toFixed(2);
    }
    return formatNumber(value, Number.isInteger(value) ? 0 : 2);
  }
  if (typeof value === "string") return value;
  return JSON.stringify(value);
}
