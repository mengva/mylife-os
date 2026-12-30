import { AdminUsersPage } from "@/features/admin/users"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/admin/users")

export default function Page() {
  return <AdminUsersPage />
}
