"use client"

import { useEffect, useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Check, Loader2, Plus, Trash2, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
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
import {
  NativeSelect,
  NativeSelectOption,
} from "@workspace/ui/components/native-select"
import { Textarea } from "@workspace/ui/components/textarea"
import {
  getDailyLifeActivityValidation,
  type ZodValidationActivityForm,
  type ZodValidationCreateActivityCategoryInput,
} from "@workspace/shared/schema/daily-life"
import { clockTime, dayKey, momentOf } from "@/lib/dates/dates"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../activities.constants"
import type {
  Activity,
  ActivityCategory,
  ActivityInput,
} from "../activities.types"
import { ActivityCategoryDialog } from "./activity-category-dialog"
import { RequiredMark } from "@/components/common/required-mark"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  activity: Activity | null
  defaultDate: string
  categories: ActivityCategory[]
  onSave: (input: ActivityInput) => Promise<void>
  onDelete: () => Promise<void>
  onCreateCategory: (
    input: ZodValidationCreateActivityCategoryInput
  ) => Promise<ActivityCategory>
}

const DEFAULT_START = "09:00"

const toFormValues = (
  activity: Activity | null,
  defaultDate: string
): ZodValidationActivityForm => ({
  title: activity?.title ?? "",
  categoryId: activity?.categoryId ?? "",
  date: activity ? dayKey(activity.startAt) : defaultDate,
  isAllDay: activity?.isAllDay ?? false,
  startTime:
    activity && !activity.isAllDay ? clockTime(activity.startAt) : DEFAULT_START,
  endTime: activity?.endAt && !activity.isAllDay ? clockTime(activity.endAt) : "",
  location: activity?.location ?? "",
  description: activity?.description ?? "",
})

/** Form values (local day + "HH:mm") -> API input (ISO timestamps in the user's timezone). */
const toActivityInput = (values: ZodValidationActivityForm): ActivityInput => ({
  title: values.title.trim(),
  categoryId: values.categoryId || null,
  description: values.description?.trim() || null,
  location: values.location?.trim() || null,
  isAllDay: values.isAllDay,
  startAt: momentOf(values.date, values.isAllDay ? "00:00" : values.startTime),
  endAt:
    !values.isAllDay && values.endTime
      ? momentOf(values.date, values.endTime)
      : null,
})

export function ActivityDialog({
  open,
  onOpenChange,
  activity,
  defaultDate,
  categories,
  onSave,
  onDelete,
  onCreateCategory,
}: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const [confirming, setConfirming] = useState(false)
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false)

  const form = useForm<ZodValidationActivityForm>({
    resolver: zodResolver(
      getDailyLifeActivityValidation(locale).zodValidationActivityForm
    ),
    defaultValues: toFormValues(activity, defaultDate),
  })
  const isAllDay = useWatch({ control: form.control, name: "isAllDay" })
  const isLoading = form.formState.isSubmitting

  useEffect(() => {
    if (open) form.reset(toFormValues(activity, defaultDate))
  }, [open, activity, defaultDate, form])

  const onSubmit = async (values: ZodValidationActivityForm) => {
    try {
      await onSave(toActivityInput(values))
      onOpenChange(false)
    } catch {
      // The error toast is already shown; keep the dialog open.
    }
  }

  const remove = async () => {
    // When it fails the error toast is already shown, and the question stays open.
    await onDelete()
    onOpenChange(false)
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {activity ? t("dialog.editTitle") : t("dialog.newTitle")}
            </DialogTitle>
          </DialogHeader>

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-4"
              noValidate
            >
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem className="space-y-1.5">
                    <FormLabel className="gap-0">
                      {t("dialog.title")}
                      <RequiredMark />
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder={t("dialog.titlePlaceholder")}
                        disabled={isLoading}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="categoryId"
                  render={({ field }) => (
                    <FormItem className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <FormLabel>{t("dialog.category")}</FormLabel>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 px-2 text-xs"
                          onClick={() => setCategoryDialogOpen(true)}
                          disabled={isLoading}
                        >
                          <Plus className="size-3.5" />
                          <span>{t("category.add")}</span>
                        </Button>
                      </div>
                      <FormControl>
                        <NativeSelect
                          {...field}
                          className="w-full"
                          disabled={isLoading}
                        >
                          <NativeSelectOption value="">
                            {t("dialog.noCategory")}
                          </NativeSelectOption>
                          {categories.map((c) => (
                            <NativeSelectOption key={c.id} value={c.id}>
                              {c.name}
                            </NativeSelectOption>
                          ))}
                        </NativeSelect>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem className="space-y-1.5">
                      <FormLabel className="gap-0">
                        {t("dialog.date")}
                        <RequiredMark />
                      </FormLabel>
                      <FormControl>
                        <Input {...field} type="date" disabled={isLoading} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="isAllDay"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-2 space-y-0">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={(checked) =>
                          field.onChange(checked === true)
                        }
                        disabled={isLoading}
                      />
                    </FormControl>
                    <FormLabel className="font-normal">
                      {t("dialog.allDay")}
                    </FormLabel>
                  </FormItem>
                )}
              />

              {!isAllDay && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="startTime"
                    render={({ field }) => (
                      <FormItem className="space-y-1.5">
                        <FormLabel className="gap-0">
                          {t("dialog.start")}
                          <RequiredMark />
                        </FormLabel>
                        <FormControl>
                          <Input {...field} type="time" disabled={isLoading} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="endTime"
                    render={({ field }) => (
                      <FormItem className="space-y-1.5">
                        <FormLabel>{t("dialog.end")}</FormLabel>
                        <FormControl>
                          <Input {...field} type="time" disabled={isLoading} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}

              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem className="space-y-1.5">
                    <FormLabel>{t("dialog.location")}</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        value={field.value ?? ""}
                        placeholder={t("dialog.locationPlaceholder")}
                        disabled={isLoading}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem className="space-y-1.5">
                    <FormLabel>{t("dialog.description")}</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        value={field.value ?? ""}
                        rows={3}
                        disabled={isLoading}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter className="gap-2 sm:justify-end">
                {activity && (
                  <Button
                    type="button"
                    variant="outline"
                    className="text-destructive sm:mr-auto"
                    onClick={() => setConfirming(true)}
                    disabled={isLoading}
                  >
                    <Trash2 className="size-4" />
                    <span>{t("dialog.delete")}</span>
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={isLoading}
                >
                  <X className="size-4" />
                  <span>{t("dialog.cancel")}</span>
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {form.formState.isSubmitting ? (
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Check className="size-4" />
                  )}
                  <span>{t("dialog.save")}</span>
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t("dialog.confirmDelete")}
        description={t("dialog.confirmTrash")}
        confirmLabel={t("dialog.delete")}
        cancelLabel={t("dialog.cancel")}
        variant="destructive"
        onConfirm={remove}
      />

      <ActivityCategoryDialog
        open={categoryDialogOpen}
        onOpenChange={setCategoryDialogOpen}
        onCreate={onCreateCategory}
        onCreated={(category) =>
          form.setValue("categoryId", category.id, { shouldDirty: true })
        }
      />
    </>
  )
}
