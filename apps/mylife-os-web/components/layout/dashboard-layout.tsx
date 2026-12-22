/* eslint-disable no-unused-vars */
"use client";

import React, { createContext, memo, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import trpc from "@/lib/trpc/client";
import { UserRoleDto } from "@/types/common.types";
import { Loading } from "../common/loading";
import { AppShell } from "./app-shell";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export interface UserData {
  email: string;
  firstName: string;
  lastName: string;
  id: string;
  phone: string;
  englishFirstName: string | null;
  englishLastName: string | null;
  nationality: string | null;
  ethnicGroup: string | null;
  religion: string | null;
  role: UserRoleDto;
  isActive: boolean;
  createdAt: Date;
  countryName: string | null;
  provinceName: string | null;
  districtName: string | null;
  villageName: string | null;
}

interface UserSessionContextValue {
  userId: string;
  userRole: UserRoleDto;
  userData: UserData | {};
  isSessionLoading: boolean;
  isSessionRefetching: boolean;
  refreshSession: () => void;
  setUserRole: React.Dispatch<React.SetStateAction<UserRoleDto>>;
  setUserId: React.Dispatch<React.SetStateAction<string>>;
}

const AUTH_REJECTED_CODES = new Set(["UNAUTHORIZED", "NOT_FOUND"]);

const isAuthRejectedCode = (code: string | undefined): boolean =>
  code !== undefined && AUTH_REJECTED_CODES.has(code);

export const UserAuthContext = createContext<UserSessionContextValue | undefined>(
  undefined
);

const DashboardLayout = memo(({ children }: DashboardLayoutProps) => {
  const router = useRouter();
  const [isHydrated, setIsHydrated] = useState(false);
  const [userRole, setUserRole] = useState("" as UserRoleDto);
  const [userId, setUserId] = useState("");
  const [userData, setUserData] = useState<UserData | {}>({});
  const hasHandledInvalidSession = useRef(false);

  const signOutMutation = trpc.app.auth.signOut.useMutation();

  const {
    data: sessionResponse,
    isLoading: isSessionLoading,
    isSuccess: isSessionSuccess,
    isError: isSessionError,
    error: sessionError,
    refetch: refreshSession,
    isRefetching: isSessionRefetching,
  } = trpc.app.auth.getSession.useQuery(undefined, {
    refetchOnWindowFocus: true,
    // Retry only temporary failures (server reload, network, 5xx).
    // A rejected session (UNAUTHORIZED / NOT_FOUND) is final: do not retry it.
    retry: (failureCount, error) =>
      !isAuthRejectedCode(error?.data?.code) && failureCount < 5,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
  });

  const sessionData = sessionResponse?.data as UserData | null;

  useEffect(() => {
    if (!sessionData) return;

    const { role, id } = sessionData;
    if (!role || !id) return;

    setUserData(sessionData as UserData);
    setUserRole(role);
    setUserId(id);
  }, [sessionData]);

  useEffect(() => {
    if (!isHydrated || isSessionLoading) return;

    // Sign out only when the server really rejected the session. A temporary
    // failure (server reload while editing code, network error, 5xx) must not
    // revoke the session and clear the cookie.
    const isRejectedByServer =
      isSessionError && isAuthRejectedCode(sessionError?.data?.code);
    // Only a request that really succeeded can prove the session is empty.
    // While a retry is paused (browser tab not focused, e.g. while editing code)
    // the query is still pending with no data: that is not an empty session.
    const isEmptySession =
      isSessionSuccess && (!sessionResponse?.success || !sessionData?.id);
    const isInvalidSession = isRejectedByServer || isEmptySession;

    if (isInvalidSession && !hasHandledInvalidSession.current) {
      hasHandledInvalidSession.current = true;
      void signOutMutation
        .mutateAsync()
        .catch(() => undefined)
        .finally(() => {
          router.replace("/login");
        });
    }
  }, [
    isHydrated,
    isSessionLoading,
    isSessionSuccess,
    isSessionError,
    sessionError,
    sessionResponse,
    sessionData,
    signOutMutation,
    router,
  ]);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  if (!isHydrated || isSessionLoading || isSessionError || !sessionData?.id || !userId) {
    return <Loading />;
  }

  const contextValue: UserSessionContextValue = {
    userId,
    userRole,
    userData,
    isSessionLoading,
    isSessionRefetching,
    refreshSession,
    setUserId,
    setUserRole,
  };

  return (
    <UserAuthContext.Provider value={contextValue}>
      <AppShell userRole={userRole}>{children}</AppShell>
    </UserAuthContext.Provider>
  );
});

DashboardLayout.displayName = "DashboardLayout";

export default DashboardLayout;