/* What only the phone apps do. platform.web.js answers the same questions for the website. */
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
export { deviceDb, readDevice, clearDevice } from './device.js';
export * as reminders from './reminders.js';
export const WEB = false, HERE = 'this phone', ON = 'on this phone';
export const downloads = { async save({ filename, data }) {
  const b64 = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.onerror = no; f.readAsDataURL(data); });
  const { uri } = await Filesystem.writeFile({ path: filename, data: b64, directory: Directory.Cache });
  try { await Share.share({ files: [uri] }); } catch (e) { throw /cancel/i.test(`${e?.code} ${e?.message}`) ? { code: 'declined' } : e; }
} };
export function backButton() {
  if (Capacitor.isNativePlatform()) App.addListener('backButton', ({ canGoBack }) => { const d = [...document.querySelectorAll('dialog[open]')].pop(); if (d) { if (!d.dataset.locked) d.close(); } else if (canGoBack && !/^#?(week)?$/.test(location.hash)) history.back(); else App.minimizeApp(); });
}
