export type PaletteId = "teal" | "ocean" | "indigo" | "terra" | "plum";

export type PaletteColors = {
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  line: string;
  brand: string;
  soft: string;
  deep: string;
  expense: string;
  sun: string;
  w1: string;
  w2: string;
  w3: string;
  tint: string;
  side: string;
  accent2: string;
  accent2Soft: string;
  income: string;
  needs: string;
  wants: string;
  savings: string;
};

type PaletteDefinition = {
  names: { lo: string; en: string };
  light: PaletteColors;
  dark: Partial<PaletteColors>;
};

export const DEFAULT_PALETTE: PaletteId = "terra";

const makePalette = (
  names: PaletteDefinition["names"],
  light: PaletteColors,
  dark: Partial<PaletteColors>
) => ({ names, light, dark });

export const PALETTES = {
  teal: makePalette(
    { lo: "ຂຽວມໍລະກົດ", en: "Teal (current)" },
    {
      bg: "#F3F6F4",
      surface: "#FFFFFF",
      ink: "#12302D",
      muted: "#5F7773",
      line: "#DDE6E2",
      brand: "#1F8A70",
      soft: "#DDF1EA",
      deep: "#0F3D3A",
      expense: "#D8604C",
      sun: "#E3A72F",
      w1: "#14524C",
      w2: "#1B6B61",
      w3: "#1F8A70",
      tint: "#F5F8F6",
      side: "#0F3D3A",
      accent2: "#E3A72F",
      accent2Soft: "#FBF0D5",
      income: "#1F8A70",
      needs: "#2C6E9B",
      wants: "#E3A72F",
      savings: "#1F8A70",
    },
    {
      bg: "#0B1B19",
      surface: "#122624",
      ink: "#E4F0EC",
      muted: "#8DA8A2",
      line: "#21403C",
      soft: "#17413A",
      tint: "#0E201E",
      side: "#08201E",
      accent2Soft: "#3A2F12",
    }
  ),
  ocean: makePalette(
    { lo: "ຟ້າໄພວານໃຈ", en: "Ocean blue" },
    {
      bg: "#F2F6FA",
      surface: "#FFFFFF",
      ink: "#0F2638",
      muted: "#5B7287",
      line: "#DAE4EE",
      brand: "#2C6E9B",
      soft: "#DCEAF5",
      deep: "#0E2F4A",
      expense: "#D8604C",
      sun: "#F0B43C",
      w1: "#14405F",
      w2: "#1D5A82",
      w3: "#2C6E9B",
      tint: "#F5F8FB",
      side: "#0E2F4A",
      accent2: "#F0B43C",
      accent2Soft: "#FCF1D8",
      income: "#1F8A70",
      needs: "#6B7FD7",
      wants: "#E3A72F",
      savings: "#1F8A70",
    },
    {
      bg: "#0A1824",
      surface: "#11283A",
      ink: "#E3EEF6",
      muted: "#8CA7BC",
      line: "#203F57",
      soft: "#17384F",
      tint: "#0D2132",
      side: "#081A2A",
      accent2Soft: "#3A2F12",
    }
  ),
  indigo: makePalette(
    { lo: "ຄາມ + ທອງ", en: "Indigo & gold" },
    {
      bg: "#F4F5FB",
      surface: "#FFFFFF",
      ink: "#1A1F45",
      muted: "#666C93",
      line: "#E0E2F0",
      brand: "#4A56C9",
      soft: "#E3E6FA",
      deep: "#1E2352",
      expense: "#D8604C",
      sun: "#E3A72F",
      w1: "#2B326F",
      w2: "#3A43A0",
      w3: "#4A56C9",
      tint: "#F7F8FC",
      side: "#1E2352",
      accent2: "#E3A72F",
      accent2Soft: "#FBF0D5",
      income: "#1F8A70",
      needs: "#2C6E9B",
      wants: "#E3A72F",
      savings: "#1F8A70",
    },
    {
      bg: "#0D1030",
      surface: "#151A44",
      ink: "#E6E8F8",
      muted: "#9298C4",
      line: "#262C66",
      soft: "#1F2660",
      tint: "#11153A",
      side: "#0A0D2A",
      accent2Soft: "#3A2F12",
    }
  ),
  terra: makePalette(
    { lo: "ດິນແດງອົບອຸ່ນ", en: "Warm terracotta" },
    {
      bg: "#FAF5F0",
      surface: "#FFFFFF",
      ink: "#34211A",
      muted: "#7D6558",
      line: "#EADFD5",
      brand: "#B8602F",
      soft: "#F6E4D6",
      deep: "#3B2316",
      expense: "#C93C3C",
      sun: "#E3A72F",
      w1: "#5A3420",
      w2: "#8A4A28",
      w3: "#B8602F",
      tint: "#FCF8F4",
      side: "#3B2316",
      accent2: "#E3A72F",
      accent2Soft: "#FBF0D5",
      income: "#3F8F5F",
      needs: "#2C6E9B",
      wants: "#E3A72F",
      savings: "#3F8F5F",
    },
    {
      bg: "#1A100B",
      surface: "#2A1A12",
      ink: "#F4E8DF",
      muted: "#BFA394",
      line: "#4A2F22",
      soft: "#3E2518",
      tint: "#22150F",
      side: "#140B07",
      accent2Soft: "#3A2F12",
    }
  ),
  plum: makePalette(
    { lo: "ມ່ວງສະຫງົບ", en: "Calm plum" },
    {
      bg: "#F6F3FB",
      surface: "#FFFFFF",
      ink: "#251A40",
      muted: "#6F6590",
      line: "#E4DDF0",
      brand: "#7A56C9",
      soft: "#E9E1F7",
      deep: "#2B1B52",
      expense: "#D8604C",
      sun: "#E3A72F",
      w1: "#43297A",
      w2: "#5B3FA3",
      w3: "#7A56C9",
      tint: "#F8F6FC",
      side: "#2B1B52",
      accent2: "#E3A72F",
      accent2Soft: "#FBF0D5",
      income: "#1F8A70",
      needs: "#2C6E9B",
      wants: "#E3A72F",
      savings: "#1F8A70",
    },
    {
      bg: "#130D22",
      surface: "#1D1535",
      ink: "#EEE8FA",
      muted: "#A597C8",
      line: "#33264F",
      soft: "#2C1F4F",
      tint: "#181129",
      side: "#0F0A1C",
      accent2Soft: "#3A2F12",
    }
  ),
} as const satisfies Record<PaletteId, PaletteDefinition>;

