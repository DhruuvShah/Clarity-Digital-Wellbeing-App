import { Router, type Response } from "express";
import { dateKey as localDay, changeDay, clearUsage, historyFor } from "./store.js";
import { requireAuth, type AuthedRequest } from "./auth.js";

export const usageRouter = Router();



usageRouter.get("/history", requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const docs = await historyFor(req.userId!);
    const history = docs.map((d: any) => ({
      date: d.date,
      fullDate: d.fullDate,
      totalTimeMs: d.totalTimeMs,
      hours: d.hours,
      apps: d.apps || [],
      feelingLog: d.feelingLog,
    }));

    res.json({ history });
  } catch (error: any) {
    console.error("Fetch history error:", error);
    res.status(500).json({ error: error.message || "Failed to load usage history" });
  }
});

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

usageRouter.post("/feeling-log", requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const { dateKey, log } = req.body || {};
    // dateKey feeds directly into a Mongo query filter — validating its
    // exact shape (not just truthiness) keeps a crafted object payload
    // (e.g. { "$ne": null }) from being interpreted as a query operator.
    if (typeof dateKey !== "string" || !DATE_KEY_RE.test(dateKey) || localDay(new Date(dateKey+"T12:00:00")) !== dateKey || dateKey > localDay()) {
      return res.status(400).json({ error: "A valid dateKey (YYYY-MM-DD) is required" });
    }
    if (log !== undefined && (typeof log !== "string" || log.length > 2000)) {
      return res.status(400).json({ error: "log must be a string up to 2000 characters" });
    }
    await changeDay(req.userId!, dateKey, day => { day.feelingLog = log });
    res.json({ ok: true });
  } catch (error: any) {
    console.error("Save feeling log error:", error);
    res.status(500).json({ error: error.message || "Failed to save feeling log" });
  }
});

usageRouter.delete("/reset", requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    await clearUsage(req.userId!);
    res.json({ ok: true });
  } catch (error: any) {
    console.error("Reset data error:", error);
    res.status(500).json({ error: error.message || "Failed to reset data" });
  }
});

// Clears only browser tab/domain data (e.g. after fixing what counted as a
// "site"), leaving desktop app screen time untouched.
usageRouter.delete("/reset-web-activity", requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    await clearUsage(req.userId!, true);
    res.json({ ok: true });
  } catch (error: any) {
    console.error("Reset web activity error:", error);
    res.status(500).json({ error: error.message || "Failed to reset web activity data" });
  }
});
