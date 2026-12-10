"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
    ArrowLeft,
    BarChart3,
    BookOpen,
    LayoutDashboard,
    Moon,
    Music2,
    Sun,
    Target,
    Wallet,
} from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import { useTheme } from "@/components/theme/theme-provider"

type Language = "lo" | "en"

const LOCALE_COOKIE_MAX_AGE = 365 * 24 * 60 * 60

const copy = {
    lo: {
        title: "ບໍ່ພົບໜ້ານີ້",
        desc: "ໜ້າທີ່ທ່ານຊອກຫາບໍ່ມີ, ຖືກຍ້າຍ ຫຼື ລິ້ງບໍ່ຖືກຕ້ອງ.",
        home: "ກັບໄປໜ້າຫຼັກ",
        back: "ຍ້ອນກັບ",
        quickLinks: "ໄປຢ່າງໄວ",
        pageTitle: "MyLife OS · 404",
        themeLabel: "ປ່ຽນຮູບແບບສີ",
        languageLabel: "ພາສາ",
    },
    en: {
        title: "Page not found",
        desc: "The page you’re looking for doesn’t exist, was moved, or the link is wrong.",
        home: "Back to dashboard",
        back: "Go back",
        quickLinks: "Quick links",
        pageTitle: "MyLife OS · 404",
        themeLabel: "Toggle theme",
        languageLabel: "Language",
    },
} satisfies Record<Language, Record<string, string>>

const QUICK_LINKS = [
    {
        href: "/personal-growth/goals",
        Icon: Target,
        label: { lo: "ເປົ້າໝາຍ", en: "Goals" },
    },
    {
        href: "/daily-life/journal",
        Icon: BookOpen,
        label: { lo: "ບັນທຶກປະຈຳວັນ", en: "Journal" },
    },
    {
        href: "/music/songs",
        Icon: Music2,
        label: { lo: "ເພງຂອງຂ້ອຍ", en: "My Songs" },
    },
    {
        href: "/finance/transactions",
        Icon: Wallet,
        label: { lo: "ທຸລະກຳ", en: "Transactions" },
    },
    {
        href: "/reports",
        Icon: BarChart3,
        label: { lo: "ລາຍງານ", en: "Reports" },
    },
] as const

