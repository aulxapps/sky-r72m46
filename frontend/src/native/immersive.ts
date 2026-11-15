import { Capacitor } from '@capacitor/core';
import { StatusBar } from '@capacitor/status-bar';
import { KeepAwake } from '@capacitor-community/keep-awake';
import { ScreenOrientation } from '@capacitor/screen-orientation';

function isNative() {
  return Capacitor.isNativePlatform();
}

/** Full-screen landscape cockpit: hide the status bar, stay awake, lock landscape. */
export async function enterFlightImmersive(): Promise<void> {
  if (!isNative()) return;
  try { await StatusBar.hide(); } catch { /* */ }
  try { await KeepAwake.keepAwake(); } catch { /* */ }
  try { await ScreenOrientation.lock({ orientation: 'landscape' }); } catch { /* */ }
}

/** Restore normal UI when leaving a flight. */
export async function exitFlightImmersive(): Promise<void> {
  if (!isNative()) return;
  try { await StatusBar.show(); } catch { /* */ }
  try { await KeepAwake.allowSleep(); } catch { /* */ }
  try { await ScreenOrientation.unlock(); } catch { /* */ }
}
