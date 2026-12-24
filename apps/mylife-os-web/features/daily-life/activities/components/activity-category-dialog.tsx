"use client"

import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Check, Loader2, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@workspace/ui/components/form"
import { Input } from "@workspace/ui/components/input"
import { cn } from "@workspace/ui/lib/utils"
import {
  ACTIVITY_CATEGORY_COLORS,
  DEFAULT_ACTIVITY_CATEGORY_COLOR,
  getDailyLifeActivityValidation,
  type ZodValidationCreateActivityCategoryInput,
} from "@workspace/shared/schema/daily-life"
import { CATEGORY_COLOR_CLASS } from "@/components/finance/category-color"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../activities.constants"
import type { ActivityCategory } from "../activities.types"
import { RequiredMark } from "@/components/common/required-mark"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (
    input: ZodValidationCreateActivityCategoryInput
  ) => Promise<ActivityCategory>
  onCreated: (category: ActivityCategory) => void
}

export function ActivityCategoryDialog({
  open,
  onOpenChange,
  onCreate,
  onCreated,
}: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()

  const form = useForm<ZodValidationCreateActivityCategoryInput>({
    resolver: zodResolver(
      getDailyLifeActivityValidation(locale).zodValidationCreateActivityCategory
    ),
    defaultValues: { name: "", color: DEFAULT_ACTIVITY_CATEGORY_COLOR },
  })
  const isLoading = form.formState.isSubmitting

  useEffect(() => {
    if (open) form.reset({ name: "", color: DEFAULT_ACTIVITY_CATEGORY_COLOR })
  }, [open, form])

  const onSubmit = async (values: ZodValidationCreateActivityCategoryInput) => {
    try {
      const category = await onCreate(values)
      onCreated(category)
      onOpenChange(false)
    } catch {
      // The error toast is already shown; keep the dialog open.
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("category.title")}</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={(e) => {
              // This dialog opens above the activity form: keep the submit inside it.
              e.stopPropagation()
              void form.handleSubmit(onSubmit)(e)
            }}
            className="space-y-4"
            noValidate
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem className="space-y-1.5">
                  <FormLabel className="gap-0">
                    {t("category.name")}
                    <RequiredMark />
                  </FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder={t("category.namePlaceholder")}
                      disabled={isLoading}
                      autoFocus
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="color"
              render={({ field }) => (
                <FormItem className="space-y-1.5">
                  <FormLabel className="gap-0">
                    {t("category.color")}
                    <RequiredMark />
                  </FormLabel>
                  <div role="radiogroup" className="flex flex-wrap gap-2">
                    {ACTIVITY_CATEGORY_COLORS.map((token) => (
                      <button
                        key={token}
                        type="button"
                        role="radio"
                        aria-checked={field.value === token}
                        aria-label={t(`color.${token}`)}
                        title={t(`color.${token}`)}
                        disabled={isLoading}
                        onClick={() => field.onChange(token)}
                        className={cn(
                          "grid size-9 place-items-center rounded-full border-2 border-transparent transition",
                          field.value === token && "border-ring"
                        )}
                      >
                        <span
                          className={cn(
                            "size-6 rounded-full",
                            CATEGORY_COLOR_CLASS[token].dot
                          )}
                        />
                      </button>
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isLoading}
              >
                <X className="size-4" />
                {t("dialog.cancel")}
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="size-4" />
                )}
                <span>{t("category.create")}</span>
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
