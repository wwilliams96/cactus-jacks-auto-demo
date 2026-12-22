import "dotenv/config";
import express from "express";
import bodyParser from "body-parser";
import { exec } from "child_process";
import { loadStore } from "./store.js";
import usersRouter from "./routes/users.js";
import tokensRouter from "./routes/tokens.js";
import reportsRouter from "./routes/reports.js";
import eventsRouter, { notifyReportReady } from "./routes/events.js";
import idvRouter from "./routes/idv.js";
import { applyReplitWebhookUrl, normalizeWebhookUrl, receiveWebhook } from "./receiveWebhook.js";

applyReplitWebhookUrl();
if (process.env.WEBHOOK_URL) {
  process.env.WEBHOOK_URL = normalizeWebhookUrl(process.env.WEBHOOK_URL);
}

const PORT = Number(process.env.APP_PORT || 3061);

const required = ["PLAID_CLIENT_ID", "PLAID_SECRET"];
const missing = required.filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.error(`\nMissing required environment variables: ${missing.join(", ")}`);
  console.error("Copy .env.template to .env and add your Plaid Sandbox keys.\n");
  process.exit(1);
}

await loadStore();

const app = express();
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

app.use("/server/users", usersRouter);
app.use("/server/tokens", tokensRouter);
app.use("/server/reports", reportsRouter);
app.use("/server/events", eventsRouter);
app.use("/server/idv", idvRouter);
app.post("/server/receive_webhook", receiveWebhook);

app.post("/internal/report-ready", async (req, res) => {
  await loadStore();
  const reportId = (req.body as { reportId?: string } | undefined)?.reportId;
  notifyReportReady(reportId);
  res.json({ status: "ok" });
});

app.use((err: unknown, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const route = `${req.method} ${req.originalUrl}`;
  const plaidErr = err as { response?: { data?: Record<string, unknown> }; message?: string };
  if (plaidErr.response?.data != null) {
    const data = plaidErr.response.data;
    console.error(
      `Plaid error [${route}]: ${data.error_type}/${data.error_code} — ${data.error_message} (request_id: ${data.request_id})`,
    );
    res.status(500).send(data);
    return;
  }
  console.error(`Server error [${route}]:`, plaidErr.message ?? err);
  res.status(500).send({
    error_code: "OTHER_ERROR",
    error_message: "An unexpected error occurred on the server.",
  });
});

const startServer = () => {
  app
    .listen(PORT, () => {
      console.log(`Cactus Jack API server listening on port ${PORT}`);
    })
    .on("error", (err: NodeJS.ErrnoException) => {
      if (err.code === "EADDRINUSE") {
        console.error(`Port ${PORT} in use — freeing and retrying...`);
        exec(`lsof -ti :${PORT} | xargs kill`, (killErr) => {
          if (killErr) {
            console.error(`Failed to free port ${PORT}:`, killErr.message);
            process.exit(1);
          }
          setTimeout(startServer, 500);
        });
      } else {
        console.error("Failed to start API server:", err);
        process.exit(1);
      }
    });
};

startServer();
