import "dotenv/config";
import express from "express";
import bodyParser from "body-parser";
import { exec } from "child_process";
import { loadStore } from "./store.js";
import { receiveWebhook } from "./receiveWebhook.js";

const WEBHOOK_PORT = Number(process.env.WEBHOOK_PORT || 8062);

await loadStore();

const app = express();
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());
app.post("/server/receive_webhook", receiveWebhook);

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("Webhook server error:", err);
  res.status(500).json({ error: "Webhook processing failed" });
});

const startServer = () => {
  app
    .listen(WEBHOOK_PORT, () => {
      console.log(`Webhook receiver listening on port ${WEBHOOK_PORT}`);
    })
    .on("error", (err: NodeJS.ErrnoException) => {
      if (err.code === "EADDRINUSE") {
        console.error(`Port ${WEBHOOK_PORT} in use — freeing and retrying...`);
        exec(`lsof -ti :${WEBHOOK_PORT} | xargs kill`, (killErr) => {
          if (killErr) {
            console.error(`Failed to free port ${WEBHOOK_PORT}:`, killErr.message);
            process.exit(1);
          }
          setTimeout(startServer, 500);
        });
      } else {
        console.error("Failed to start webhook server:", err);
        process.exit(1);
      }
    });
};

startServer();
