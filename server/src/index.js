import express from "express";
import helmet from "helmet";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MINING_DEFAULTS } from "@farm-control/shared";
import { authConfigured, registerAuthRoutes, requireAdmin } from "./auth.js";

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
      connectSrc: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"]
    }
  }
}));
app.use(express.json({ limit: "16kb" }));

registerAuthRoutes(app);

// Public health endpoint contains no operational information.
app.get("/api/health", (_req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ ok: true, service: "mining-farm-control-api" });
});

// All operational data is behind administrator authentication.
app.get("/api/config/defaults", requireAdmin, (_req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ mining: MINING_DEFAULTS });
});

app.get("/api/nodes", requireAdmin, (_req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ nodes: [], note: "No agents enrolled yet." });
});

app.use(express.static(dashboardDist, { index: false }));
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
  console.log(`Mining Farm Control listening on port ${port}; admin auth ${authConfigured() ? "configured" : "NOT CONFIGURED"}`);
});
