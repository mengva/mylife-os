import { CategoriesPage } from "@/features/finance/categories"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/finance/categories")

export default function Page() {
  return <CategoriesPage />
}
