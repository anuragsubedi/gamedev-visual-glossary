// Locate an installed Chromium-family browser and launch it headless.
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
const { env, platform } = process;
const candidates = [
  env.CHROME_PATH, env.PUPPETEER_EXECUTABLE_PATH,
  ...(platform === 'darwin' ? ['Google Chrome', 'Chromium', 'Microsoft Edge', 'Brave Browser'].map((n) => `/Applications/${n}.app/Contents/MacOS/${n}`) : []),
  ...(platform === 'win32' ? [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean)
    .flatMap((d) => [`${d}\\Google\\Chrome\\Application\\chrome.exe`, `${d}\\Microsoft\\Edge\\Application\\msedge.exe`]) : []),
  ...['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge'].map((n) => `/usr/bin/${n}`),
  '/snap/bin/chromium', '/opt/pw-browsers/chromium',
].filter(Boolean);
export async function launch() {
  const executablePath = candidates.find((p) => existsSync(p));
  if (!executablePath) {
    console.error('No Chrome, Chromium or Edge found.\nInstall one, or run:\n  npx @puppeteer/browsers install chrome@stable\nand set CHROME_PATH to the printed executable.');
    process.exit(1);
  }
  // Chrome refuses to sandbox when run as root (containers, CI).
  const args = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
  return puppeteer.launch({ executablePath, headless: true, args });
}
