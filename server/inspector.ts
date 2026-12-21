import { randomUUID } from "crypto";

export type InspectorEvent = {
  id: string;
  timestamp: string;
  durationMs: number | null;
  method: string;
  endpoint: string;
  status: number | null;
  request: unknown;
  response: unknown;
  requestId?: string;
  errorType?: string;
  errorCode?: string;
  errorMessage?: string;
  source: "plaid" | "webhook";
  epoch?: number;
};

const MAX_EVENTS = 120;
const events: InspectorEvent[] = [];
const listeners = new Set<(event: InspectorEvent) => void>();
const clearListeners = new Set<(epoch: number) => void>();
let epoch = 0;

const SECRET_KEYS = /secret|password|authorization|access_token|client_id|ssn|last_4/i;

export function sanitize(value: unknown, depth = 0): unknown {
  if (value == null || depth > 8) return value;
  if (Array.isArray(value)) return value.slice(0, 40).map((item) => sanitize(item, depth + 1));
  if (typeof value !== "object") return value;
  const record = value as Record<string, unknown>;
  const isSsnIdNumber = typeof record.type === "string" && /ssn/i.test(record.type);
  const out: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(record)) {
    if (SECRET_KEYS.test(key) || (isSsnIdNumber && key === "value")) {
      out[key] = "[redacted]";
    } else {
      out[key] = sanitize(entry, depth + 1);
    }
  }
  return out;
}

export function friendlyEndpoint(url?: string): string {
  if (!url) return "(unknown)";
  try {
    const path = url.startsWith("http") ? new URL(url).pathname : url;
    return path.replace(/\/+$/, "") || path;
  } catch {
    return url;
  }
}

export function getEpoch() {
  return epoch;
}

export function getInspectorState() {
  return { epoch, events: [...events] };
}

export function recordEvent(partial: Omit<InspectorEvent, "id" | "timestamp">): InspectorEvent {
  const event: InspectorEvent = {
    id: randomUUID(),
    timestamp: new Date().toISOString(),
    ...partial,
    epoch,
    request: sanitize(partial.request),
    response: sanitize(partial.response),
  };
  events.push(event);
  if (events.length > MAX_EVENTS) events.splice(0, events.length - MAX_EVENTS);
  for (const listener of listeners) listener(event);
  return event;
}

export function getEvents(): InspectorEvent[] {
  return [...events];
}

export function clearEvents() {
  epoch += 1;
  events.splice(0, events.length);
  for (const listener of clearListeners) listener(epoch);
}

export function subscribe(listener: (event: InspectorEvent) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function subscribeClear(listener: (epoch: number) => void): () => void {
  clearListeners.add(listener);
  return () => clearListeners.delete(listener);
}
