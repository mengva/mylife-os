"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { forgetEarlierUser } from "@/lib/auth/forget-earlier-user";
import trpc from "@/lib/trpc/client";

interface GuestLayoutProps {
  children: React.ReactNode;
}

/**
 * Wraps the sign-in pages (login, login-otp, register, reset-password).
 *
 * If the browser already holds a valid session, it goes to /dashboard.
 * The check must happen here, not in proxy.ts: the proxy only sees that a cookie
 * exists, while a real check needs this browser's device signature. Redirecting
 * in the proxy would loop /login <-> /dashboard whenever the cookie is invalid.
 *
 * The page renders immediately, so signed-out visitors see no loading screen.
 */
export default function GuestLayout({ children }: GuestLayoutProps) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const sessionQuery = trpc.app.auth.getSession.useQuery(undefined, {
    retry: false,
    refetchOnWindowFocus: false,
    // Ignore a cached result from before sign-out; always ask the server again.
    refetchOnMount: "always",
  });

  const sessionData = sessionQuery.data?.data as { id?: string } | null | undefined;

  // Trust only a fresh, successful answer (react-query keeps old data on error).
  const hasValidSession =
    sessionQuery.isFetchedAfterMount &&
    !sessionQuery.isFetching &&
    !sessionQuery.isError &&
    Boolean(sessionQuery.data?.success && sessionData?.id);

  useEffect(() => {
    if (hasValidSession) {
      // Someone may have signed in from another tab, as another user.
      forgetEarlierUser(queryClient);
      router.replace("/dashboard");
    }
  }, [hasValidSession, queryClient, router]);

  return <>{children}</>;
}
