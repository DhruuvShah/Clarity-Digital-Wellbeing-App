# Takt for Chrome and Edge

## One-time setup for desktop-managed updates

Update Takt, then open Help → Open extension folder. Disable the old standalone copy after syncing. In chrome://extensions or edge://extensions enable Developer mode and select Load unpacked. Choose the installed resources/Takt-Extension folder. Leave Developer mode enabled. The desktop installer refreshes this folder on future releases. An alarm checks the local manifest every 30 seconds and requests a runtime reload once pending reports have cleared. No extension code is fetched from a remote host.

## Browser only

Choose Browser only in the popup. No desktop process or account is needed for this mode. The popup shows a rolling 30-minute chart and a date picker for private daily totals. Active time and estimated bytes persist in this browser profile across restarts and mode changes. This mode keeps no site history and never merges its private totals into desktop accounts.

## Desktop sync

Sign in once and wait for Connected. Keep desktop sync selected when working offline. Closing Takt switches the extension to Saved offline. It resumes uploads automatically when both apps are running with the same signed-in profile. If the browser is closed, reopen it so its worker can run. A detected sign-out pauses collection. Reports belonging to other accounts wait for their owner.

The worker checkpoints active time about every five seconds and on tab or window changes. Abrupt shutdown may lose the last incomplete interval. The extension stores pending daily host totals in IndexedDB, freezes report IDs before sending and deletes reports only after acknowledgment. Takt commits IDs alongside the day's totals to ignore retries. The popup's chart covers the last 30 minutes. The desktop history view covers the last 30 days.

Takt measures active HTTP(S) website time and estimates uncached response sizes from Content-Length. It ignores private windows, internal pages and the local companion. Background tabs can download data. Hostnames (without www), local dates, totals and report identifiers go to the local companion on 127.0.0.1 ports 3000–3010. No page contents, titles or full URLs are sent. Pending reports survive browser restarts and updates in the same extension installation. Uninstalling the extension or clearing its data removes local records.

The tabs, idle, storage, alarms, webRequest and HTTP(S) host permissions support those measurements and delivery. An independently extracted ZIP is a standalone developer copy and does not receive desktop updates.
