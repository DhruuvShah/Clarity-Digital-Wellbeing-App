import { Router, type Request, type Response, type NextFunction } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { UserModel } from "./db.js";

// The .env JWT_SECRET is bundled into the installer, so it's identical
// across every install of this app — anyone who extracts the packaged app
// can read it. In a packaged build (CLARITY_USER_DATA_DIR is set by
// electron/main.cjs), generate a random secret on first run and persist it
// outside the app bundle, so each installation signs with a value that
// never leaves that machine. Dev mode keeps using .env for convenience.
function resolveJwtSecret(): string {
  const userDataDir = process.env.CLARITY_USER_DATA_DIR;
  if (!userDataDir) {
    return process.env.JWT_SECRET || "dev-only-insecure-secret";
  }
  const secretPath = path.join(userDataDir, ".jwt-secret");
  try {
    return fs.readFileSync(secretPath, "utf8").trim();
  } catch {
    const generated = crypto.randomBytes(48).toString("hex");
    fs.mkdirSync(userDataDir, { recursive: true });
    fs.writeFileSync(secretPath, generated, { mode: 0o600 });
    return generated;
  }
}

const JWT_SECRET = resolveJwtSecret();
const TOKEN_TTL = "30d";

// The desktop app tracks OS activity for whichever user is currently signed
// in on this machine. There is only ever one active session at a time, so
// we keep it as simple in-memory state rather than a real multi-tenant
// session store.
let activeUserId: string | null = null;
export function getActiveUserId() {
  return activeUserId;
}
export function setActiveUserId(userId: string | null) {
  activeUserId = userId;
}

export interface AuthedRequest extends Request {
  userId?: string;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { userId: string };
    req.userId = payload.userId;
    // Any authenticated request marks this user as the one currently using
    // the app, which is what the OS activity tracker attributes time to.
    setActiveUserId(payload.userId);
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired session" });
  }
}

function issueToken(userId: string) {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: TOKEN_TTL });
}

function serializeUser(user: any) {
  return {
    id: String(user._id),
    name: user.name,
    profession: user.profession,
    email: user.email,
    onboarded: user.onboarded,
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isNonEmptyString(value: unknown, maxLen = 200): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maxLen;
}

// Simple in-memory lockout, mirroring the file's existing single-process
// session-state approach — this is a local, loopback-only desktop app, not
// a multi-instance service, so there's no need for a shared/persistent
// store to make this effective.
const MAX_LOGIN_ATTEMPTS = 10;
const LOGIN_LOCKOUT_WINDOW_MS = 15 * 60 * 1000;
const failedLoginAttempts = new Map<string, { count: number; windowStart: number }>();

function isLockedOut(email: string): boolean {
  const entry = failedLoginAttempts.get(email);
  if (!entry) return false;
  if (Date.now() - entry.windowStart > LOGIN_LOCKOUT_WINDOW_MS) {
    failedLoginAttempts.delete(email);
    return false;
  }
  return entry.count >= MAX_LOGIN_ATTEMPTS;
}

function recordFailedLogin(email: string) {
  const entry = failedLoginAttempts.get(email);
  if (!entry || Date.now() - entry.windowStart > LOGIN_LOCKOUT_WINDOW_MS) {
    failedLoginAttempts.set(email, { count: 1, windowStart: Date.now() });
  } else {
    entry.count += 1;
  }
}

export const authRouter = Router();

authRouter.post("/register", async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body || {};
    if (!isNonEmptyString(name) || !isNonEmptyString(email) || !isNonEmptyString(password, 200)) {
      return res.status(400).json({ error: "Name, email, and password are required" });
    }
    if (!EMAIL_RE.test(email.trim())) {
      return res.status(400).json({ error: "Enter a valid email address" });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await UserModel.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await UserModel.create({
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash,
    });

    const token = issueToken(String(user._id));
    setActiveUserId(String(user._id));
    res.json({ token, user: serializeUser(user) });
  } catch (error: any) {
    console.error("Register error:", error);
    res.status(500).json({ error: error.message || "Failed to register" });
  }
});

authRouter.post("/login", async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body || {};
    if (!isNonEmptyString(email) || !isNonEmptyString(password, 200)) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (isLockedOut(normalizedEmail)) {
      return res.status(429).json({ error: "Too many failed attempts. Try again in a few minutes." });
    }

    const user = await UserModel.findOne({ email: normalizedEmail });
    if (!user) {
      recordFailedLogin(normalizedEmail);
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      recordFailedLogin(normalizedEmail);
      return res.status(401).json({ error: "Invalid email or password" });
    }

    failedLoginAttempts.delete(normalizedEmail);
    const token = issueToken(String(user._id));
    setActiveUserId(String(user._id));
    res.json({ token, user: serializeUser(user) });
  } catch (error: any) {
    console.error("Login error:", error);
    res.status(500).json({ error: error.message || "Failed to log in" });
  }
});

authRouter.post("/logout", requireAuth, async (_req: AuthedRequest, res: Response) => {
  setActiveUserId(null);
  res.json({ ok: true });
});

authRouter.get("/me", requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = await UserModel.findById(req.userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json({ user: serializeUser(user) });
  } catch (error: any) {
    console.error("Fetch profile error:", error);
    res.status(500).json({ error: error.message || "Failed to load profile" });
  }
});

authRouter.patch("/profile", requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const { name, profession } = req.body || {};
    const user = await UserModel.findById(req.userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    if (isNonEmptyString(name, 100)) {
      user.name = name.trim();
    }
    if (typeof profession === "string" && profession.length <= 100) {
      user.profession = profession.trim();
    }
    user.onboarded = true;
    await user.save();
    res.json({ user: serializeUser(user) });
  } catch (error: any) {
    console.error("Update profile error:", error);
    res.status(500).json({ error: error.message || "Failed to update profile" });
  }
});
