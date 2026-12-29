export interface DeviceDescription {
    browser: string | null;
    system: string | null;
}

// The first match wins: almost every browser also calls itself "Chrome" and "Safari",
// and a phone also calls itself "Linux" or "Mac OS X".
const BROWSERS: [RegExp, string][] = [
    [/Edg(e|A|iOS)?\//, "Edge"],
    [/(OPR|OPiOS|OPT)\//, "Opera"],
    [/SamsungBrowser\//, "Samsung Internet"],
    [/(Firefox|FxiOS)\//, "Firefox"],
    [/(Chrome|CriOS)\//, "Chrome"],
    [/Version\/.*Safari\//, "Safari"],
];
const SYSTEMS: [RegExp, string][] = [
    [/iPhone/, "iPhone"],
    [/iPad/, "iPad"],
    [/Android/, "Android"],
    [/Windows/, "Windows"],
    [/CrOS/, "ChromeOS"],
    [/Macintosh|Mac OS X/, "Mac"],
    [/Linux/, "Linux"],
];

const firstMatch = (rules: [RegExp, string][], text: string) => rules.find(([rule]) => rule.test(text))?.[1] ?? null;

/**
 * The names of the browser and the system in a User-Agent, to show to a person. A browser can write
 * anything there: never decide something with it. An iPad says that it is a Mac.
 */
export const describeUserAgent = (userAgent: string | null): DeviceDescription => ({
    browser: firstMatch(BROWSERS, userAgent ?? ""),
    system: firstMatch(SYSTEMS, userAgent ?? ""),
});
