// Clarity's local server auto-increments past 3000 if that port is taken,
// so the extension has no fixed address to talk to — it probes a small
// range and caches whichever one answers /api/health.
const CANDIDATE_PORTS = Array.from({ length: 11 }, (_, i) => 3000 + i);
let discoveredPort = null;

function getBrowserName() {
  const ua = navigator.userAgent;
  return ua.includes('Edg/') ? 'Microsoft Edge' : 'Google Chrome';
}

// Collapses a hostname down to its registrable (eTLD+1) domain, e.g.
// "chat.openai.com" -> "openai.com", "www.youtube.com" -> "youtube.com".
// Not a full Public Suffix List implementation (that's a ~9000-entry table),
// just enough to handle the common "co.uk"-style two-part suffixes so a site
// like "bbc.co.uk" doesn't collapse to the meaningless "co.uk".
const TWO_PART_SUFFIXES = new Set(['co', 'com', 'org', 'net', 'gov', 'edu', 'ac', 'ne', 'or', 'in', 'me']);
function getRegistrableDomain(hostname) {
  const parts = hostname.split('.');
  if (parts.length <= 2) return hostname;
  const second = parts[parts.length - 2];
  return parts.slice(TWO_PART_SUFFIXES.has(second) ? -3 : -2).join('.');
}

// Which top-level site each tab currently has loaded, keyed by tabId. Every
// background request a page fires off (CDN assets, analytics beacons,
// backing APIs — e.g. claude.ai pulling from a-api.anthropic.com) shares
// this same tabId, so attributing bytes to "the site this tab last
// navigated to" rather than to each individual request's own hostname is
// what keeps the Web Activity list to sites you actually visited instead of
// every subresource domain those sites happen to talk to.
const tabTopDomain = new Map();

chrome.tabs.onRemoved.addListener((tabId) => tabTopDomain.delete(tabId));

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
    // Don't let the extension's own reports back to Clarity get counted as
    // "browsing data".
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') return;

    // Requests not tied to a visible tab (service-worker/background
    // fetches, prefetches with no tab context) have no "site you're on" to
    // attribute to.
    if (details.tabId < 0) return;

    if (details.type === 'main_frame') {
      tabTopDomain.set(details.tabId, getRegistrableDomain(url.hostname));
    }

    const site = tabTopDomain.get(details.tabId);
    if (!site) return; // haven't seen this tab navigate yet — skip rather than misattribute

    const headers = details.responseHeaders || [];
    const lengthHeader = headers.find((h) => h.name.toLowerCase() === 'content-length');
    const bytes = lengthHeader?.value ? parseInt(lengthHeader.value, 10) : 0;
    // Requests without a Content-Length (chunked transfers, streaming
    // media, websockets) are undercounted here — a known approximation,
    // not a bug: MV3's webRequest API only exposes declared header sizes,
    // not actual bytes-on-the-wire for streamed content.
    if (bytes > 0) {
      addBytes(site, bytes).catch(() => {});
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
