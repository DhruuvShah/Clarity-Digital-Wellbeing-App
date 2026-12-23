# Dayarc for Windows

Dayarc combines sampled Windows foreground time, active website time, connection activity and personal screen-time reminders.

## Install

Run [Dayarc-Setup.exe](release/Dayarc-Setup.exe) on Windows x64. This per-user NSIS installer creates Start menu and desktop shortcuts. A local build may be unsigned. For public distribution, use a trusted Windows signing certificate and verify the publisher. Windows reputation and organization policies still apply.

Create a local profile and leave Dayarc running or minimized. Closing the app stops desktop collection. Install the [companion extension](browser-extension/README.md) from [Dayarc-Extension.zip](release/Dayarc-Extension.zip). This ZIP is separate from the Windows installer.

## Data and migration

The packaged default is SQLite in the Windows user's Dayarc application data directory. Passwords are hashed. The database itself is not encrypted. The 30-day window is a display filter. Older rows remain until reset. The extension sends hostname totals to the signed-in profile via loopback. Its queue lives for the current browser session. Screen time is sampled every five seconds, connection activity every ten seconds. Idle detection uses a 60-second threshold. Website time and Windows time are independent. Response sizes exclude streams without Content-Length and are estimates.

Legacy MongoDB accounts and history are not copied to SQLite. To use an existing database, supply MONGO_DB_URI to the running process before launch, only in a trusted environment. Development and standalone server commands also load the project .env. The packaged app does not load that file. Never distribute database credentials. The optional Gemini summary requires GEMINI_API_KEY and sends the day's total and top three application names and durations only when requested. If a legacy installer containing .env was distributed, rotate those database, API and session secrets.

## Build and verify

Use Node 22.13 or newer on Windows x64 with npm. Run npm ci, then npm run build:exe. This type-checks, runs the activity integration test, packages the extension, builds the UI and server, installs the pinned Electron runtime and generates the local installer without publishing. npm run dev starts the development server. npm run build followed by npm start runs the production server alone. Default ports are 3000 through 3010 on 127.0.0.1.

## Updates

The source repository is private. Create a separate public GitHub repository named DhruuvShah/Dayarc-Releases before the first release. Only publish signed release files and metadata there. Keep the existing app ID. Older Clarity clients pointed at the private repository need a manual upgrade. Increase the version for each release. On a trusted Windows build host, configure electron-builder signing credentials (CSC_LINK and CSC_KEY_PASSWORD) and GitHub release access (GH_TOKEN) through the environment. npm run release requires signing and publishes through electron-builder. Check the release status and publish the draft when ready. Verify that latest.yml, the matching EXE and its blockmap are available from the public release. Distribute the extension ZIP separately.

The installed app checks after sign-in and every four hours. You can check manually in the sidebar. An available update downloads automatically. Select Restart to Update after it finishes. Test on a separate Windows profile with an older installed version before a rollout. An unpacked extension needs a manual reload after replacing its files.
