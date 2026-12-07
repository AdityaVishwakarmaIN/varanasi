/**
 * Dependency-free device classification, replacing `react-device-detect`.
 *
 * Mirrors react-device-detect@2.2.3 (which wraps ua-parser-js@1.0.x):
 * - `isMobileOnly` = UA device type is "mobile"
 * - `isTablet`     = UA device type is "tablet", or an iPadOS 13+ iPad
 * - `isMobile`     = UA device type is "mobile" or "tablet", or an iPadOS 13+ iPad
 *
 * Like the library, the exported flags are evaluated once at module load from
 * `window.navigator`; during SSR (no `window`) all three are false.
 *
 * Only the ua-parser-js device rules that decide mobile/tablet/desktop for the
 * browsers this game targets are kept (Samsung, Apple, Kindle/Fire, the generic
 * Android/"Mobile"/"Tablet" rules). First matching rule wins, as in ua-parser-js.
 */

export type DeviceType = 'mobile' | 'tablet' | undefined;

/** The subset of `Navigator` the classification reads. */
export interface DeviceNavigator {
  userAgent?: string;
  platform?: string;
  maxTouchPoints?: number;
  /** iOS-only (Safari home-screen mode); its presence identifies iPadOS on a Mac UA. */
  standalone?: unknown;
  userAgentData?: { mobile?: boolean };
}

export interface DeviceFlags {
  isMobile: boolean;
  isTablet: boolean;
  isMobileOnly: boolean;
}

const UA_MAX_LENGTH = 500;
const MACINTOSH_RULE = /(macintosh);/i;

/** Ordered [pattern, type] rules; the first match decides (undefined = desktop / unknown). */
const DEVICE_RULES: ReadonlyArray<readonly [RegExp, DeviceType]> = [
  // Samsung tablets, then phones
  [/\b(sch-i[89]0\d|shw-m380s|sm-[ptx]\w{2,4}|gt-[pn]\d{2,4}|sgh-t8[56]9|nexus 10)/i, 'tablet'],
  [/\b((?:s[cgp]h|gt|sm)-(?![lr])\w+|sc[g-]?[\d]+a?|galaxy nexus)/i, 'mobile'],
  [/samsung[- ]((?!sm-[lr])[-\w]+)/i, 'mobile'],
  [/sec-(sgh\w+)/i, 'mobile'],
  // Apple: iPhone/iPod, iPad (pre-iPadOS UA), Macintosh (desktop UA; iPadOS handled separately)
  [/(?:\/|\()(ip(?:hone|od)[\w, ]*)(?:\/|;)/i, 'mobile'],
  [/\((ipad);[-\w\),; ]+apple/i, 'tablet'],
  [/applecoremedia\/[\w\.]+ \((ipad)/i, 'tablet'],
  [/\b(ipad)\d\d?,\d\d?[;\]].+ios/i, 'tablet'],
  [MACINTOSH_RULE, undefined],
  // Amazon Kindle / Fire tablets
  [/(kindle)\/([\w\.]+)/i, 'tablet'],
  [/(kf[a-z]{2}wi|aeo(?!bc)\w\w)( bui|\))/i, 'tablet'],
  // Generic Android phones / tablets from unidentified vendors
  [/droid .+?; ([^;]+?)(?: bui|; wv\)|\) applew).+? mobile safari/i, 'mobile'],
  [/droid .+?; ([^;]+?)(?: bui|\) applew).+?(?! mobile) safari/i, 'tablet'],
  // Unidentifiable tablet / mobile tokens (e.g. Firefox for Android "Tablet;" / "Mobile;")
  [/\b((tablet|tab)[;\/]|focus\/\d(?!.+mobile))/i, 'tablet'],
  [/(phone|mobile(?:[;\/]| [ \w\/\.]*safari)|pda(?=.+windows ce))/i, 'mobile'],
  [/droid .+?; ([\w\. -]+)( bui|\))/i, undefined],
];

/** ua-parser-js `getDevice().type` for the given navigator. */
export function getDeviceType(nav: DeviceNavigator | undefined): DeviceType {
  const rawUa = nav?.userAgent || '';
  const ua = rawUa.length > UA_MAX_LENGTH ? rawUa.slice(0, UA_MAX_LENGTH) : rawUa;
  const isSelfNav = !!nav && nav.userAgent == rawUa;

  let type: DeviceType;
  let isMacintosh = false;
  for (const [pattern, ruleType] of DEVICE_RULES) {
    const match = pattern.exec(ua);
    if (match) {
      type = ruleType;
      // ua-parser-js compares the captured model case-sensitively.
      isMacintosh = pattern === MACINTOSH_RULE && match[1] === 'Macintosh';
      break;
    }
  }

  if (isSelfNav && !type && nav?.userAgentData?.mobile) {
    type = 'mobile';
  }
  // iPadOS 13+: Mac UA but iOS-only `standalone` and multi-touch.
  if (
    isSelfNav &&
    isMacintosh &&
    typeof nav?.standalone !== 'undefined' &&
    nav.maxTouchPoints &&
    nav.maxTouchPoints > 2
  ) {
    type = 'tablet';
  }
  return type;
}

/** react-device-detect `getIPad13()`: iPad platform, or a touch-capable "MacIntel" (iPadOS 13+). */
export function isIPad13(nav: DeviceNavigator | undefined, hasMSStream = false): boolean {
  if (!nav || !nav.platform) return false;
  return (
    nav.platform.indexOf('iPad') !== -1 ||
    (nav.platform === 'MacIntel' && (nav.maxTouchPoints ?? 0) > 1 && !hasMSStream)
  );
}

/** Classifies a navigator the way react-device-detect does; `undefined` = SSR (all false). */
export function detectDevice(nav: DeviceNavigator | undefined, hasMSStream = false): DeviceFlags {
  const type = getDeviceType(nav);
  const iPad13 = isIPad13(nav, hasMSStream);
  return {
    isMobile: type === 'mobile' || type === 'tablet' || iPad13,
    isTablet: type === 'tablet' || iPad13,
    isMobileOnly: type === 'mobile',
  };
}

function getBrowserNavigator(): DeviceNavigator | undefined {
  return typeof window !== 'undefined' && window.navigator ? window.navigator : undefined;
}

const flags = detectDevice(
  getBrowserNavigator(),
  typeof window !== 'undefined' && !!(window as unknown as { MSStream?: unknown }).MSStream,
);

export const isMobile = flags.isMobile;
export const isTablet = flags.isTablet;
export const isMobileOnly = flags.isMobileOnly;
