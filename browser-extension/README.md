# Takt for Chrome and Edge

## One-time setup for desktop-managed updates

Update Takt, then open Help → Open extension folder. Disable the old standalone copy after syncing. In chrome://extensions or edge://extensions enable Developer mode and select Load unpacked. Choose the installed resources/Takt-Extension folder. Leave Developer mode enabled. The desktop installer refreshes this folder on future releases. An alarm checks the local manifest every 30 seconds and requests a runtime reload once pending reports have cleared. No extension code is fetched from a remote host.

## Browser only

Choose Browser only in the popup. No desktop process or account is needed for this mode. The popup shows a rolling 30-minute chart and today's active time and estimated transfer size for this browser session. The mode preference is saved. Session totals clear on mode change, browser restart or extension reload. Local totals never merge into desktop accounts.

## Desktop sync

Sign in and keep Takt running or minimized. Select Connect to desktop or Sync now. Connected means the desktop session is ready. Flush pending reports before switching modes or closing the browser.

Takt measures active HTTP(S) website time and estimates uncached response sizes from Content-Length. It ignores private windows, internal pages and the local companion. Background tabs can download data. Hostnames (without www), local dates, totals and report identifiers go to the local companion on 127.0.0.1 ports 3000–3010. No page contents, titles or full URLs are sent. Pending reports survive a worker restart within the browser session. Closing the browser can discard unsent samples.

The tabs, idle, storage, alarms, webRequest and HTTP(S) host permissions support those measurements and delivery. An independently extracted ZIP is a standalone developer copy and does not receive desktop updates.
