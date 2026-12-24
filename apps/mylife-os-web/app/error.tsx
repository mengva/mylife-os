/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import * as React from "react";
import Link from "next/link";
import {
    ChevronRight,
    LayoutDashboard,
    Moon,
    RefreshCw,
    Sun,
    Terminal,
} from "lucide-react";
import { useT } from "next-i18next/client";
import { useTheme } from "@/components/theme/theme-provider";
import { MyLifeOsLogo } from "@/components/common/my-life-os-logo";
import type { Locale } from "@workspace/shared/locale/common"

/* --------------------------------------------------------------------------
 * shadcn/ui-compatible primitives (Button, Badge, Card)
 *
 * NOTE: Tailwind arbitrary values MUST use the bracket syntax:
 *   bg-[var(--p-brand)]   ✅
 *   bg var(--p-brand)     ❌ (Tailwind ignores this, so no style is applied)
 * -------------------------------------------------------------------------- */

type ButtonVariant = "default" | "outline" | "ghost" | "secondary";
type ButtonSize = "default" | "sm" | "icon";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant;
    size?: ButtonSize;
    asChild?: boolean;
}

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
    default:
        "bg-[var(--p-brand)] text-[var(--p-brand-foreground)] hover:brightness-110 border border-transparent",
    outline:
        "bg-[var(--p-surface)] text-[var(--p-ink)] border border-[var(--p-line)] hover:bg-[var(--p-tint)]",
    ghost:
        "bg-transparent text-[var(--p-ink)] hover:bg-[var(--p-tint)]",
    secondary:
        "bg-[var(--p-soft)] text-[var(--p-brand)] hover:brightness-95",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
    default: "h-11 px-5 text-sm rounded-xl",
    sm: "h-7 px-3 text-xs rounded-full",
    icon: "h-[38px] w-[38px] rounded-xl",
};

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    (
        {
            className = "",
            variant = "default",
            size = "default",
            type = "button",
            asChild: _asChild,
            ...props
        },
        ref,
    ) => (
        <button
            ref={ref}
            type={type}
            className={`inline-flex items-center justify-center gap-2 font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--p-brand)] disabled:pointer-events-none disabled:opacity-60 cursor-pointer ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`}
            {...props}
        />
    ),
);
Button.displayName = "Button";

function Badge({
    className = "",
    children,
    ...props
}: React.HTMLAttributes<HTMLDivElement>) {
    return (
        <div
            className={`inline-flex items-center gap-2 rounded-full border border-[var(--p-line)] bg-[var(--p-tint)] py-1 pr-1.5 pl-3.5 text-[13px] text-[var(--p-muted)] ${className}`}
            {...props}
        >
            {children}
        </div>
    );
}

function Card({
    className = "",
    children,
    ...props
}: React.HTMLAttributes<HTMLElement>) {
    return (
        <section
            className={`w-full max-w-[620px] overflow-hidden rounded-[28px] bg-[var(--p-surface)] text-[var(--p-ink)] shadow-[0_12px_40px_rgba(15,61,58,0.10)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.45)] ${className}`}
            {...props}
        >
            {children}
        </section>
    );
}

/* --------------------------------------------------------------------------
 * Translations & helpers
 * -------------------------------------------------------------------------- */

type Lang = Locale;

const LOCALE_COOKIE_MAX_AGE = 365 * 24 * 60 * 60;

/** Remembers the language for the next visit (read by the server and proxy). */
function saveLanguageCookie(lang: Lang) {
    document.cookie = `NEXT_LOCALE=${lang};path=/;max-age=${LOCALE_COOKIE_MAX_AGE};SameSite=Lax`;
}

