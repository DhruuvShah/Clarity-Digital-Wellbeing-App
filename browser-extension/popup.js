(async () => {
  const dot = document.getElementById('dot');
  const text = document.getElementById('statusText');
  const CANDIDATE_PORTS = Array.from({ length: 11 }, (_, i) => 3000 + i);

  let found = null;
  for (const port of CANDIDATE_PORTS) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/health`, { signal: AbortSignal.timeout(800) });
      if (res.ok) {
        found = port;
        break;
      }
    } catch {
      // try next port
    }
  }

  if (found) {
    dot.className = 'dot connected';
    text.textContent = `Connected (port ${found})`;
  } else {
    dot.className = 'dot disconnected';
    text.textContent = 'Clarity desktop app not running';
  }
})();
