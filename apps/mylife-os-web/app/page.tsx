"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useT } from "next-i18next/client";
import { Loading } from "@/components/loading";
import { LanguageSwitcher } from "@/components/language/language-switcher";

function handleRedirect(status: string, router: ReturnType<typeof useRouter>) {
  if (status === "unauthenticated") {
    return router.push("/login");
  } else if (status === "authenticated") {
    return router.push("/dashboard");
  }
}

export default function Home() {
  const { status } = useSession();
  const router = useRouter();
  const { t } = useT("translation");

  useEffect(() => {
    if (status !== "loading") {
      handleRedirect(status, router);
    }
  }, [status]);

  if (status === "loading") {
    return <Loading />;
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8">
      <h1 className="text-3xl font-bold mb-4">{t("welcome")}</h1>
      <p className="text-lg mb-6">{t("appName")}</p>
      <LanguageSwitcher />
    </div>
  );
}
