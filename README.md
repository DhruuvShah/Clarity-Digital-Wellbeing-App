# Takt for Windows

Takt combines sampled Windows foreground time, active website time, connection activity and personal screen-time reminders.

## Install

Run [Takt-Setup.exe](release/Takt-Setup.exe) on Windows x64. This per-user NSIS installer creates Start menu and desktop shortcuts. A local build may be unsigned. For public distribution, use a trusted Windows signing certificate and verify the publisher. Windows reputation and organization policies still apply.

Create a local profile and leave Takt running or minimized. Closing the app stops desktop collection. For managed updates, use Help → Open extension folder and follow the [one-time extension setup](browser-extension/README.md). The extension records from first launch and automatically syncs when Takt opens. Unassigned activity syncs to the next signed-in desktop profile.

## Data and migration

The packaged default is SQLite in the Windows user's existing Dayarc application data directory. Passwords are hashed. The database itself is not encrypted. The 30-day window is a display filter. Older rows remain until reset. The extension sends hostname totals to the signed-in profile via loopback. The extension stores pending reports from the first launch in IndexedDB across browser restarts. Reports are removed only when acknowledged. Keep both apps open to sync. Screen time is sampled every five seconds, connection activity every ten seconds. Idle detection uses a 60-second threshold. Website time and Windows time are independent. Response sizes exclude streams without Content-Length and are estimates.

Legacy MongoDB accounts and history are not copied to SQLite. To use an existing database, supply MONGO_DB_URI to the running process before launch, only in a trusted environment. Development and standalone server commands also load the project .env. The packaged app does not load that file. Never distribute database credentials. The optional Gemini summary requires GEMINI_API_KEY and sends the day's total and top three application names and durations only when requested. If a legacy installer containing .env was distributed, rotate those database, API and session secrets.

## Typography and activity charts

Takt includes Geist and Geist Mono. The optional Profile setting for local SF fonts requires separate usage rights for Windows. Set TAKT_FONT_DIR to a folder with SF Pro and SF Mono subfolders if your local Apple Fonts directory is elsewhere. The font files stay out of the package. The hourly chart uses samples collected since version 1.3. Older days retain their original totals.

## Build and verify

Use Node 22.13 or newer on Windows x64 with npm. Run npm ci, then npm run build:exe. This type-checks, runs the activity integration test, packages the extension, builds the UI and server, installs the pinned Electron runtime and generates the local installer without publishing. npm run dev starts the development server. npm run build followed by npm start runs the production server alone. Default ports are 3000 through 3010 on 127.0.0.1.

## Updates

Updates use the public GitHub releases at https://github.com/DhruuvShah/Clarity-Digital-Wellbeing-App/releases. Dayarc 1.2.1 uses the same GitHub feed. The existing Windows installation identity, application data directory and local API service name are preserved for compatibility. Keep the existing app ID. Increase the version for each release. On a trusted Windows build host, configure electron-builder signing credentials (CSC_LINK and CSC_KEY_PASSWORD) and GitHub release access (GH_TOKEN) through the environment. npm run release requires signing and publishes through electron-builder. Check the release status and publish the draft when ready. Verify that latest.yml, the matching EXE and its blockmap are available from the public release. Publish the matching extension ZIP for independent installations. The Windows installer also bundles the extension.

The installed app checks after sign-in and every four hours. You can check manually in the top bar. An available update downloads automatically. Select Restart to Update after it finishes. Test on a separate Windows profile with an older installed version before a rollout. Bump the extension manifest together with the app version. The bundled extension watches its local version and reloads after updates.
