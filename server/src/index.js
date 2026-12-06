import express from "express";
import helmet from "helmet";
import cors from "cors";
import { MINING_DEFAULTS } from "@farm-control/shared";

const app = express();
const port = Number(process.env.PORT || 3001);
const allowedOrigin = process.env.DASHBOARD_ORIGIN;

app.use(helmet());
app.use(express.json({ limit: "32kb" }));
app.use(cors({
  origin: allowedOrigin ? allowedOrigin.split(",").map((value) => value.trim()) : false
}));

// Read-only starter API. Agent enrollment and remote commands are intentionally
// not exposed until authentication, device identity, and command signing exist.
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "mining-farm-control-api" });
});

app.get("/api/config/defaults", (_req, res) => {
  res.json({ mining: MINING_DEFAULTS });
});

app.get("/api/nodes", (_req, res) => {
  res.json({ nodes: [], note: "No agents enrolled yet." });
});

app.use((err, _req, res, _next) => {
  console.error("API error:", err?.message || "unknown");
  res.status(500).json({ error: "Internal server error" });
});

app.listen(port, "0.0.0.0", () => {
  console.log(`API listening on port ${port}`);
});
