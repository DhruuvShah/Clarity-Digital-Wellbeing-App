import { Router, type Request, type Response, type NextFunction } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { UserModel } from "./db.js";

const JWT_SECRET = process.env.JWT_SECRET || "dev-only-insecure-secret";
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

export const authRouter = Router();

authRouter.post("/register", async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ error: "Name, email, and password are required" });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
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
    if (!email?.trim() || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await UserModel.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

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
  const user = await UserModel.findById(req.userId);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }
  res.json({ user: serializeUser(user) });
});

authRouter.patch("/profile", requireAuth, async (req: AuthedRequest, res: Response) => {
  const { name, profession } = req.body || {};
  const user = await UserModel.findById(req.userId);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }
  if (typeof name === "string" && name.trim()) {
    user.name = name.trim();
  }
  if (typeof profession === "string") {
    user.profession = profession.trim();
  }
  user.onboarded = true;
  await user.save();
  res.json({ user: serializeUser(user) });
});
