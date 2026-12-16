"use client";
import { useT } from "next-i18next/client";
import { LanguageSwitcher } from "@/components/language/language-switcher";
export default function Home() {
  const { t } = useT("translation");
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8">
      <h1 className="text-3xl font-bold mb-4">{t("welcome")}</h1>
      <p className="text-lg mb-6">{t("appName")}</p>
      <LanguageSwitcher />
    </div>
  );
}
