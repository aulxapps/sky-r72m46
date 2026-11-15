// One AdMob interstitial per session, at a natural break after a flight ends.
// Never shown at launch or during flight. Debug/dev builds use Google's test
// units so we never click our own live ads. The TestFlight / App Store bundle
// is built with REACT_APP_ADMOB_USE_PROD=true.
import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  AdmobConsentStatus,
  AdOptions,
} from '@capacitor-community/admob';

/** Google's official iOS interstitial test unit. */
export const TEST_INTERSTITIAL_ID = 'ca-app-pub-3940256099942544/4411468910';
/** Google's official iOS test app ID (Info.plist debug). */
export const TEST_APP_ID = 'ca-app-pub-3940256099942544~1458002511';
/** Skyverse production interstitial (publisher pub-7744663417583190). */
export const PROD_INTERSTITIAL_ID = 'ca-app-pub-7744663417583190/1836054672';
/** Skyverse production iOS app ID. */
export const PROD_APP_ID = 'ca-app-pub-7744663417583190~8312853178';

export function productionAdsEnabled(): boolean {
  return process.env.REACT_APP_ADMOB_USE_PROD === 'true';
}

export function interstitialAdUnitId(): string {
  return productionAdsEnabled() ? PROD_INTERSTITIAL_ID : TEST_INTERSTITIAL_ID;
}

let consentReady = false;
let initialized = false;
let prepared = false;
let sessionShown = false;
let preparing: Promise<void> | null = null;

function isNative() {
  return Capacitor.isNativePlatform();
}

export async function initAds(): Promise<void> {
  if (!isNative() || consentReady) return;
  try {
    let info = await AdMob.requestConsentInfo();
    if (
      info.isConsentFormAvailable &&
      info.status === AdmobConsentStatus.REQUIRED
    ) {
      info = await AdMob.showConsentForm();
    }
    try {
      const tracking = await AdMob.trackingAuthorizationStatus();
      if (tracking.status === 'notDetermined') {
        await AdMob.requestTrackingAuthorization();
      }
    } catch {
      // Older iOS or web stub — ignore.
    }
    consentReady = true;
    if (info.canRequestAds && !initialized) {
      await AdMob.initialize();
      initialized = true;
      await prepareInterstitial();
    }
  } catch (err) {
    console.warn('[skyverse ads] init skipped', err);
  }
}

async function prepareInterstitial(): Promise<void> {
  if (!initialized || prepared || preparing) return;
  preparing = (async () => {
    const options: AdOptions = {
      adId: interstitialAdUnitId(),
      isTesting: !productionAdsEnabled(),
    };
    await AdMob.prepareInterstitial(options);
    prepared = true;
  })().catch((err) => {
    prepared = false;
    console.warn('[skyverse ads] prepare failed', err);
  }).finally(() => {
    preparing = null;
  });
  return preparing;
}

/**
 * Show the session interstitial after the results card is on screen.
 * At most once per app session. Safe to call on web (no-op).
 */
export async function maybeShowFlightInterstitial(): Promise<void> {
  if (!isNative() || sessionShown) return;
  if (!consentReady) await initAds();
  if (!initialized) return;
  if (!prepared) await prepareInterstitial();
  if (!prepared) return;
  sessionShown = true;
  try {
    await AdMob.showInterstitial();
  } catch (err) {
    sessionShown = true;
    console.warn('[skyverse ads] show failed', err);
  }
}
