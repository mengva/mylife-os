"use client";

import type React from "react";
import { createContext } from "react";
import type { UserRoleDto } from "@/types/common.types";

/**
 * The signed-in user's session, provided by `DashboardLayout`.
 *
 * Kept in its own file (not in dashboard-layout.tsx) so that components rendered inside the
 * layout (sidebar via `useCan`, topbar) can read it without importing the layout itself,
 * which would create an import cycle.
 */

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

export interface UserSessionContextValue {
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
