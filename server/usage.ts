import { Router, type Response } from "express";
import { DailyUsageModel } from "./db.js";
import { requireAuth, type AuthedRequest } from "./auth.js";

export const usageRouter = Router();

const HISTORY_DAYS = 30;

usageRouter.get("/history", requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const docs = await DailyUsageModel.find({ userId: req.userId })
      .sort({ fullDate: 1 })
      .limit(HISTORY_DAYS)
      .lean();

    const history = docs.map((d: any) => ({
      date: d.date,
      fullDate: d.fullDate,
      totalTimeMs: d.totalTimeMs,
      apps: d.apps || [],
      feelingLog: d.feelingLog,
    }));

    res.json({ history });
  } catch (error: any) {
    console.error("Fetch history error:", error);
    res.status(500).json({ error: error.message || "Failed to load usage history" });
  }
});

usageRouter.post("/feeling-log", requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const { dateKey, log } = req.body || {};
    if (!dateKey) {
      return res.status(400).json({ error: "dateKey is required" });
    }
    await DailyUsageModel.updateOne({ userId: req.userId, dateKey }, { $set: { feelingLog: log } });
    res.json({ ok: true });
  } catch (error: any) {
    console.error("Save feeling log error:", error);
    res.status(500).json({ error: error.message || "Failed to save feeling log" });
  }
});

usageRouter.delete("/reset", requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    await DailyUsageModel.deleteMany({ userId: req.userId });
    res.json({ ok: true });
  } catch (error: any) {
    console.error("Reset data error:", error);
    res.status(500).json({ error: error.message || "Failed to reset data" });
  }
});
