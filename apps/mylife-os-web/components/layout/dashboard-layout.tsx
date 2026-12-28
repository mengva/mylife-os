"use client";

import React, { Fragment, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import trpc from "@/lib/trpc/client";
import { getSessionState, isSessionRejected } from "@/lib/auth/session-state";
import {
  UserAuthContext,
  type UserData,
  type UserSessionContextValue,
} from "@/lib/auth/user-auth-context";
import { useDateSettings } from "@/lib/dates/use-date-settings";
import { GreetingPopup } from "@/features/dashboard/greetings";
import { Loading } from "../common/loading";
import { AppShell } from "./app-shell";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

/**
 * Not in `memo`: a server layout renders this, and React then takes it for another component at every
 * `router.refresh()` (a change of language does one). All pages would start anew and the music would stop.
 */
export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const router = useRouter();
  const hasHandledInvalidSession = useRef(false);

  const signOutMutation = trpc.app.auth.signOut.useMutation();

  const {
    data: sessionResponse,
    isLoading: isSessionLoading,
    isSuccess,
    error: sessionError,
    refetch: refreshSession,
    isRefetching: isSessionRefetching,
  } = trpc.app.auth.getSession.useQuery(undefined, {
    refetchOnWindowFocus: true,
    // Retry only temporary failures (server reload, network, 5xx).
    // A rejected session (UNAUTHORIZED / NOT_FOUND) is final: do not retry it.
    retry: (failureCount, error) =>
      !isSessionRejected(error?.data?.code) && failureCount < 5,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
  });
  // Asked together with the session, so both come in one request.
  const dateSettingsKey = useDateSettings();

  const sessionData = sessionResponse?.success
    ? (sessionResponse.data as UserData | null)
    : null;
  const sessionState = getSessionState({
    userId: sessionData?.id,
    isSuccess,
    errorCode: sessionError?.data?.code,
  });

  // Sign out only when the server really rejected the session. A temporary failure
  // (server reload while editing code, network error, 5xx) must not revoke it.
  useEffect(() => {
    if (sessionState !== "rejected" || hasHandledInvalidSession.current) return;

    hasHandledInvalidSession.current = true;
    void signOutMutation
      .mutateAsync()
      .catch(() => undefined)
      .finally(() => {
        router.replace("/login");
      });
  }, [sessionState, signOutMutation, router]);

  if (sessionState !== "ready" || !sessionData || dateSettingsKey === null) {
    return <Loading fullScreen />;
  }

  const contextValue: UserSessionContextValue = {
    userId: sessionData.id,
    userRole: sessionData.role,
    userData: sessionData,
    isSessionLoading,
    isSessionRefetching,
    refreshSession,
  };

  return (
    <UserAuthContext.Provider value={contextValue}>
      <AppShell userRole={sessionData.role}>
        <Fragment key={dateSettingsKey}>{children}</Fragment>
      </AppShell>
      <GreetingPopup />
    </UserAuthContext.Provider>
  );
}
