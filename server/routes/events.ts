import { Router } from "express";
import type { Response } from "express";
import { clearEvents, getInspectorState, subscribe, subscribeClear, type InspectorEvent } from "../inspector.js";

const router = Router();
const clients = new Set<Response>();

export function notifyReportReady(reportId?: string) {
  for (const res of clients) {
    res.write("event: report-ready\n");
    res.write(`data: ${JSON.stringify({ reportReady: true, reportId: reportId ?? null })}\n\n`);
  }
}

export function notifyInspectorEvent(event: InspectorEvent) {
  for (const res of clients) {
    res.write("event: inspector\n");
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  }
}

export function notifyInspectorCleared(epoch: number) {
  for (const res of clients) {
    res.write("event: inspector-cleared\n");
    res.write(`data: ${JSON.stringify({ epoch })}\n\n`);
  }
}

subscribe(notifyInspectorEvent);
subscribeClear(notifyInspectorCleared);

router.get("/stream", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  res.write("event: connected\n");
  res.write(`data: ${JSON.stringify({ message: "SSE connection established" })}\n\n`);

  clients.add(res);
  req.on("close", () => clients.delete(res));
});

router.get("/inspector", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json(getInspectorState());
});

router.post("/clear", (_req, res) => {
  clearEvents();
  res.json(getInspectorState());
});

export default router;
