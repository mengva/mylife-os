"use client"

import Link from "next/link"
import { ArrowRight, Check } from "lucide-react"
import { useT } from "next-i18next/client"
import { buttonVariants } from "@workspace/ui/components/button"
import { MyLifeOsLogo } from "@/components/common/my-life-os-logo"
import { LanguageSelect } from "@/components/language/language-select"
import { SITE_NAME } from "@/lib/seo/site"
import {
  LANDING_HIGHLIGHTS,
  LANDING_MODULES,
  LANDING_REPORTS_ICON as ReportsIcon,
  LANDING_SECTION_IDS,
  NS,
  SIGN_IN_PATH,
} from "../landing.constants"
import type { LandingFaqItem } from "../landing.types"

/** Public home page. Server-rendered (I18nProvider gets the language from the cookie). */
export default function LandingContent() {
  const { t } = useT(NS)
  const faqItems = t("faq.items", { returnObjects: true }) as LandingFaqItem[]

  return (
    <div className="min-h-full bg-background text-foreground">
      <header className="border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-semibold text-ink">
            <MyLifeOsLogo width={32} height={32} />
            <span>{SITE_NAME}</span>
          </Link>

          <nav aria-label={t("nav.label")} className="flex items-center gap-2 sm:gap-4">
            <Link
              href={`#${LANDING_SECTION_IDS.features}`}
              className="hidden text-sm text-muted-foreground hover:text-foreground sm:inline"
            >
              {t("nav.features")}
            </Link>
            <Link
              href={`#${LANDING_SECTION_IDS.faq}`}
              className="hidden text-sm text-muted-foreground hover:text-foreground sm:inline"
            >
              {t("nav.faq")}
            </Link>
            <LanguageSelect compact />
            <Link href={SIGN_IN_PATH} className={buttonVariants({ size: "sm" })}>{t("nav.signIn")}</Link>
          </nav>
        </div>
      </header>

      <main>
        <section aria-labelledby="landing-hero-title" className="relative overflow-hidden">
          <div className="relative z-10 mx-auto max-w-6xl px-4 pt-20 pb-40 sm:px-6 sm:pt-28">
            <p className="mb-4 inline-flex rounded-full bg-brand-soft px-3 py-1 text-sm font-medium text-ink">
              {t("hero.eyebrow")}
            </p>
            <h1
              id="landing-hero-title"
              className="max-w-3xl text-4xl leading-tight font-bold text-ink sm:text-5xl"
            >
              {t("hero.title")}
            </h1>
            <p className="mt-6 max-w-2xl text-lg text-muted-foreground">{t("hero.subtitle")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={SIGN_IN_PATH} className={buttonVariants({ size: "lg" })}>
                {t("hero.primaryCta")}
                <ArrowRight aria-hidden="true" />
              </Link>
              <Link href={`#${LANDING_SECTION_IDS.features}`} className={buttonVariants({ variant: "outline", size: "lg" })}>{t("hero.secondaryCta")}</Link>
            </div>
          </div>

          <svg
            className="absolute inset-x-0 bottom-0 h-32 w-full"
            viewBox="0 0 600 200"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M0 90 C100 40 200 140 300 90 S500 40 600 90 V200 H0Z" fill="var(--p-w1)" />
            <path d="M0 120 C120 80 220 170 320 120 S520 80 600 125 V200 H0Z" fill="var(--p-w2)" />
            <path d="M0 155 C110 125 230 190 340 150 S530 125 600 160 V200 H0Z" fill="var(--p-w3)" />
          </svg>
        </section>

        <section
          id={LANDING_SECTION_IDS.features}
          aria-labelledby="landing-features-title"
          className="scroll-mt-4 bg-tint py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 id="landing-features-title" className="text-3xl font-bold text-ink">
              {t("features.title")}
            </h2>
            <p className="mt-3 max-w-2xl text-muted-foreground">{t("features.subtitle")}</p>

            <ul className="mt-10 grid gap-6 sm:grid-cols-2">
              {LANDING_MODULES.map(({ key, icon: Icon }) => {
                const items = t(`features.${key}.items`, { returnObjects: true }) as string[]
                return (
                  <li key={key}>
                    <article className="h-full rounded-2xl border border-border bg-card p-6 text-card-foreground">
                      <div className="mb-4 inline-flex size-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
                        <Icon size={22} aria-hidden="true" />
                      </div>
                      <h3 className="text-xl font-semibold text-ink">{t(`features.${key}.title`)}</h3>
                      <p className="mt-2 text-muted-foreground">{t(`features.${key}.description`)}</p>
                      <ul className="mt-4 space-y-2">
                        {items.map((item) => (
                          <li key={item} className="flex items-start gap-2 text-sm">
                            <Check size={16} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </article>
                  </li>
                )
              })}
            </ul>

            <article className="mt-6 flex items-start gap-4 rounded-2xl border border-border bg-card p-6 text-card-foreground">
              <div className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <ReportsIcon size={22} aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-xl font-semibold text-ink">{t("features.reports.title")}</h3>
                <p className="mt-2 text-muted-foreground">{t("features.reports.description")}</p>
              </div>
            </article>
          </div>
        </section>

        <section aria-labelledby="landing-highlights-title" className="py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 id="landing-highlights-title" className="text-3xl font-bold text-ink">
              {t("highlights.title")}
            </h2>
            <ul className="mt-10 grid gap-6 md:grid-cols-3">
              {LANDING_HIGHLIGHTS.map(({ key, icon: Icon }) => (
                <li key={key} className="rounded-2xl border border-border bg-card p-6 text-card-foreground">
                  <Icon size={24} className="text-brand" aria-hidden="true" />
                  <h3 className="mt-4 text-lg font-semibold text-ink">{t(`highlights.${key}.title`)}</h3>
                  <p className="mt-2 text-muted-foreground">{t(`highlights.${key}.description`)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          id={LANDING_SECTION_IDS.faq}
          aria-labelledby="landing-faq-title"
          className="scroll-mt-4 bg-tint py-20"
        >
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <h2 id="landing-faq-title" className="text-3xl font-bold text-ink">
              {t("faq.title")}
            </h2>
            <div className="mt-8 space-y-3">
              {faqItems.map((item) => (
                <details
                  key={item.question}
                  className="group rounded-xl border border-border bg-card p-5 text-card-foreground"
                >
                  <summary className="cursor-pointer list-none font-semibold text-ink focus-visible:outline-2 focus-visible:outline-ring">
                    <h3 className="inline">{item.question}</h3>
                  </summary>
                  <p className="mt-3 text-muted-foreground">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="landing-cta-title" className="py-20">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 text-center sm:px-6">
            <h2 id="landing-cta-title" className="text-3xl font-bold text-ink">
              {t("cta.title")}
            </h2>
            <Link href={SIGN_IN_PATH} className={buttonVariants({ size: "lg" })}>{t("cta.button")}</Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-sm text-muted-foreground sm:flex-row sm:px-6">
          <span className="flex items-center gap-2">
            <MyLifeOsLogo width={20} height={20} />
            {SITE_NAME}
          </span>
          <span>
            © {new Date().getFullYear()} {SITE_NAME}. {t("footer.rights")}
          </span>
        </div>
      </footer>
    </div>
  )
}
