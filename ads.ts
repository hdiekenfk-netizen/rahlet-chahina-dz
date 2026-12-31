/**
 * Google AdMob Integration for Capacitor (@capacitor-community/admob)
 * App Name: رحلة الشاحنة الذكية (Smart Truck Manager DZ)
 */

import { AdMob } from '@capacitor-community/admob';

// Set to true when deploying the final APK for production real ads
export const USE_REAL_ADS = false;

// AdMob IDs
const REAL_APP_ID = 'ca-app-pub-2889339574462585~9143098350';
const REAL_APP_OPEN_ID = 'ca-app-pub-2889339574462585/5918169211';

// Google Test IDs for safe sandbox testing
const TEST_APP_OPEN_ID = 'ca-app-pub-3940256099942544/1033173712';

const LAST_AD_TIME_KEY = 'smart_truck_last_startup_ad_timestamp';
const COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes

// Check if running inside Capacitor native environment (Android/iOS)
const isNativePlatform = (): boolean => {
  try {
    const win = window as any;
    return Boolean(win.Capacitor && win.Capacitor.isNativePlatform && win.Capacitor.isNativePlatform());
  } catch {
    return false;
  }
};

/**
 * Initialize AdMob SDK
 */
export async function initAds(): Promise<void> {
  if (!isNativePlatform()) {
    console.log('AdMob: Running in browser environment. Skipping AdMob initialization.');
    return;
  }

  try {
    await AdMob.initialize();
    console.log('AdMob initialized successfully.');
  } catch (error) {
    console.error('AdMob initialization error:', error);
  }
}

/**
 * Show App Open Ad at startup with 10-minute cooldown
 */
export async function showStartupAd(): Promise<void> {
  if (!isNativePlatform()) {
    console.log('AdMob: Browser environment detected. App Open Ad bypassed.');
    return;
  }

  // Check 10-minute cooldown via localStorage
  try {
    const lastTimeStr = localStorage.getItem(LAST_AD_TIME_KEY);
    const now = Date.now();
    if (lastTimeStr) {
      const lastTime = parseInt(lastTimeStr, 10);
      if (now - lastTime < COOLDOWN_MS) {
        console.log('AdMob: App Open Ad skipped due to 10-minute cooldown rule.');
        return;
      }
    }

    const adId = USE_REAL_ADS ? REAL_APP_OPEN_ID : TEST_APP_OPEN_ID;

    if (typeof (AdMob as any).prepareAppOpenAd === 'function') {
      await (AdMob as any).prepareAppOpenAd({ adId, autoShow: true });
    } else {
      await AdMob.prepareInterstitial({ adId, isTesting: !USE_REAL_ADS });
      await AdMob.showInterstitial();
    }

    // Update last shown timestamp
    localStorage.setItem(LAST_AD_TIME_KEY, now.toString());
    console.log('AdMob: Startup Ad displayed successfully.');
  } catch (error) {
    console.error('AdMob: Failed to show startup ad:', error);
  }
}

// Automatically invoke on module load if native platform
if (isNativePlatform()) {
  initAds().then(() => {
    setTimeout(() => {
      showStartupAd();
    }, 1500);
  });
}
