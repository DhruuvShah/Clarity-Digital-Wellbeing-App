// Clarity's local server auto-increments past 3000 if that port is taken,
// so the extension has no fixed address to talk to — it probes a small
// range and caches whichever one answers /api/health.
const CANDIDATE_PORTS = Array.from({ length: 11 }, (_, i) => 3000 + i);
let discoveredPort = null;

function getBrowserName() {
  const ua = navigator.userAgent;
  return ua.includes('Edg/') ? 'Microsoft Edge' : 'Google Chrome';
}

async function probePort(port) {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/health`, { signal: AbortSignal.timeout(800) });
    return res.ok ? port : null;
  } catch {
    return null;
  }
}

async function discoverPort() {
  if (discoveredPort && (await probePort(discoveredPort))) {
    return discoveredPort;
  }
  for (const port of CANDIDATE_PORTS) {
    const found = await probePort(port);
    if (found) {
      discoveredPort = found;
      return found;
    }
  }
  discoveredPort = null;
  return null;
}

// MV3 service workers can be killed and restarted at any time, so an
// in-memory accumulator would silently lose data. chrome.storage.session
// survives worker restarts for the lifetime of the browser session, so
// bytes observed between periodic flushes aren't lost.
async function addBytes(domain, bytes) {
  const { clarityBuffer = {} } = await chrome.storage.session.get('clarityBuffer');
  clarityBuffer[domain] = (clarityBuffer[domain] || 0) + bytes;
  await chrome.storage.session.set({ clarityBuffer });
}

chrome.webRequest.onCompleted.addListener(
  (details) => {
    let url;
    try {
      url = new URL(details.url);
    } catch {
      return;
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
    // Don't let the extension's own reports back to Clarity, or the app's
    // own local traffic, get counted as "browsing data".
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') return;

    const headers = details.responseHeaders || [];
    const lengthHeader = headers.find((h) => h.name.toLowerCase() === 'content-length');
    const bytes = lengthHeader?.value ? parseInt(lengthHeader.value, 10) : 0;
    // Requests without a Content-Length (chunked transfers, streaming
    // media, websockets) are undercounted here — a known approximation,
    // not a bug: MV3's webRequest API only exposes declared header sizes,
    // not actual bytes-on-the-wire for streamed content.
    if (bytes > 0) {
      addBytes(url.hostname, bytes).catch(() => {});
    }
  },
  { urls: ['<all_urls>'] },
  ['responseHeaders']
);

async function flush() {
  const { clarityBuffer = {} } = await chrome.storage.session.get('clarityBuffer');
  const entries = Object.entries(clarityBuffer);
  if (entries.length === 0) return;

  const port = await discoverPort();
  if (!port) return; // Clarity desktop app isn't running right now — try again next tick

  // Clear the buffer before sending: if the desktop app is closed mid-send,
  // we drop that batch rather than replaying possibly-stale byte counts
  // into a later, unrelated day.
  await chrome.storage.session.set({ clarityBuffer: {} });

  const browserName = getBrowserName();
  for (const [domain, bytes] of entries) {
    try {
      await fetch(`http://127.0.0.1:${port}/api/extension/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ browserName, domain, bytes }),
      });
    } catch {
      // Desktop app closed mid-flush — fine, this is a wellbeing
      // dashboard, not a billing system.
    }
  }
}

chrome.alarms.create('clarity-flush', { periodInMinutes: 1 });
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'clarity-flush') flush();
});
