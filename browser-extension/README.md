# Clarity Web Activity Tracker (browser extension)

Reports per-domain data usage (bytes transferred) to the local Clarity desktop app, so the Web Activity page can show real browsing data instead of just active-window time.

## How it works

- Watches completed network requests (`chrome.webRequest.onCompleted`) and sums the `Content-Length` of each response, grouped by domain.
- Every ~1 minute, sends the accumulated per-domain byte counts to Clarity's local server (auto-discovered on `127.0.0.1`, ports 3000–3010).
- Data is attributed to whichever account is currently signed into the Clarity desktop app — the extension has no login of its own.
- If the Clarity app isn't running, the extension just buffers locally (`chrome.storage.session`) and retries next minute; nothing is lost as long as the browser session stays open.

## Install (unpacked, for now — not published to the Chrome/Edge store)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Turn on **Developer mode** (top-right toggle).
3. Click **Load unpacked**.
4. Select this `browser-extension` folder.
5. Make sure Clarity is running and you're signed in — the extension's popup icon will show a green dot once it finds the app.

## Known limitations

- Requests without a `Content-Length` header (chunked transfers, most streaming audio/video, WebSockets) aren't counted — the browser doesn't expose actual bytes-on-the-wire to extensions for those, only declared header sizes.
- Only tracks while the browser itself is open; it doesn't track other browsers you haven't installed it in.
