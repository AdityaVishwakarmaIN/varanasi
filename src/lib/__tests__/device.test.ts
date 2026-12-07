import { afterEach, describe, expect, it, vi } from 'vitest';
import { detectDevice, getDeviceType, type DeviceNavigator } from '@/lib/device';

const UA = {
  iPhone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  androidPhone:
    'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
  samsungPhone:
    'Mozilla/5.0 (Linux; Android 13; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
  firefoxAndroidPhone: 'Mozilla/5.0 (Android 14; Mobile; rv:121.0) Gecko/121.0 Firefox/121.0',
  androidTablet:
    'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  samsungTablet:
    'Mozilla/5.0 (Linux; Android 13; SM-X700) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  firefoxAndroidTablet: 'Mozilla/5.0 (Android 14; Tablet; rv:121.0) Gecko/121.0 Firefox/121.0',
  iPadLegacy:
    'Mozilla/5.0 (iPad; CPU OS 12_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/12.1 Mobile/15E148 Safari/604.1',
  macSafari:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
  macChrome:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  windowsChrome:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  linuxChrome:
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
};

const PHONE = { isMobile: true, isTablet: false, isMobileOnly: true };
const TABLET = { isMobile: true, isTablet: true, isMobileOnly: false };
const DESKTOP = { isMobile: false, isTablet: false, isMobileOnly: false };

describe('detectDevice', () => {
  it.each([
    ['iPhone', { userAgent: UA.iPhone, platform: 'iPhone', maxTouchPoints: 5, standalone: false }],
    ['Android phone (Chrome)', { userAgent: UA.androidPhone, platform: 'Linux armv8l', maxTouchPoints: 5 }],
    ['Samsung phone', { userAgent: UA.samsungPhone, platform: 'Linux armv8l', maxTouchPoints: 5 }],
    ['Android phone (Firefox)', { userAgent: UA.firefoxAndroidPhone, platform: 'Linux armv8l', maxTouchPoints: 5 }],
  ])('classifies %s as a phone', (_name, nav: DeviceNavigator) => {
    expect(detectDevice(nav)).toEqual(PHONE);
  });

  it.each([
    ['Android tablet (Chrome)', { userAgent: UA.androidTablet, platform: 'Linux armv8l', maxTouchPoints: 10 }],
    ['Samsung tablet', { userAgent: UA.samsungTablet, platform: 'Linux armv8l', maxTouchPoints: 10 }],
    ['Android tablet (Firefox)', { userAgent: UA.firefoxAndroidTablet, platform: 'Linux armv8l', maxTouchPoints: 10 }],
    ['iPad (pre-iPadOS UA)', { userAgent: UA.iPadLegacy, platform: 'iPad', maxTouchPoints: 5, standalone: false }],
    ['iPadOS 13+ (desktop UA + touch points)', { userAgent: UA.macSafari, platform: 'MacIntel', maxTouchPoints: 5, standalone: false }],
    ['iPadOS 13+ (desktop UA, no standalone)', { userAgent: UA.macSafari, platform: 'MacIntel', maxTouchPoints: 5 }],
  ])('classifies %s as a tablet', (_name, nav: DeviceNavigator) => {
    expect(detectDevice(nav)).toEqual(TABLET);
  });

  it.each([
    ['desktop Safari (Mac)', { userAgent: UA.macSafari, platform: 'MacIntel', maxTouchPoints: 0 }],
    ['desktop Chrome (Mac)', { userAgent: UA.macChrome, platform: 'MacIntel', maxTouchPoints: 0 }],
    ['desktop Chrome (Windows)', { userAgent: UA.windowsChrome, platform: 'Win32', maxTouchPoints: 0 }],
    ['touchscreen Windows laptop', { userAgent: UA.windowsChrome, platform: 'Win32', maxTouchPoints: 10 }],
    ['desktop Chrome (Linux)', { userAgent: UA.linuxChrome, platform: 'Linux x86_64', maxTouchPoints: 0 }],
  ])('classifies %s as desktop', (_name, nav: DeviceNavigator) => {
    expect(detectDevice(nav)).toEqual(DESKTOP);
  });

  it('treats a Chromium userAgentData.mobile hint as a phone when the UA is unrecognised', () => {
    const nav = { userAgent: UA.windowsChrome, platform: 'Win32', maxTouchPoints: 0, userAgentData: { mobile: true } };
    expect(detectDevice(nav)).toEqual(PHONE);
  });

  it('ignores the touch-Mac heuristic when window.MSStream is present', () => {
    const nav = { userAgent: UA.macSafari, platform: 'MacIntel', maxTouchPoints: 5 };
    expect(detectDevice(nav, true)).toEqual(DESKTOP);
  });

  it('returns all-false without a navigator (SSR)', () => {
    expect(detectDevice(undefined)).toEqual(DESKTOP);
    expect(getDeviceType(undefined)).toBeUndefined();
  });
});

describe('module-level flags', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('are all false when the module loads without window (SSR)', async () => {
    vi.resetModules();
    const device = await import('@/lib/device');
    expect({ isMobile: device.isMobile, isTablet: device.isTablet, isMobileOnly: device.isMobileOnly }).toEqual(DESKTOP);
  });

  it('are computed once from window.navigator at module load', async () => {
    const nav = { userAgent: UA.iPhone, platform: 'iPhone', maxTouchPoints: 5 };
    vi.stubGlobal('window', { navigator: nav });
    vi.resetModules();
    const device = await import('@/lib/device');
    expect({ isMobile: device.isMobile, isTablet: device.isTablet, isMobileOnly: device.isMobileOnly }).toEqual(PHONE);

    // Changing the navigator afterwards does not change the already-evaluated flags.
    nav.userAgent = UA.windowsChrome;
    nav.platform = 'Win32';
    expect(device.isMobileOnly).toBe(true);
  });
});
