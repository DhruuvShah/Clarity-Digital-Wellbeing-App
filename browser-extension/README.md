# Dayarc for Chrome and Edge

Extract Dayarc-Extension.zip to a permanent folder. Open chrome://extensions or edge://extensions, turn on Developer mode and select Load unpacked. Choose the folder containing manifest.json. Remove or disable the old Clarity extension.

Open Dayarc on Windows, sign in and select Sync now in the popup. Connected means the desktop session is ready. Activity is sampled only after connection. Keep Dayarc running or minimized. Repeat Load unpacked or use Reload after replacing the extension files.

Dayarc measures active HTTP(S) website time and estimates uncached response sizes from Content-Length. It ignores private windows, internal pages and the local companion. Background tabs can download data. Hostnames (without www), local dates, totals and report identifiers go to the local companion on 127.0.0.1 ports 3000–3010. No page contents, titles or full URLs are sent. Pending reports survive a worker restart within the browser session. Closing the browser can discard unsent samples.

The tabs, idle, storage, alarms, webRequest and HTTP(S) host permissions support those measurements and delivery. This unpacked extension does not update via the desktop installer.
