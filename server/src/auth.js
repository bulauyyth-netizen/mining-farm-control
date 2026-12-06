import crypto from "node:crypto";

const COOKIE_NAME = "mfc_session";
const SESSION_TTL_SECONDS = 12 * 60 * 60;
const attempts = new Map();

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function cookieOptions(maxAge) {
  return [
    `${COOKIE_NAME}=`,
    `Path=/`,
    `HttpOnly`,
    `Secure`,
    `SameSite=Strict`,
    `Max-Age=${maxAge}`
  ].join("; ");
}

function sign(payload, secret) {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${signature}`;
}

function verify(token, secret) {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const expected = crypto.createHmac("sha256", secret).update(parts[0]).digest("base64url");
  if (!safeEqual(parts[1], expected)) return false;
  try {
    const payload = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8"));
    return Number.isInteger(payload.exp) && payload.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

function sameOrigin(req) {
  const origin = req.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === req.get("host") && new URL(origin).protocol === "https:";
  } catch {
    return false;
  }
}

function getCookie(req, name) {
  const header = req.headers.cookie || "";
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    if (part.slice(0, index).trim() === name) return part.slice(index + 1).trim();
  }
  return "";
}

export function authConfigured() {
  return Boolean(
    process.env.ADMIN_PASSWORD &&
    process.env.ADMIN_PASSWORD.length >= 16 &&
    process.env.SESSION_SECRET &&
    process.env.SESSION_SECRET.length >= 32
  );
}

export function registerAuthRoutes(app) {
  app.get("/api/auth/me", (req, res) => {
    const secret = process.env.SESSION_SECRET;
    const token = getCookie(req, COOKIE_NAME);
    res.set("Cache-Control", "no-store");
    res.json({ configured: authConfigured(), authenticated: Boolean(secret && verify(token, secret)) });
  });

  app.post("/api/auth/login", (req, res) => {
    res.set("Cache-Control", "no-store");
    if (!authConfigured()) {
      return res.status(503).json({ error: "Авторизация ещё не настроена в Render Environment." });
    }
    if (!sameOrigin(req)) return res.status(403).json({ error: "Недопустимый источник запроса." });

    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    const record = attempts.get(ip) || { count: 0, resetAt: now + 15 * 60 * 1000 };
    if (now > record.resetAt) {
      record.count = 0;
      record.resetAt = now + 15 * 60 * 1000;
    }
    if (record.count >= 8) return res.status(429).json({ error: "Слишком много попыток. Подождите 15 минут." });
    record.count += 1;
    attempts.set(ip, record);

    const supplied = typeof req.body?.password === "string" ? req.body.password : "";
    if (!safeEqual(supplied, process.env.ADMIN_PASSWORD)) {
      return res.status(401).json({ error: "Неверный пароль." });
    }

    attempts.delete(ip);
    const secret = process.env.SESSION_SECRET;
    const token = sign({
      exp: Math.floor(now / 1000) + SESSION_TTL_SECONDS,
      nonce: crypto.randomBytes(16).toString("hex")
    }, secret);
    res.set("Set-Cookie", `${COOKIE_NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_TTL_SECONDS}`);
    res.json({ ok: true });
  });

  app.post("/api/auth/logout", (req, res) => {
    if (!sameOrigin(req)) return res.status(403).json({ error: "Недопустимый источник запроса." });
    res.set("Set-Cookie", cookieOptions(0));
    res.set("Cache-Control", "no-store");
    res.json({ ok: true });
  });
}

export function requireAdmin(req, res, next) {
  const secret = process.env.SESSION_SECRET;
  const token = getCookie(req, COOKIE_NAME);
  if (!authConfigured() || !secret || !verify(token, secret)) {
    return res.status(401).json({ error: "Требуется вход администратора." });
  }
  next();
}
