import { execFile } from "node:child_process";
import { changeDay, appFor, dateKey } from "./store.js";
import { getActiveUserId } from "./auth.js";
import { getIconDataUri } from "./iconExtractor.js";

const POLL_INTERVAL_MS = 5000;
// Don't let the app track itself as "active" the whole time its own window
// has focus — that would just be noise.
const OWN_PROCESS_NAMES = new Set(["Takt", "Dayarc", "Clarity", "LockApp", "LogonUI", "electron"]);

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
  public struct LASTINPUTINFO { public uint size, time; }
  [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref LASTINPUTINFO info);
  public static bool Idle() {
    var info = new LASTINPUTINFO { size = 8 };
    return !GetLastInputInfo(ref info) || unchecked((uint)Environment.TickCount - info.time) >= 60000;
  }
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
}
"@ -ErrorAction SilentlyContinue
if ([ClarityWin32]::Idle()) { exit }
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

  const sampled = new Date();
  const key = dateKey(sampled);
  const iconUrl = await getIconDataUri(active?.exePath);
  if (getActiveUserId() !== userId) return;
  await changeDay(userId, key, day => {
    const app = appFor(day, processName);
    if (iconUrl) app.iconUrl = iconUrl;
    if (isNewFocus || !app.timeSpentMs) app.openCount++;
    app.timeSpentMs += POLL_INTERVAL_MS;
    day.totalTimeMs += POLL_INTERVAL_MS;
    day.hours ??= Array(24).fill(0);
    day.hours![sampled.getHours()] += POLL_INTERVAL_MS;
  });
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
