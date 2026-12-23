import { execFile } from "node:child_process";
import { changeDay, appFor, dateKey } from "./store.js";
import { getActiveUserId } from "./auth.js";


const POLL_INTERVAL_MS = 10000;

// Common Windows system/background processes that would otherwise dominate
// the network-activity signal with noise unrelated to what the user is
// actually doing (Defender, search indexing, the OS's own service host,
// etc.), plus Dayarc's own process names so it doesn't track itself.
const IGNORED_PROCESS_NAMES = new Set([
  "Takt", "Dayarc", "Clarity",
  "electron",
  "svchost",
  "System",
  "Idle",
  "Registry",
  "MemCompression",
  "dwm",
  "csrss",
  "wininit",
  "winlogon",
  "services",
  "lsass",
  "smss",
  "Secure System",
  "SecurityHealthService",
  "SecurityHealthSystray",
  "MsMpEng",
  "NisSrv",
  "SearchIndexer",
  "SearchApp",
  "SearchHost",
  "ShellExperienceHost",
  "StartMenuExperienceHost",
  "RuntimeBroker",
  "backgroundTaskHost",
  "WmiPrvSE",
  "spoolsv",
  "conhost",
  "dllhost",
  "TextInputHost",
  "ctfmon",
  "audiodg",
  "explorer",
]);

// Real per-process byte counts on Windows require subscribing to ETW kernel
// network trace providers, which need administrator privileges — an OS
// security boundary, not a limitation of this approach. Get-NetTCPConnection
// needs no elevation and gives which processes currently have an
// established connection, which is enough for an "active networking time"
// signal without asking the whole app to run elevated.
const ACTIVE_CONNECTIONS_SCRIPT = `
Get-NetTCPConnection -State Established -ErrorAction SilentlyContinue |
  Select-Object -ExpandProperty OwningProcess -Unique |
  ForEach-Object {
    try {
      $p = Get-Process -Id $_ -ErrorAction Stop
      Write-Output ($p.ProcessName + '|' + $p.Path)
    } catch {}
  } |
  Sort-Object -Unique
`;

interface ActiveProcess {
  name: string;
  exePath: string | null;
}

function getActiveNetworkProcesses(): Promise<ActiveProcess[]> {
  return new Promise((resolve) => {
    execFile(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", ACTIVE_CONNECTIONS_SCRIPT],
      { timeout: 6000, windowsHide: true },
      (error, stdout) => {
        if (error) return resolve([]);
        const results: ActiveProcess[] = [];
        const seen = new Set<string>();
        for (const line of stdout.split(/\r?\n/)) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          const [name, exePath] = trimmed.split("|");
          const cleanName = name?.trim();
          if (!cleanName || IGNORED_PROCESS_NAMES.has(cleanName) || seen.has(cleanName)) continue;
          seen.add(cleanName);
          results.push({ name: cleanName, exePath: exePath?.trim() || null });
        }
        resolve(results);
      }
    );
  });
}

let tickInFlight = false;

async function tick() {
  const userId = getActiveUserId();
  if (!userId) return;

  const activeProcesses = await getActiveNetworkProcesses();
  if (activeProcesses.length === 0) return;

  if (getActiveUserId() !== userId) return;
  await changeDay(userId, dateKey(), day => {
    for (const proc of activeProcesses) {
      const app = appFor(day, proc.name);
      app.networkActiveMs = (app.networkActiveMs || 0) + POLL_INTERVAL_MS;
    }
  });
}

export function startNetworkTracker() {
  if (process.platform !== "win32") {
    console.log("[NetworkTracker] Skipping (Windows only).");
    return;
  }

  setInterval(() => {
    if (tickInFlight) return;
    tickInFlight = true;
    tick()
      .catch((err) => console.error("[NetworkTracker] Tick failed:", err))
      .finally(() => {
        tickInFlight = false;
      });
  }, POLL_INTERVAL_MS);

  console.log("[NetworkTracker] Connection-activity tracking started (no admin required).");
}
