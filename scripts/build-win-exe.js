import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const cwd = process.cwd();
const publicDir = path.resolve(cwd, 'public');
const publicExe = path.join(publicDir, 'Clarity-Setup.exe');
const distInstallerDir = path.resolve(cwd, 'dist', 'installer');
const installerExe = path.join(distInstallerDir, 'Clarity-Setup.exe');

const shouldPublish = process.argv.includes('--publish');

function buildAndPackage(publish) {
  console.log('[Build] Compiling web production bundle...');
  execSync('npm run build', { stdio: 'inherit' });

  console.log(`[Build] Packaging Windows installer using electron-builder (NSIS)${publish ? ' and publishing to GitHub Releases' : ''}...`);
  execSync(`npx electron-builder --win nsis${publish ? ' --publish always' : ''}`, { stdio: 'inherit' });

  if (!fs.existsSync(installerExe)) {
    throw new Error(`Target installer not found at ${installerExe}`);
  }
}

function buildWindowsExecutable() {
  if (shouldPublish && !process.env.GH_TOKEN && !process.env.GITHUB_TOKEN) {
    throw new Error(
      'Publishing needs a GitHub personal access token with "repo" scope. Set it as GH_TOKEN (or GITHUB_TOKEN) before running `npm run release`.'
    );
  }

  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  // Stage 1: build a clean installer with no embedded copy of itself.
  // The "Download App" button ships Clarity-Setup.exe from public/, which
  // is itself picked up by the next build. Building on top of a stale
  // public/Clarity-Setup.exe would re-embed whatever that file already had
  // embedded in it, doubling the app's size on every single build. Never
  // publish this intermediate build — only the final one below.
  if (fs.existsSync(publicExe)) {
    fs.rmSync(publicExe);
  }
  console.log('[Build] Stage 1/2: building base installer...');
  buildAndPackage(false);
  fs.copyFileSync(installerExe, publicExe);

  // Stage 2: rebuild, this time embedding the clean base installer as the
  // in-app download payload. public/Clarity-Setup.exe is left holding that
  // clean base build (not this larger final one), so the next run of this
  // script always starts from a clean, non-recursive copy again instead of
  // compounding across builds. This is the build that ships — publish it
  // if requested.
  console.log('[Build] Stage 2/2: building final installer with download payload...');
  buildAndPackage(shouldPublish);

  const finalStats = fs.statSync(installerExe);
  const payloadStats = fs.statSync(publicExe);
  console.log(`\n[SUCCESS] Windows installer built (${(finalStats.size / (1024 * 1024)).toFixed(2)} MB):`);
  console.log(`  -> Setup Installer: ${installerExe}`);
  console.log(`  -> In-app download payload: ${publicExe} (${(payloadStats.size / (1024 * 1024)).toFixed(2)} MB)`);
  if (shouldPublish) {
    console.log(`  -> Published to GitHub Releases (electron-updater will pick this up for existing installs).`);
  }
}

buildWindowsExecutable();
