import { execFile } from "node:child_process";

// Extracts the real icon Windows itself associates with an .exe, via .NET's
// System.Drawing (available to any process, no admin rights, no native
// Node addon — same low-risk approach as the trackers). Each exe's icon is
// extracted once and cached in memory for the life of the process, since
// spawning PowerShell + rasterizing an icon is relatively slow (a few
// hundred ms) and an app's icon never changes between polling ticks.
const iconCache = new Map<string, Promise<string>>();

function extractIcon(exePath: string): Promise<string> {
  return new Promise((resolve) => {
    const escapedPath = exePath.replace(/'/g, "''");
    const script = `
Add-Type -AssemblyName System.Drawing
try {
  $icon = [System.Drawing.Icon]::ExtractAssociatedIcon('${escapedPath}')
  if ($icon) {
    $bitmap = $icon.ToBitmap()
    $ms = New-Object System.IO.MemoryStream
    $bitmap.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    [Convert]::ToBase64String($ms.ToArray())
  }
} catch {}
`;
    execFile(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", script],
      { timeout: 5000, windowsHide: true, maxBuffer: 10 * 1024 * 1024 },
      (error, stdout) => {
        if (error) return resolve("");
        const base64 = stdout.trim();
        resolve(base64 ? `data:image/png;base64,${base64}` : "");
      }
    );
  });
}

export function getIconDataUri(exePath: string | null | undefined): Promise<string> {
  if (!exePath) return Promise.resolve("");

  let cached = iconCache.get(exePath);
  if (!cached) {
    cached = extractIcon(exePath);
    iconCache.set(exePath, cached);
    // Don't poison the cache with a failed extraction forever — let a
    // later tick retry for this exe path instead of being stuck with "".
    cached.then((result) => {
      if (!result) iconCache.delete(exePath);
    });
  }
  return cached;
}
