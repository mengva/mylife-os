/* eslint-disable no-unused-vars */
import DashboardLayout from "@/components/layout/dashboard-layout"

export default function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return <DashboardLayout>{children}</DashboardLayout>
}
