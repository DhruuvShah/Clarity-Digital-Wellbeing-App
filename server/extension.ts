import { Router, type Request, type Response } from "express";
import { DailyUsageModel } from "./db.js";
import { getActiveUserId } from "./auth.js";

export const extensionRouter = Router();

function todayKeyAndLabel() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const dateKey = `${y}-${m}-${d}`;
  const label = now.toLocaleDateString("en-US", { month: "short", day: "2-digit" });
  const fullDate = new Date(y, now.getMonth(), now.getDate());
  return { dateKey, label, fullDate };
}

// The Clarity browser extension has no login of its own — it's a passive
// reporter that only makes sense while its companion desktop app is running
// and signed in. Data is attributed to whichever account is currently
// active in the desktop app (the same in-memory session concept the OS
// activity tracker uses), not to a token the extension would have no way
// to safely hold.
extensionRouter.post("/track", async (req: Request, res: Response) => {
  const userId = getActiveUserId();
  if (!userId) {
    // Not an error from the extension's point of view — it just means
    // nobody is signed into the desktop app right now.
    return res.status(204).end();
  }

  const { browserName, domain, bytes, tabTitle } = req.body || {};
  if (!browserName || !domain || !bytes || bytes <= 0) {
    return res.status(400).json({ error: "browserName, domain, and a positive bytes value are required" });
  }

  // Must match the Windows process name the OS activity tracker uses as its
  // app id (see server/tracker.ts) so browser tab/data-usage reports land on
  // the same app entry as the browser's own desktop screen time, instead of
  // creating a second, disconnected "app" for the same browser.
  const BROWSER_PROCESS_IDS: Record<string, string> = {
    "Google Chrome": "chrome",
    "Microsoft Edge": "msedge",
  };
  const appId = BROWSER_PROCESS_IDS[browserName] || String(browserName).toLowerCase().replace(/\s+/g, "-");
  const { dateKey, label, fullDate } = todayKeyAndLabel();

  await DailyUsageModel.updateOne(
    { userId, dateKey },
    { $setOnInsert: { userId, dateKey, date: label, fullDate } },
    { upsert: true }
  );

  const incrementedTab = await DailyUsageModel.updateOne(
    { userId, dateKey },
    { $inc: { "apps.$[app].tabs.$[tab].dataUsageBytes": bytes } },
    { arrayFilters: [{ "app.id": appId }, { "tab.url": domain }] }
  );

  if (incrementedTab.modifiedCount > 0) {
    return res.status(204).end();
  }

  const appExists = await DailyUsageModel.exists({ userId, dateKey, "apps.id": appId });
  if (appExists) {
    await DailyUsageModel.updateOne(
      { userId, dateKey, "apps.id": appId },
      {
        $push: {
          "apps.$.tabs": {
            name: tabTitle || domain,
            url: domain,
            iconUrl: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`,
            timeSpentMs: 0,
            dataUsageBytes: bytes,
            notifications: 0,
          },
        },
      }
    );
    return res.status(204).end();
  }

  await DailyUsageModel.updateOne(
    { userId, dateKey },
    {
      $push: {
        apps: {
          id: appId,
          name: browserName,
          category: "Web Browser",
          iconUrl: "",
          timeSpentMs: 0,
          openCount: 0,
          notifications: 0,
          tabs: [
            {
              name: tabTitle || domain,
              url: domain,
              iconUrl: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`,
              timeSpentMs: 0,
              dataUsageBytes: bytes,
              notifications: 0,
            },
          ],
        },
      },
    }
  );
  res.status(204).end();
});