export function isPaletteId(value: string | null): value is PaletteId {
  return value !== null && Object.prototype.hasOwnProperty.call(PALETTES, value);
}

export function resolvePaletteColors(id: PaletteId, isDark: boolean): PaletteColors {
  return { ...PALETTES[id].light, ...(isDark ? PALETTES[id].dark : {}) };
}

const tokenName = (key: string) =>
  `--p-${key.replace(/([A-Z])/g, "-$1").toLowerCase()}`;

export function getPaletteCssVariables(
  id: PaletteId,
  isDark: boolean
): Record<string, string> {
  const colors = resolvePaletteColors(id, isDark);
  const vars: Record<string, string> = { "--p-brand-foreground": "#FFFFFF" };
  Object.entries(colors).forEach(([key, value]) => {
    vars[tokenName(key)] = value;
  });
  return vars;
}

/**
 * Gives the bar of the browser on a phone the color of the page. The script below does the same before React starts.
 * It is the only `theme-color`: do not set one in the `viewport` of a layout. React takes an element with the same color
 * for its own then, and removes it when another page opens.
 */
function setBrowserBarColor(color: string): void {
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.append(meta);
  }
  meta.content = color;
}

export function applyPalette(id: PaletteId, isDark: boolean): void {
  const root = document.documentElement;
  const colors = resolvePaletteColors(id, isDark);
  root.dataset.palette = id;
  Object.entries(colors).forEach(([key, value]) =>
    root.style.setProperty(tokenName(key), value)
  );
  root.style.setProperty("--p-brand-foreground", "#FFFFFF");
  setBrowserBarColor(colors.bg);
}

export function readCookiePalette(): PaletteId | null {
  if (typeof document === "undefined") return null;
  try {
    const match = document.cookie.match(/(?:^|;\s*)palette=([^;]+)/);
    const value = match?.[1] ? decodeURIComponent(match[1]) : null;
    return isPaletteId(value) ? value : null;
  } catch {
    return null;
  }
}

export function readSavedPalette(): PaletteId {
  const cookiePalette = readCookiePalette();
  if (cookiePalette) return cookiePalette;
  try {
    const value = window.localStorage.getItem("palette");
    return isPaletteId(value) ? value : DEFAULT_PALETTE;
  } catch {
    return DEFAULT_PALETTE;
  }
}

export function createPaletteBootstrapScript(): string {
  return `(function(){try{var r=document.documentElement,p=${JSON.stringify(PALETTES)},cm=document.cookie.match(/(?:^|;\\s*)palette=([^;]+)/),cid=cm&&cm[1]?decodeURIComponent(cm[1]):null,id=p[cid]?cid:localStorage.getItem("palette"),t=localStorage.getItem("mode");if(!p[id])id="${DEFAULT_PALETTE}";var d=t==="light"?false:t==="system"?matchMedia("(prefers-color-scheme: dark)").matches:true,c=Object.assign({},p[id].light,d?p[id].dark:{});r.dataset.palette=id;r.classList.toggle("dark",d);r.classList.toggle("light",!d);Object.keys(c).forEach(function(k){r.style.setProperty("--p-"+k.replace(/([A-Z])/g,"-$1").toLowerCase(),c[k])});r.style.setProperty("--p-brand-foreground","#FFFFFF");var m=document.querySelector('meta[name="theme-color"]')||document.createElement("meta");m.name="theme-color";m.content=c.bg;document.head.append(m)}catch(e){}})();`;
}