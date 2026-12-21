"use client"

import { useEffect, useState } from "react"
import { Check, Trash2, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@workspace/ui/components/select"
import { Textarea } from "@workspace/ui/components/textarea"
import { NS } from "../activities.constants"
import { combine, dateOf, timeOf } from "../activities.utils"
import type { Activity, ActivityCategory, ActivityInput } from "../activities.types"
import { Button } from "@workspace/ui/components/button"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  activity: Activity | null
  defaultDate: string
  categories: ActivityCategory[]
  onSave: (input: ActivityInput) => Promise<void>
  onDelete: () => Promise<void>
}

const NONE = "none"

export function ActivityDialog({ open, onOpenChange, activity, defaultDate, categories, onSave, onDelete }: Props) {
  const { t } = useT(NS)
  const [title, setTitle] = useState("")
  const [categoryId, setCategoryId] = useState(NONE)
  const [date, setDate] = useState(defaultDate)
  const [allDay, setAllDay] = useState(false)
  const [start, setStart] = useState("09:00")
  const [end, setEnd] = useState("")
  const [location, setLocation] = useState("")
  const [description, setDescription] = useState("")
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    setTitle(activity?.title ?? "")
    setCategoryId(activity?.categoryId ?? NONE)
    setDate(activity ? dateOf(activity.startAt) : defaultDate)
    setAllDay(activity?.isAllDay ?? false)
    setStart(activity && !activity.isAllDay ? timeOf(activity.startAt) : "09:00")
    setEnd(activity?.endAt && !activity.isAllDay ? timeOf(activity.endAt) : "")
    setLocation(activity?.location ?? "")
    setDescription(activity?.description ?? "")
  }, [open, activity, defaultDate])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    setBusy(true)
    try {
      await onSave({
        title: title.trim(),
        categoryId: categoryId === NONE ? null : categoryId,
        description: description.trim() || null,
        location: location.trim() || null,
        isAllDay: allDay,
        startAt: combine(date, allDay ? "00:00" : start),
        endAt: !allDay && end ? combine(date, end) : null,
      })
      onOpenChange(false)
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!window.confirm(t("dialog.confirmDelete"))) return
    setBusy(true)
    try {
      await onDelete()
      onOpenChange(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{activity ? t("dialog.editTitle") : t("dialog.newTitle")}</DialogTitle>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="a-title">{t("dialog.title")}</Label>
            <Input id="a-title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>{t("dialog.category")}</Label>
              <Select value={categoryId} onValueChange={value => setCategoryId(value || NONE)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>{t("dialog.noCategory")}</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="a-date">{t("dialog.date")}</Label>
              <Input id="a-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Checkbox id="a-all" checked={allDay} onCheckedChange={(v) => setAllDay(v === true)} />
            <Label htmlFor="a-all">{t("dialog.allDay")}</Label>
          </div>

          {!allDay && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="a-start">{t("dialog.start")}</Label>
                <Input id="a-start" type="time" value={start} onChange={(e) => setStart(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="a-end">{t("dialog.end")}</Label>
                <Input id="a-end" type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="a-loc">{t("dialog.location")}</Label>
            <Input id="a-loc" value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="a-desc">{t("dialog.description")}</Label>
            <Textarea id="a-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
          </div>

          <DialogFooter className="gap-2 sm:justify-end">
            {activity && (
              <Button type="button" variant="outline" className="text-destructive sm:mr-auto" onClick={remove} disabled={busy}>
                <Trash2 className="size-4" />
                {t("dialog.delete")}
              </Button>
            )}
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
              <X className="size-4" />
              {t("dialog.cancel")}
            </Button>
            <Button type="submit" disabled={busy}>
              <Check className="size-4" />
              {t("dialog.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
