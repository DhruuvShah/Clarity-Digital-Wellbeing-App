# Takt for Chrome and Edge

## One-time setup for desktop-managed updates

Update Takt, then open Help → Open extension folder. Disable the old standalone copy after syncing. In chrome://extensions or edge://extensions enable Developer mode and select Load unpacked. Choose the installed resources/Takt-Extension folder. Leave Developer mode enabled. The desktop installer refreshes this folder on future releases. An alarm checks the local manifest every 30 seconds and requests a runtime reload once pending reports have cleared. No extension code is fetched from a remote host.

## Automatic activity tracking

Takt begins recording immediately, even before the first desktop launch. The popup shows the last 30 minutes and daily browser totals. Reports recorded before the first connection or after a detected sign-out sync to the next signed-in Takt profile. Once assigned, reports only go to their original profile. Closing Takt keeps the current profile associated with offline activity. Use separate browser profiles on shared devices. Earlier private totals remain local and are visible by date.

No mode selection or sync button is needed. Both apps must be running for delivery. The browser checks for Takt every 30 seconds and retries if the desktop is unavailable.

The worker checkpoints active time about every five seconds and on tab or window changes. Abrupt shutdown may lose the last incomplete interval. The extension stores pending daily host totals in IndexedDB, freezes report IDs before sending and deletes reports only after acknowledgment. Takt commits IDs alongside the day's totals to ignore retries. The popup's chart covers the last 30 minutes. The desktop history view covers the last 30 days.

Takt measures active HTTP(S) website time and estimates uncached response sizes from Content-Length. It ignores private windows, internal pages and the local companion. Background tabs can download data. Hostnames (without www), local dates, totals and report identifiers go to the local companion on 127.0.0.1 ports 3000–3010. No page contents, titles or full URLs are sent. Pending reports survive browser restarts and updates in the same extension installation. Uninstalling the extension or clearing its data removes local records.

The tabs, idle, storage, alarms, webRequest and HTTP(S) host permissions support those measurements and delivery. An independently extracted ZIP is a standalone developer copy and does not receive desktop updates.