export default function NotFound() {
    const [mounted, setMounted] = useState(false)
    const pathname = usePathname()
    const router = useRouter()
    const { i18n } = useT("translation")
    const { theme, setTheme } = useTheme()

    useEffect(() => {
        setMounted(true)
    }, [])

    const language: Language = i18n.language?.startsWith("lo") ? "lo" : "en"
    const text = copy[language]

    const isDark =
        mounted &&
        (theme === "dark" ||
            (theme === "system" &&
                typeof window !== "undefined" &&
                window.matchMedia("(prefers-color-scheme: dark)").matches))

    const changeLanguage = async (nextLanguage: Language) => {
        await i18n.changeLanguage(nextLanguage)
        document.cookie = `NEXT_LOCALE=${nextLanguage};path=/;max-age=${LOCALE_COOKIE_MAX_AGE};SameSite=Lax`
    }

    const toggleTheme = () => {
        setTheme(isDark ? "light" : "dark")
    }

    const handleGoBack = () => {
        if (typeof window !== "undefined" && window.history.length > 1) {
            router.back()
        } else {
            router.push("/dashboard")
        }
    }

    useEffect(() => {
        document.documentElement.lang = language
        document.title = text.pageTitle
    }, [language, text.pageTitle])

    const displayPath = pathname && pathname.length > 1 ? pathname : "/page-not-found"

    return (
        <div className="min-h-screen bg-[#EEF3F0] text-[#12302D] transition-colors dark:bg-[#0A1917] dark:text-[#E4F0EC]">
            <style>{`
        @keyframes otpFloat {
          50% { transform: translateY(-8px); }
        }
        @keyframes otpSway {
          to { transform: translateX(-24px); }
        }
        .not-found-sun {
          animation: otpFloat 5s ease-in-out infinite;
        }
        .not-found-wave-a {
          animation: otpSway 6s ease-in-out infinite alternate;
        }
        .not-found-wave-b {
          animation: otpSway 8s ease-in-out infinite alternate-reverse;
        }
        @media (prefers-reduced-motion: reduce) {
          .not-found-sun,
          .not-found-wave-a,
          .not-found-wave-b {
            animation: none !important;
          }
        }
      `}</style>

            <header className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-4 sm:px-7">
                <Link
                    href="/dashboard"
                    className="mr-auto flex items-center gap-2.5 text-lg font-bold tracking-tight text-inherit no-underline"
                >
                    <svg width="34" height="34" viewBox="0 0 96 96" aria-hidden="true">
                        <defs>
                            <clipPath id="nf-logo-clip">
                                <rect width="96" height="96" rx="26" />
                            </clipPath>
                        </defs>
                        <g clipPath="url(#nf-logo-clip)">
                            <rect width="96" height="96" fill="#1B6B61" />
                            <circle cx="66" cy="31" r="9" fill="#E3A72F" />
                            <path
                                d="M0 58 C16 46 32 70 48 58 S80 46 96 58 V96 H0Z"
                                fill="#14524C"
                            />
                            <path
                                d="M0 72 C16 60 32 84 48 72 S80 60 96 72 V96 H0Z"
                                fill="#0F3D3A"
                            />
                            <path
                                d="M0 85 C16 75 32 95 48 85 S80 75 96 85 V96 H0Z"
                                fill="#1F8A70"
                            />
                        </g>
                    </svg>
                    <span>MyLife OS</span>
                </Link>

                <div
                    role="group"
                    aria-label={text.languageLabel}
                    className="inline-flex rounded-xl border border-[#DDE6E2] bg-white p-0.5 dark:border-[#21403C] dark:bg-[#112523]"
                >
                    <button
                        type="button"
                        lang="lo"
                        aria-pressed={language === "lo"}
                        onClick={() => void changeLanguage("lo")}
                        className={`h-8 min-w-12 cursor-pointer rounded-[9px] px-2.5 text-xs font-semibold transition-colors ${language === "lo"
                            ? "bg-[#1F8A70] text-white"
                            : "text-[#5F7773] hover:text-[#12302D] dark:text-[#8DA8A2] dark:hover:text-[#E4F0EC]"
                            }`}
                    >
                        ລາວ
                    </button>
                    <button
                        type="button"
                        lang="en"
                        aria-pressed={language === "en"}
                        onClick={() => void changeLanguage("en")}
                        className={`h-8 min-w-12 cursor-pointer rounded-[9px] px-2.5 text-xs font-semibold transition-colors ${language === "en"
                            ? "bg-[#1F8A70] text-white"
                            : "text-[#5F7773] hover:text-[#12302D] dark:text-[#8DA8A2] dark:hover:text-[#E4F0EC]"
                            }`}
                    >
                        EN
                    </button>
                </div>

                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={text.themeLabel}
                    onClick={toggleTheme}
                    className="size-[38px] rounded-xl border-[#DDE6E2] bg-white text-[#12302D] hover:bg-[#F5F8F6] dark:border-[#21403C] dark:bg-[#112523] dark:text-[#E4F0EC] dark:hover:bg-[#0E201E]"
                >
                    {isDark ? (
                        <Sun className="size-[18px]" aria-hidden="true" />
                    ) : (
                        <Moon className="size-[18px]" aria-hidden="true" />
                    )}
                </Button>
            </header>

            <main className="grid place-items-center px-4 pt-3 pb-12">
                <Card className="w-full max-w-[620px] overflow-hidden rounded-[28px] border-[#DDE6E2] bg-white py-0 text-center shadow-[0_12px_40px_rgba(15,61,58,0.10)] dark:border-[#21403C] dark:bg-[#112523]">
                    <div className="relative h-[210px] bg-[#1B6B61]">
                        <svg
                            viewBox="0 0 620 210"
                            preserveAspectRatio="xMidYMax slice"
                            aria-hidden="true"
                            className="absolute inset-0 h-full w-full"
                        >
                            <g className="not-found-sun">
                                <circle cx="500" cy="62" r="26" fill="#E3A72F" />
                            </g>
                            <g className="not-found-wave-a">
                                <path
                                    d="M-40 140 C40 110 110 170 190 140 S340 110 420 140 S560 170 660 140 V220 H-40Z"
                                    fill="#14524C"
                                />
                            </g>
                            <g className="not-found-wave-b">
                                <path
                                    d="M-40 165 C40 140 110 195 190 165 S340 140 420 165 S560 195 660 165 V220 H-40Z"
                                    fill="#0F3D3A"
                                />
                            </g>
                            <path
                                d="M-40 190 C40 175 110 210 190 190 S340 175 420 190 S560 210 660 190 V220 H-40Z"
                                fill="#1F8A70"
                            />
                        </svg>
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 top-11 text-7xl leading-none font-bold tracking-[6px] text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.25)] sm:top-[34px] sm:text-[92px]"
                        >
                            404
                        </div>
                    </div>

                    <CardContent className="px-5 pt-6 pb-7 sm:px-7 sm:pt-7 sm:pb-[30px]">
                        <h1 className="text-2xl leading-[1.3] font-semibold sm:text-[26px]">
                            {text.title}
                        </h1>
                        <p className="mx-auto mt-2 max-w-[420px] text-sm leading-[1.55] text-[#5F7773] dark:text-[#8DA8A2]">
                            {text.desc}
                        </p>

                        <span className="mt-3.5 inline-block max-w-full overflow-hidden rounded-full border border-[#DDE6E2] bg-[#F5F8F6] px-3 py-1 align-top font-mono text-xs font-medium text-ellipsis whitespace-nowrap text-[#5F7773] dark:border-[#21403C] dark:bg-[#0E201E] dark:text-[#8DA8A2]">
                            {displayPath}
                        </span>

                        <div className="mt-[22px] flex flex-wrap justify-center gap-2.5">
                            <Button
                                className="h-11 flex-1 rounded-xl bg-[#1F8A70] px-5 font-semibold text-white hover:bg-[#1F8A70]/90 sm:flex-initial"
                            >
                                <Link href="/dashboard">
                                    <LayoutDashboard className="size-[18px]" aria-hidden="true" />
                                    <span>{text.home}</span>
                                </Link>
                            </Button>

                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleGoBack}
                                className="h-11 flex-1 text-nowrap rounded-xl border-[#DDE6E2] bg-white px-5 font-semibold text-[#12302D] hover:bg-[#F5F8F6] sm:flex-initial dark:border-[#21403C] dark:bg-[#112523] dark:text-[#E4F0EC] dark:hover:bg-[#0E201E]"
                            >
                                <ArrowLeft className="size-[18px]" aria-hidden="true" />
                                <span>{text.back}</span>
                            </Button>
                        </div>

                        <div className="mt-[26px] border-t border-[#DDE6E2] pt-5 dark:border-[#21403C]">
                            <small className="mb-2.5 block text-xs text-[#5F7773] dark:text-[#8DA8A2]">
                                {text.quickLinks}
                            </small>
                            <nav
                                aria-label="Shortcuts"
                                className="flex flex-wrap justify-center gap-2"
                            >
                                {QUICK_LINKS.map(({ href, Icon, label }) => (
                                    <Link
                                        key={href}
                                        href={href}
                                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#DDF1EA] px-3.5 text-sm font-semibold text-[#1F8A70] no-underline transition-colors hover:bg-[#1F8A70] hover:text-white dark:bg-[#17413A]"
                                    >
                                        <Icon className="size-[15px]" aria-hidden="true" />
                                        <span>{label[language]}</span>
                                    </Link>
                                ))}
                            </nav>
                        </div>
                    </CardContent>
                </Card>
            </main>
        </div>
    )
}