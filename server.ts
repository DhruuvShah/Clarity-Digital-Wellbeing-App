import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { connectMongo, isMongoConnected } from "./server/db.js";
import { authRouter } from "./server/auth.js";
import { usageRouter } from "./server/usage.js";
import { extensionRouter } from "./server/extension.js";
import { startActivityTracker } from "./server/tracker.js";
import { startNetworkTracker } from "./server/networkTracker.js";

// In dev, tsx runs this file straight from the project root, so the default
// process.cwd()-relative lookup finds .env there. In the packaged app,
// server.cjs runs from inside resources/app.asar/dist, and process.cwd()
// points at the app's install directory instead — so .env (bundled one
// level up from this file, see package.json's build.files) has to be
// located explicitly relative to this file rather than the cwd.
if (process.env.NODE_ENV === "production") {
  dotenv.config({ path: path.join(__dirname, "..", ".env") });
} else {
  dotenv.config();
}

async function startServer() {
  await connectMongo();

  const app = express();
  const fallbackPort = Number(process.env.PORT || 3000);

  app.use(express.json());

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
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
  // The extension is a passive background reporter, not something a user
  // is staring at waiting for a response — a DB hiccup should just be a
  // silent no-op for it rather than a surfaced error.
  app.use("/api/extension", (req, res, next) => {
    if (!isMongoConnected()) {
      return res.status(204).end();
    }
    next();
  });

  // The Clarity browser extension runs as a chrome-extension:// origin,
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

  app.post("/api/gemini/summary", async (req, res) => {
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
    app.use(express.static(distPath));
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
