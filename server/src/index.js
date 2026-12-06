import express from "express";
import helmet from "helmet";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MINING_DEFAULTS } from "@farm-control/shared";

const app = express();
const port = Number(process.env.PORT || 3001);
const dashboardDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../dashboard/dist");

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:"],
      connectSrc: ["'self'"]
    }
  }
}));
app.use(express.json({ limit: "32kb" }));

// Read-only starter API. No agent enrollment, wallet secrets, or remote
// execution endpoints are exposed in this initial deployment.
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "mining-farm-control-api" });
});

app.get("/api/config/defaults", (_req, res) => {
  res.json({ mining: MINING_DEFAULTS });
});

app.get("/api/nodes", (_req, res) => {
  res.json({ nodes: [], note: "No agents enrolled yet." });
});

// Serve the built dashboard from the same origin as the API.
app.use(express.static(dashboardDist));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/")) return next();
  res.sendFile(path.join(dashboardDist, "index.html"), (error) => {
    if (error) next(error);
  });
});

app.use((err, _req, res, _next) => {
  console.error("API error:", err?.message || "unknown");
  res.status(500).json({ error: "Internal server error" });
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Mining Farm Control listening on port ${port}`);
});
