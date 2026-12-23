import express from "express";
import path from "path";
import os from "node:os";
import { existsSync } from "node:fs";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { connectMongo, isMongoConnected } from "./db.js";
import { authRouter, requireAuth } from "./auth.js";
import { usageRouter } from "./usage.js";
import { extensionRouter } from "./extension.js";
import { startActivityTracker } from "./tracker.js";
import { startNetworkTracker } from "./networkTracker.js";

if (!process.env.CLARITY_USER_DATA_DIR) dotenv.config();

async function startServer() {
  await connectMongo();

  const app = express();
  const fallbackPort = Number(process.env.PORT || 3000);

  app.use((req, res, next) => {
    if (!['localhost','127.0.0.1'].includes(req.hostname)) return res.sendStatus(403);
    const origin = req.headers.origin;
    if (origin && origin !== 'http://' + req.headers.host &&
        !(req.path.startsWith('/api/extension/') && /^chrome-extension:\/\/[a-p]{32}$/.test(origin))) {
      return res.sendStatus(403);
    }
    next();
  });
  app.use(express.json());

  // Local, opt-in typography. Only explicitly listed faces can be requested.
  const root = process.env.TAKT_FONT_DIR || path.join('D:/', os.userInfo().username.split(' ')[0], 'Apple Fonts')
  const faces = new Map([
    ['display', 'SF Pro/SF-Pro-Display-Medium.otf'],
    ['headline', 'SF Pro/SF-Pro-Display-Semibold.otf'],
    ['body', 'SF Pro/SF-Pro-Text-Regular.otf'],
    ['medium', 'SF Pro/SF-Pro-Text-Medium.otf'],
    ['bold', 'SF Pro/SF-Pro-Text-Semibold.otf'],
    ['mono', 'SF Mono/SF-Mono-Regular.otf']
  ])
  app.get('/api/type/:face', requireAuth, (req, res) => {
    const face = faces.get(String(req.params.face))
    if (!face || !existsSync(path.join(root, face))) return res.sendStatus(404)
    res.set('Cache-Control','private, no-store').sendFile(path.resolve(root,face))
  })

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", service: "dayarc", protocol: 2, local: !process.env.MONGO_DB_URI, insights: Boolean(process.env.GEMINI_API_KEY) });
  });

  // Mongoose buffers queries indefinitely while disconnected rather than
  // rejecting them, which would otherwise leave login/register requests
  // hanging forever instead of failing visibly when the database is
  // unreachable (dropped connection, paused Atlas cluster, etc).
  app.use("/api/auth", (req, res, next) => {
    if (!isMongoConnected()) {
      return res.status(503).json({ error: "Database unavailable — check your internet connection and try again." });
    }
    next();
  });
  app.use("/api/usage", (req, res, next) => {
    if (!isMongoConnected()) {
      return res.status(503).json({ error: "Database unavailable — check your internet connection and try again." });
    }
    next();
  });
  // The Dayarc browser extension runs as a chrome-extension:// origin,
  // which the default same-origin fetch behavior would otherwise block.
  app.use("/api/extension", (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && origin.startsWith("chrome-extension://")) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    }
    if (req.method === "OPTIONS") {
      return res.status(204).end();
    }
    next();
  });

  app.use("/api/auth", authRouter);
  app.use("/api/usage", usageRouter);
  app.use("/api/extension", extensionRouter);

  app.post("/api/gemini/summary", requireAuth, async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "GEMINI_API_KEY environment variable is missing" });
      }

      const ai = new GoogleGenAI({ apiKey });
      const { prompt } = req.body;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          {
            role: "user",
            parts: [{ text: `You are an AI wellbeing assistant. Write a short, intelligent, empathetic, human-readable paragraph (max 3 sentences) summarizing this digital wellbeing progress for the day. Be encouraging but don't use overly flowery language. Keep it very concise.\n\nData: ${prompt}` }]
          }
        ]
      });

      res.json({ summary: response.text });
    } catch (error: any) {
      console.error("Gemini API Error:", error);
      res.status(500).json({ error: error.message || "Failed to generate summary" });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname);
    app.use('/assets', express.static(path.join(distPath, 'assets')));
    for (const file of ['icon.png', 'Favicon.svg']) app.get('/' + file, (_, res) => res.sendFile(path.join(distPath, file)));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const listenOnPort = async (port: number) => {
    return await new Promise<number>((resolve, reject) => {
      // Bound to loopback only — this server holds Mongo-backed personal
      // data and only ever needs to be reached by this machine's own
      // Electron renderer and the companion browser extension, never by
      // anything else on the network.
      const server = app.listen(port, "127.0.0.1", () => {
        resolve(port);
      });

      server.on("error", (error: NodeJS.ErrnoException) => {
        if (error.code === "EADDRINUSE") {
          server.close(() => reject(error));
          return;
        }

        reject(error);
      });
    });
  };

  let port = fallbackPort;
  let resolvedPort = fallbackPort;

  while (true) {
    try {
      resolvedPort = await listenOnPort(port);
      break;
    } catch (error) {
      const err = error as NodeJS.ErrnoException;
      if (err.code !== "EADDRINUSE") {
        throw error;
      }

      if (port >= fallbackPort + 10) throw error;
      port += 1;
    }
  }

  console.log(`Server running on http://localhost:${resolvedPort}`);
  startActivityTracker();
  startNetworkTracker();
  if (process.send) {
    process.send({ type: 'server-started', port: resolvedPort });
  }
  return resolvedPort;
}

startServer();