const COPY = {
    title: {
        lo: "ມີບາງຢ່າງຜິດພາດ",
        en: "Something went wrong",
    },
    description: {
        lo: "ເຊີບເວີມີບັນຫາຊົ່ວຄາວ. ຂໍ້ມູນຂອງທ່ານປອດໄພ. ກະລຸນາລອງໃໝ່ອີກຄັ້ງ.",
        en: "We hit a temporary problem on our side. Your data is safe. Please try again.",
    },
    errorIdLabel: {
        lo: "ລະຫັດຂໍ້ຜິດພາດ",
        en: "Error ID",
    },
    copy: {
        lo: "ສຳເນົາ",
        en: "Copy",
    },
    copied: {
        lo: "ສຳເນົາແລ້ວ",
        en: "Copied",
    },
    retry: {
        lo: "ລອງໃໝ່",
        en: "Try again",
    },
    retrying: {
        lo: "ກຳລັງໂຫຼດ…",
        en: "Retrying…",
    },
    dashboard: {
        lo: "ກັບໄປໜ້າຫຼັກ",
        en: "Back to dashboard",
    },
    detailsSummary: {
        lo: "ລາຍລະອຽດທາງເທັກນິກ",
        en: "Technical details",
    },
    tip: {
        lo: "ຖ້າຍັງເກີດຂຶ້ນຢູ່, ສົ່ງລະຫັດຂໍ້ຜິດພາດນີ້ໃຫ້ທີມຊ່ວຍເຫຼືອ.",
        en: "If it keeps happening, send this error ID to support.",
    },
    themeLabel: {
        lo: "ປ່ຽນຮູບແບບສີ",
        en: "Toggle theme",
    },
    languageLabel: {
        lo: "ພາສາ",
        en: "Language",
    },
    labels: {
        status: { lo: "ສະຖານະ", en: "Status" },
        time: { lo: "ເວລາ", en: "Time" },
        path: { lo: "ເສັ້ນທາງ", en: "Path" },
        message: { lo: "ຂໍ້ຄວາມ", en: "Message" },
    },
} as const;

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function generateErrorId(): string {
    if (typeof crypto !== "undefined" && crypto.getRandomValues) {
        const bytes = new Uint8Array(6);
        crypto.getRandomValues(bytes);
        return (
            "ERR-" +
            Array.from(bytes, (n) => ALPHABET[n % ALPHABET.length]).join("")
        );
    }
    return "ERR-500X9A";
}

function getSafePath(fallback = "/dashboard"): string {
    if (typeof window === "undefined") return fallback;
    const p = window.location.pathname;
    if (p && p.length > 1 && !/\.html?$|^\/artifact/.test(p)) {
        return p;
    }
    return fallback;
}

/* --------------------------------------------------------------------------
 * Main Error Page Component
 * -------------------------------------------------------------------------- */

export interface MyLifeErrorPageProps {
    statusCode?: string | number;
    errorCode?: string;
    dashboardHref?: string;
    onRetry?: () => void;
}

