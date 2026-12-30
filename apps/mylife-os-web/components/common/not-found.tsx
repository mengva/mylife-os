/* eslint-disable react-hooks/set-state-in-effect */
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
import { MyLifeOsLogo } from "@/components/common/my-life-os-logo"
import { LanguageSelect } from "@/components/language/language-select"

const NS = "errors/not-found"
const PAGE_TITLE = "MyLife OS · 404"

const QUICK_LINKS = [
    {
        href: "/personal-growth/goals",
        Icon: Target,
        label: "links.goals",
    },
    {
        href: "/daily-life/journal",
        Icon: BookOpen,
        label: "links.journal",
    },
    {
        href: "/music/songs",
        Icon: Music2,
        label: "links.songs",
    },
    {
        href: "/finance/transactions",
        Icon: Wallet,
        label: "links.transactions",
    },
    {
        href: "/reports",
        Icon: BarChart3,
        label: "links.reports",
    },
] as const

export function NotFoundPage() {
    const [mounted, setMounted] = useState(false)
    const pathname = usePathname()
    const router = useRouter()
    const { t } = useT(NS)
    const { theme, setTheme } = useTheme()

    useEffect(() => {
        setMounted(true)
    }, [])

    const isDark =
        mounted &&
        (theme === "dark" ||
            (theme === "system" &&
                typeof window !== "undefined" &&
                window.matchMedia("(prefers-color-scheme: dark)").matches))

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
        document.title = PAGE_TITLE
    }, [])

    const displayPath = pathname && pathname.length > 1 ? pathname : "/page-not-found"

    return (
        <div className="min-h-screen bg-[var(--p-bg)] text-[var(--p-ink)] transition-colors dark:bg-[var(--p-bg)] dark:text-[var(--p-ink)]">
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
                    <MyLifeOsLogo width={34} height={34} />
                    <span>MyLife OS</span>
                </Link>

                <LanguageSelect compact className="h-[38px] rounded-xl" />

                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={t("theme")}
                    onClick={toggleTheme}
                    className="size-[38px] rounded-xl border-[var(--p-line)] bg-white text-[var(--p-ink)] hover:bg-[var(--p-tint)] dark:border-[var(--p-line)] dark:bg-[#112523] dark:text-[var(--p-ink)] dark:hover:bg-[#0E201E]"
                >
                    {isDark ? (
                        <Sun className="size-[18px]" aria-hidden="true" />
                    ) : (
                        <Moon className="size-[18px]" aria-hidden="true" />
                    )}
                </Button>
            </header>

            <main className="grid place-items-center px-4 pt-3 pb-12">
                <Card className="w-full max-w-[620px] overflow-hidden rounded-[28px] border-border bg-[var(--p-surface)] py-0 text-center shadow-[0_12px_40px_rgba(15,61,58,0.10)] dark:border-[var(--p-line)] dark:bg-[var(--p-surface)]">
                    <div className="relative h-[210px] bg-[var(--p-brand)]">
                        <svg
                            viewBox="0 0 620 210"
                            preserveAspectRatio="xMidYMax slice"
                            aria-hidden="true"
                            className="absolute inset-0 h-full w-full"
                        >
                            <g className="not-found-sun">
                                <circle cx="500" cy="62" r="26" fill="var(--p-sun)" />
                            </g>
                            <g className="not-found-wave-a">
                                <path
                                    d="M-40 140 C40 110 110 170 190 140 S340 110 420 140 S560 170 660 140 V220 H-40Z"
                                    fill="var(--p-deep)"
                                />
                            </g>
                            <g className="not-found-wave-b">
                                <path
                                    d="M-40 165 C40 140 110 195 190 165 S340 140 420 165 S560 195 660 165 V220 H-40Z"
                                    fill="var(--p-deep)"
                                />
                            </g>
                            <path
                                d="M-40 190 C40 175 110 210 190 190 S340 175 420 190 S560 210 660 190 V220 H-40Z"
                                fill="var(--p-brand)"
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
                            {t("title")}
                        </h1>
                        <p className="mx-auto mt-2 max-w-[420px] text-sm leading-[1.55] text-[var(--p-muted)] dark:text-[var(--p-muted)]">
                            {t("description")}
                        </p>

                        <span className="mt-3.5 inline-block max-w-full overflow-hidden rounded-full border border-[var(--p-line)] bg-[var(--p-tint)] px-3 py-1 align-top font-mono text-xs font-medium text-ellipsis whitespace-nowrap text-[var(--p-muted)] dark:border-[var(--p-line)] dark:bg-[var(--p-tint)] dark:text-[var(--p-muted)]">
                            {displayPath}
                        </span>

                        <div className="mt-[22px] flex flex-wrap justify-center gap-2.5">
                            <Button
                                // asChild
                                className="h-11 flex-1 rounded-xl bg-[var(--p-brand)] px-5 font-semibold text-[var(--p-brand-foreground)] hover:bg-[var(--p-brand)]/90 sm:flex-initial"
                            >
                                <Link href="/dashboard" className="flex gap-x-1">
                                    <LayoutDashboard className="size-[18px]" aria-hidden="true" />
                                    <span>{t("home")}</span>
                                </Link>
                            </Button>

                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleGoBack}
                                className="h-11 flex-1 text-nowrap rounded-xl border-border px-5 font-semibold text-[var(--p-ink)] hover:bg-[var(--p-tint)] sm:flex-initial dark:border-[var(--p-line)] dark:text-[var(--p-ink)]"
                            >
                                <ArrowLeft className="size-[18px]" aria-hidden="true" />
                                <span>{t("back")}</span>
                            </Button>
                        </div>

                        <div className="mt-[26px] border-t border-border pt-5 dark:border-[var(--p-line)]">
                            <small className="mb-2.5 block text-xs text-[var(--p-muted)] dark:text-[var(--p-muted)]">
                                {t("quickLinks")}
                            </small>
                            <nav
                                aria-label={t("quickLinks")}
                                className="flex flex-wrap justify-center gap-2"
                            >
                                {QUICK_LINKS.map(({ href, Icon, label }) => (
                                    <Link
                                        key={href}
                                        href={href}
                                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--p-soft)] px-3.5 text-sm font-semibold text-[var(--p-brand-text)] no-underline transition-colors hover:bg-[var(--p-brand)] hover:text-white dark:bg-[var(--p-soft)] dark:hover:text-[var(--p-ink)]"
                                    >
                                        <Icon className="size-[15px]" aria-hidden="true" />
                                        <span>{t(label)}</span>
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