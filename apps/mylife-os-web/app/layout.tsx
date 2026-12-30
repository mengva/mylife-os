import type { CSSProperties } from "react"
import localFont from "next/font/local"
import { Noto_Sans_Lao, Outfit } from "next/font/google"
import "@workspace/ui/globals.css"
import { LOCALES, resolveLocale } from "@workspace/shared/locale/common"
import { cookies, headers } from "next/headers"
import { I18nProvider } from "next-i18next/client"
import { AppToaster } from "@/components/common/app-toaster"
import { TranslatedUiTexts } from "@/components/common/translated-ui-texts"
import { PaletteProvider } from "@/components/theme/palette-provider"
import { ThemeProvider } from "@/components/theme/theme-provider"
import { LOCALE_COOKIE } from "@/lib/i18n/languages"
import { i18nResources } from "@/lib/i18n/resources"
import {
  createPaletteBootstrapScript,
  DEFAULT_PALETTE,
  getPaletteCssVariables,
  isPaletteId,
  PALETTES,
  type PaletteId,
} from "@/theme/palettes"
import type { Metadata, Viewport } from "next"
import { TRPCProvider } from "@/lib/trpc"
import { createRootMetadata } from "@/lib/seo/metadata"
import { NONCE_HEADER } from "@/lib/security-headers/content-security-policy"

const notoSansLao = Noto_Sans_Lao({
  subsets: ["lao", "latin"],
  variable: "--font-noto-sans-lao",
  weight: ["400", "500", "600", "700"],
})

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  weight: ["400", "500", "600", "700"],
})

const phetsarath = localFont({
  src: "../../../packages/shared/fonts/Phetsarath_OT.ttf",
  variable: "--font-phetsarath",
})

// Title template, description, Open Graph, Twitter and robots defaults (en + lo text
// from locales/<locale>/seo.json). Pages override title/description/canonical.
export function generateMetadata(): Promise<Metadata> {
  return createRootMetadata()
}

const defaultPalette = PALETTES[DEFAULT_PALETTE]

// Initial browser UI color before JS runs; ThemeSwitch updates it at runtime.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: defaultPalette.light.bg },
    {
      media: "(prefers-color-scheme: dark)",
      color: defaultPalette.dark.bg ?? defaultPalette.light.deep,
    },
  ],
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const cookieStore = await cookies()
  const nonce = (await headers()).get(NONCE_HEADER) ?? undefined
  const language = resolveLocale(cookieStore.get(LOCALE_COOKIE)?.value)
  const paletteCookie = cookieStore.get("palette")?.value ?? null
  const initialPalette: PaletteId = isPaletteId(paletteCookie)
    ? paletteCookie
    : DEFAULT_PALETTE
  const initialPaletteStyle = getPaletteCssVariables(
    initialPalette,
    true
  ) as CSSProperties

  return (
    <html
      lang={language}
      data-palette={initialPalette}
      style={initialPaletteStyle}
      className={`${notoSansLao.variable} ${outfit.variable} ${phetsarath.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* The browser hides the nonce from the page, so hydration would see a difference. */}
        <script
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: createPaletteBootstrapScript(),
          }}
        />
      </head>
      <body>
        <ThemeProvider defaultTheme="dark" storageKey="mode">
          <PaletteProvider initialPalette={initialPalette}>
            <I18nProvider
              language={language}
              // Only this language: the page would carry every text of the app four times.
              // Changing it refreshes the page data, which brings the other one (useChangeLanguage).
              resources={{ [language]: i18nResources[language] }}
              supportedLngs={[...LOCALES]}
              defaultNS="translation"
              fallbackLng="en"
            >
              <div
                id="web"
                className="fixed inset-0 h-screen w-full overflow-y-auto"
              >
                <TranslatedUiTexts>
                  <TRPCProvider>{children}</TRPCProvider>
                </TranslatedUiTexts>
              </div>
              <AppToaster />
            </I18nProvider>
          </PaletteProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