export function MyLifeErrorPage({
    statusCode = "500",
    errorCode = "UNEXPECTED_SERVER_ERROR",
    dashboardHref = "/dashboard",
    onRetry,
}: MyLifeErrorPageProps) {
    // Use the SAME global providers as the 404 page (single source of truth)
    const { i18n } = useT("translation");
    const { theme, setTheme } = useTheme();

    const [mounted, setMounted] = React.useState<boolean>(false);
    const [errorId] = React.useState<string>(() => generateErrorId());
    const [timestamp] = React.useState<string>(
        () => new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC",
    );
    const [path, setPath] = React.useState<string>(dashboardHref);
    const [retrying, setRetrying] = React.useState<boolean>(false);
    const [detailsOpen, setDetailsOpen] = React.useState<boolean>(false);
    const [toastMessage, setToastMessage] = React.useState<string | null>(null);
    const eidRef = React.useRef<HTMLElement>(null);
    const toastTimerRef = React.useRef<number | null>(null);
    const retryTimerRef = React.useRef<number | null>(null);

    const lang: Lang = i18n.language?.startsWith("en") ? "en" : "lo";

    // Resolve dark mode from the global ThemeProvider (supports "system" too)
    const isDark =
        mounted &&
        (theme === "dark" ||
            (theme === "system" &&
                typeof window !== "undefined" &&
                window.matchMedia("(prefers-color-scheme: dark)").matches));

    React.useEffect(() => {
        setMounted(true);
    }, []);

    React.useEffect(() => {
        setPath(getSafePath(dashboardHref));
    }, [dashboardHref]);

    React.useEffect(() => {
        document.documentElement.lang = lang;
    }, [lang]);

    // Cleanup timers on unmount
    React.useEffect(() => {
        return () => {
            if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
            if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
        };
    }, []);

    const changeLanguage = async (nextLanguage: Lang) => {
        await i18n.changeLanguage(nextLanguage);
        saveLanguageCookie(nextLanguage);
    };

    const toggleTheme = () => {
        setTheme(isDark ? "light" : "dark");
    };

    const showToast = React.useCallback((msg: string) => {
        setToastMessage(msg);
        if (toastTimerRef.current) {
            window.clearTimeout(toastTimerRef.current);
        }
        toastTimerRef.current = window.setTimeout(() => {
            setToastMessage(null);
        }, 1800);
    }, []);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(errorId);
            showToast(COPY.copied[lang]);
        } catch {
            if (eidRef.current) {
                const range = document.createRange();
                range.selectNodeContents(eidRef.current);
                const selection = window.getSelection();
                selection?.removeAllRanges();
                selection?.addRange(range);
            }
            showToast(errorId);
        }
    };

    const handleRetry = () => {
        setRetrying(true);
        if (onRetry) {
            onRetry();
            // Release the button if the retry did not navigate away
            retryTimerRef.current = window.setTimeout(() => {
                setRetrying(false);
            }, 1500);
            return;
        }
        retryTimerRef.current = window.setTimeout(() => {
            window.location.reload();
        }, 900);
    };

    const detailRows: { label: string; value: string }[] = [
        {
            label: COPY.labels.status[lang],
            value: `${statusCode} Internal Server Error`,
        },
        { label: COPY.labels.time[lang], value: timestamp },
        { label: COPY.labels.path[lang], value: path },
        { label: COPY.labels.message[lang], value: errorCode },
    ];

    return (
        <div
            style={{
                fontFamily: "var(--ui-font)",
            }}
            className="min-h-screen bg-[var(--p-bg)] text-[var(--p-ink)] transition-colors"
        >
            <style>{`
        @keyframes mlo-float {
          50% { transform: translateY(-6px); }
        }
        @keyframes mlo-fall {
          0% { transform: translateY(-14px); opacity: 0; }
          30% { opacity: 0.9; }
          100% { transform: translateY(34px); opacity: 0; }
        }
        @keyframes mlo-sway {
          to { transform: translateX(-24px); }
        }
        .mlo-cloud {
          animation: mlo-float 6s ease-in-out infinite;
        }
        .mlo-rain line {
          stroke: var(--p-soft);
          stroke-width: 2.5;
          stroke-linecap: round;
          animation: mlo-fall 1.1s linear infinite;
        }
        .mlo-rain line:nth-child(2n) { animation-delay: 0.35s; }
        .mlo-rain line:nth-child(3n) { animation-delay: 0.7s; }
        .mlo-wv {
          animation: mlo-sway 5s ease-in-out infinite alternate;
        }
        .mlo-wv-b {
          animation: mlo-sway 7s ease-in-out infinite alternate-reverse;
        }
        @media (prefers-reduced-motion: reduce) {
          .mlo-cloud, .mlo-rain line, .mlo-wv, .mlo-wv-b {
            animation: none !important;
          }
        }
      `}</style>

            {/* Top Header */}
            <header className="flex items-center gap-3 px-3.5 py-3 sm:px-7 sm:py-4">
                <Link
                    href={dashboardHref}
                    className="mr-auto flex items-center gap-2.5 text-lg font-bold tracking-tight text-inherit no-underline"
                >
                    <MyLifeOsLogo width={34} height={34} />
                    <span>MyLife OS</span>
                </Link>

                {/* Language Segmented Control */}
                <div
                    role="group"
                    aria-label={COPY.languageLabel[lang]}
                    className="inline-grid grid-flow-col rounded-xl border border-[var(--p-line)] bg-[var(--p-surface)] p-[3px]"
                >
                    {(["lo", "en"] as const).map((code) => {
                        const active = lang === code;
                        return (
                            <button
                                key={code}
                                type="button"
                                lang={code}
                                aria-pressed={active}
                                onClick={() => void changeLanguage(code)}
                                className={`h-8 min-w-[48px] cursor-pointer rounded-[9px] border-0 px-2.5 text-sm font-semibold transition ${active
                                    ? "bg-[var(--p-brand)] text-[var(--p-brand-foreground)]"
                                    : "bg-transparent text-[var(--p-muted)] hover:text-[var(--p-ink)]"
                                    }`}
                            >
                                {code === "lo" ? "ລາວ" : "EN"}
                            </button>
                        );
                    })}
                </div>

                {/* Theme Toggle */}
                <Button
                    variant="outline"
                    size="icon"
                    aria-label={COPY.themeLabel[lang]}
                    onClick={toggleTheme}
                >
                    {isDark ? (
                        <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
                    ) : (
                        <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
                    )}
                </Button>
            </header>

            {/* Main Card */}
            <main className="grid place-items-center px-4 pt-3 pb-12">
                <Card
                    role="alert"
                    aria-labelledby="error-page-title"
                    className="text-center"
                >
                    {/* Animated Cloud & Wave Art */}
                    <div className="relative h-[220px] overflow-hidden bg-[var(--p-deep)]">
                        <svg
                            viewBox="0 0 620 220"
                            preserveAspectRatio="xMidYMax slice"
                            aria-hidden="true"
                            className="absolute inset-0 h-full w-full"
                        >
                            <g className="mlo-cloud">
                                <ellipse cx="500" cy="52" rx="46" ry="18" fill="var(--p-muted)" />
                                <circle cx="480" cy="40" r="20" fill="var(--p-muted)" />
                                <circle cx="515" cy="36" r="24" fill="var(--p-muted)" />
                                <circle
                                    cx="105"
                                    cy="44"
                                    r="16"
                                    fill="var(--p-muted)"
                                    opacity="0.8"
                                />
                                <ellipse
                                    cx="112"
                                    cy="54"
                                    rx="36"
                                    ry="12"
                                    fill="var(--p-muted)"
                                    opacity="0.8"
                                />
                            </g>
                            <g className="mlo-rain">
                                <line x1="480" y1="78" x2="474" y2="92" />
                                <line x1="500" y1="78" x2="494" y2="92" />
                                <line x1="520" y1="78" x2="514" y2="92" />
                                <line x1="540" y1="78" x2="534" y2="92" />
                                <line x1="100" y1="72" x2="94" y2="86" />
                                <line x1="120" y1="72" x2="114" y2="86" />
                            </g>
                            <g className="mlo-wv">
                                <path
                                    d="M-40 150 C40 120 110 180 190 150 S340 120 420 150 S560 180 660 150 V230 H-40Z"
                                    fill="var(--p-w1)"
                                />
                            </g>
                            <g className="mlo-wv-b">
                                <path
                                    d="M-40 175 C40 150 110 205 190 175 S340 150 420 175 S560 205 660 175 V230 H-40Z"
                                    fill="var(--p-deep)"
                                />
                            </g>
                            <path
                                d="M-40 200 C40 185 110 220 190 200 S340 185 420 200 S560 220 660 200 V230 H-40Z"
                                fill="var(--p-brand)"
                            />
                        </svg>
                        <div
                            aria-hidden="true"
                            style={{
                                fontFamily: "var(--ui-font)",
                            }}
                            className="pointer-events-none absolute inset-x-0 top-14 text-[68px] leading-none font-bold tracking-[6px] text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.3)] sm:top-[46px] sm:text-[84px]"
                        >
                            {statusCode}
                        </div>
                    </div>

                    {/* Card Body */}
                    <div className="px-[18px] pt-[22px] pb-6 sm:px-7 sm:pt-7 sm:pb-[30px]">
                        <h1
                            id="error-page-title"
                            style={{
                                fontFamily: "var(--ui-font)",
                            }}
                            className="text-[26px] leading-[1.3] font-semibold"
                        >
                            {COPY.title[lang]}
                        </h1>

                        <p className="mx-auto mt-2 max-w-[440px] text-[var(--p-muted)]">
                            {COPY.description[lang]}
                        </p>

                        {/* Error ID Badge */}
                        <div className="mt-[18px] flex justify-center">
                            <Badge>
                                <span>{COPY.errorIdLabel[lang]}</span>
                                <b
                                    ref={eidRef}
                                    className="font-mono text-[13px] font-semibold tracking-[1px] text-[var(--p-ink)]"
                                >
                                    {errorId}
                                </b>
                                <Button variant="secondary" size="sm" onClick={handleCopy}>
                                    {COPY.copy[lang]}
                                </Button>
                            </Badge>
                        </div>

                        {/* Action Buttons */}
                        <div className="mt-[22px] flex flex-wrap justify-center gap-2.5">
                            <Button
                                onClick={handleRetry}
                                disabled={retrying}
                                className="flex-1 sm:flex-initial"
                            >
                                <RefreshCw
                                    className={`h-[18px] w-[18px] ${retrying ? "animate-spin" : ""
                                        }`}
                                    aria-hidden="true"
                                />
                                <span>{retrying ? COPY.retrying[lang] : COPY.retry[lang]}</span>
                            </Button>

                            <Link
                                href={dashboardHref}
                                className={`${BUTTON_VARIANTS.outline} ${BUTTON_SIZES.default} inline-flex flex-1 items-center justify-center gap-2 font-semibold no-underline transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--p-brand)] sm:flex-initial`}
                            >
                                <LayoutDashboard className="h-[18px] w-[18px]" aria-hidden="true" />
                                <span>{COPY.dashboard[lang]}</span>
                            </Link>
                        </div>

                        {/* Collapsible Technical Details */}
                        <div className="mt-[22px] overflow-hidden rounded-[14px] border border-[var(--p-line)] bg-[var(--p-tint)] text-left">
                            <button
                                type="button"
                                aria-expanded={detailsOpen}
                                onClick={() => setDetailsOpen((prev) => !prev)}
                                className="flex w-full cursor-pointer items-center gap-2 px-4 py-3 font-semibold text-[var(--p-ink)]"
                            >
                                <Terminal
                                    className="h-4 w-4 shrink-0 text-[var(--p-muted)]"
                                    aria-hidden="true"
                                />
                                <span>{COPY.detailsSummary[lang]}</span>
                                <ChevronRight
                                    className={`ml-auto h-4 w-4 text-[var(--p-muted)] transition-transform duration-200 ${detailsOpen ? "rotate-90" : ""
                                        }`}
                                    aria-hidden="true"
                                />
                            </button>

                            {detailsOpen && (
                                <dl className="grid grid-cols-1 gap-x-3 gap-y-1.5 px-4 pb-3.5 text-[13px] sm:grid-cols-[110px_1fr]">
                                    {detailRows.map((row) => (
                                        <React.Fragment key={row.label}>
                                            <dt className="mt-1.5 text-[var(--p-muted)] sm:mt-0">
                                                {row.label}
                                            </dt>
                                            <dd className="font-mono break-all text-[var(--p-ink)]">
                                                {row.value}
                                            </dd>
                                        </React.Fragment>
                                    ))}
                                </dl>
                            )}
                        </div>

                        <p className="mt-4 text-[13px] text-[var(--p-muted)]">
                            {COPY.tip[lang]}
                        </p>
                    </div>
                </Card>
            </main>

            {/* Toast */}
            {toastMessage && (
                <div
                    role="status"
                    className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[var(--p-ink)] px-[18px] py-2.5 text-sm text-[var(--p-bg)] shadow-lg"
                >
                    {toastMessage}
                </div>
            )}
        </div>
    );
}

export default MyLifeErrorPage;