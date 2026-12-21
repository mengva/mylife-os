/* eslint-disable no-unused-vars */
"use client";

import React, { createContext, memo, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import trpc from "@/app/trpc/client";
import { UserRoleDto } from "@/interfaces/interface.constants";
import { Loading } from "./loading";
import { AppShell } from "./layout/app-shell";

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
    isError: isSessionError,
    refetch: refreshSession,
    isRefetching: isSessionRefetching,
  } = trpc.app.auth.getSession.useQuery(undefined, {
    refetchOnWindowFocus: true,
    retry: false,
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

    const isInvalidSession =
      isSessionError || !sessionResponse?.success || !sessionData?.id;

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
    isSessionError,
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