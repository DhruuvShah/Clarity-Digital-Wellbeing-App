import { execFile } from "node:child_process";
import { DailyUsageModel } from "./db.js";
import { getActiveUserId } from "./auth.js";
import { getIconDataUri } from "./iconExtractor.js";

const POLL_INTERVAL_MS = 5000;
// Don't let the app track itself as "active" the whole time its own window
// has focus — that would just be noise.
const OWN_PROCESS_NAMES = new Set(["Clarity", "electron"]);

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

// Queries the Win32 foreground window's owning process via a small inline
// PowerShell script. Deliberately avoids native Node addons (e.g. the
// active-win package) since those need to be rebuilt against Electron's
// exact ABI and unpacked from the asar to run at all — a native module here
// would reintroduce the exact class of packaging bug already hunted down
// elsewhere in this app.
const ACTIVE_WINDOW_SCRIPT = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class ClarityWin32 {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
}
"@ -ErrorAction SilentlyContinue
$hwnd = [ClarityWin32]::GetForegroundWindow()
if ($hwnd -eq [IntPtr]::Zero) { exit }
$procId = 0
[ClarityWin32]::GetWindowThreadProcessId($hwnd, [ref]$procId) | Out-Null
try {
  $p = Get-Process -Id $procId -ErrorAction Stop
  Write-Output ($p.ProcessName + '|' + $p.Path)
} catch {}
`;

interface ActiveProcess {
  name: string;
  exePath: string | null;
}

function getActiveProcess(): Promise<ActiveProcess | null> {
  return new Promise((resolve) => {
    execFile(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", ACTIVE_WINDOW_SCRIPT],
      { timeout: 4000, windowsHide: true },
      (error, stdout) => {
        if (error) return resolve(null);
        const line = stdout.trim();
        if (!line) return resolve(null);
        const [name, exePath] = line.split("|");
        resolve(name ? { name: name.trim(), exePath: exePath?.trim() || null } : null);
      }
    );
  });
}

let lastProcessName: string | null = null;
let tickInFlight = false;

async function tick() {
  const userId = getActiveUserId();
  if (!userId) return;

  const active = await getActiveProcess();
  const processName = active?.name || null;
  if (!processName || OWN_PROCESS_NAMES.has(processName)) {
    lastProcessName = processName;
    return;
  }

  const isNewFocus = processName !== lastProcessName;
  lastProcessName = processName;

  const { dateKey, label, fullDate } = todayKeyAndLabel();
  const appId = processName.toLowerCase();

  const incremented = await DailyUsageModel.updateOne(
    { userId, dateKey, "apps.id": appId },
    {
      $inc: {
        totalTimeMs: POLL_INTERVAL_MS,
        "apps.$.timeSpentMs": POLL_INTERVAL_MS,
        ...(isNewFocus ? { "apps.$.openCount": 1 } : {}),
      },
    }
  );

  if (incremented.matchedCount === 0) {
    const iconUrl = await getIconDataUri(active?.exePath);
    await DailyUsageModel.updateOne(
      { userId, dateKey },
      {
        $setOnInsert: { userId, dateKey, date: label, fullDate },
        $inc: { totalTimeMs: POLL_INTERVAL_MS },
        $push: {
          apps: {
            id: appId,
            name: processName,
            category: "Application",
            iconUrl,
            timeSpentMs: POLL_INTERVAL_MS,
            openCount: 1,
            notifications: 0,
          },
        },
      },
      { upsert: true }
    );
  }
}

export function startActivityTracker() {
  if (process.platform !== "win32") {
    console.log("[Tracker] Skipping OS activity tracking (Windows only).");
    return;
  }

  setInterval(() => {
    if (tickInFlight) return;
    tickInFlight = true;
    tick()
      .catch((err) => console.error("[Tracker] Tick failed:", err))
      .finally(() => {
        tickInFlight = false;
      });
  }, POLL_INTERVAL_MS);

  console.log("[Tracker] OS activity tracking started.");
}
