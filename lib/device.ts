// What this browser can do about push notifications. Client-only.
export type Device =
  // iPhone/iPad in Safari: must add to Home Screen first. iOS 26 moved Share
  // into the ••• menu, so the steps differ by Safari version.
  | "ios-safari-26"
  | "ios-safari-legacy"
  // iPhone/iPad in Chrome, Firefox, etc.
  | "ios-other-browser"
  // iOS older than 16.4, which has no web push at all.
  | "ios-too-old"
  | "supported"
  | "unsupported";

type Environment = {
  userAgent: string;
  maxTouchPoints: number;
  // Opened from the Home Screen as an app rather than in a browser tab.
  standalone: boolean;
  pushSupported: boolean;
};

function classify(env: Environment): Device {
  const ua = env.userAgent;
  const isIOS =
    /iPhone|iPad|iPod/.test(ua) ||
    // iPadOS reports itself as a Mac.
    (ua.includes("Macintosh") && env.maxTouchPoints > 1);

  if (isIOS && !env.standalone) {
    if (/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua)) return "ios-other-browser";
    // Read Safari's Version/ token, which matches the iOS version. The
    // "iPhone OS" token is frozen at 18_x on iOS 26+, so it can't be trusted.
    const match = /Version\/(\d+)(?:\.(\d+))?/.exec(ua);
    const major = Number(match?.[1] ?? 0);
    const minor = Number(match?.[2] ?? 0);
    // Web push arrived in iOS 16.4; don't walk older phones through installing.
    if (major > 0 && (major < 16 || (major === 16 && minor < 4)))
      return "ios-too-old";
    return major >= 26 ? "ios-safari-26" : "ios-safari-legacy";
  }
  if (isIOS && !env.pushSupported) return "ios-too-old";
  return env.pushSupported ? "supported" : "unsupported";
}

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in navigator && navigator.standalone === true)
  );
}

function detect(): Device {
  return classify({
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    standalone: isStandalone(),
    pushSupported:
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "Notification" in window,
  });
}

// Screens the notifications page can be forced to show with ?preview= in development.
const previewDevices: readonly Device[] = [
  "ios-safari-26",
  "ios-safari-legacy",
  "ios-other-browser",
  "ios-too-old",
  "unsupported",
];

export const Device = {
  classify,
  detect,
  isStandalone,
  previewDevices,
} as const;
