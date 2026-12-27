"use client"

import { useState } from "react"
import { Check, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@workspace/ui/components/select"
import { Textarea } from "@workspace/ui/components/textarea"
import { GOAL_PROGRESS_MAX, GOAL_PROGRESS_MIN, GOAL_PROGRESS_STEP } from "@workspace/shared/schema/personal-growth"
import { RequiredMark } from "@/components/common/required-mark"
import { NS, STATUSES } from "../goals.constants"
import { todayDateOnly } from "@/lib/dates/dates"
import { toDateInput } from "../goals.utils"
import type { Goal, GoalInput, GoalStatus } from "../goals.types"

interface Props {
    open: boolean
    onOpenChange: (open: boolean) => void
    goal: Goal | null
    onSave: (input: GoalInput) => Promise<void>
}

export function GoalFormDialog({ open, onOpenChange, goal, onSave }: Props) {
    const { t } = useT(NS)
    const statusItems = STATUSES.map((value) => ({ value, label: t(`status.${value}`) }))
    const [title, setTitle] = useState("")
    const [description, setDescription] = useState("")
    const [status, setStatus] = useState<GoalStatus>("NOT_STARTED")
    const [startDate, setStartDate] = useState("")
    const [targetDate, setTargetDate] = useState("")
    const [progress, setProgress] = useState(0)
    const [busy, setBusy] = useState(false)

    // Fill the fields each time the dialog opens or gets another goal. Set during render:
    // React's "adjust state when a prop changes" pattern.
    const [syncedWith, setSyncedWith] = useState<{ open: boolean; goal: Goal | null } | null>(null)
    if (!syncedWith || syncedWith.open !== open || syncedWith.goal !== goal) {
        setSyncedWith({ open, goal })
        if (open) {
            setTitle(goal?.title ?? "")
            setDescription(goal?.description ?? "")
            setStatus(goal?.status ?? "NOT_STARTED")
            setStartDate(goal ? toDateInput(goal.startDate) : todayDateOnly())
            setTargetDate(toDateInput(goal?.targetDate))
            setProgress(goal?.progress ?? 0)
        }
    }

    const submit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!title.trim()) return
        setBusy(true)
        try {
            await onSave({
                title: title.trim(),
                description: description.trim() || null,
                status,
                startDate: startDate || null,
                targetDate: targetDate || null,
                progress,
            })
            onOpenChange(false)
        } catch {
            // The error toast is already shown; keep the dialog open.
        } finally {
            setBusy(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>{goal ? t("edit") : t("newGoal")}</DialogTitle>
                </DialogHeader>

                <form onSubmit={submit} className="space-y-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="g-title" className="gap-0">
                            {t("form.title")}
                            <RequiredMark />
                        </Label>
                        <Input id="g-title" value={title} onChange={(e) => setTitle(e.target.value)} required />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="g-desc">{t("form.description")}</Label>
                        <Textarea id="g-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
                    </div>

                    <div className="space-y-1.5">
                        <Label>{t("form.status")}</Label>
                        <Select items={statusItems} value={status} onValueChange={(v) => setStatus(v as GoalStatus)}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {statusItems.map((item) => (
                                    <SelectItem key={item.value} value={item.value}>
                                        {item.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="g-start">{t("form.start")}</Label>
                            <Input id="g-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="g-target">{t("form.target")}</Label>
                            <Input id="g-target" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="g-progress">
                            {t("form.progress")}: <b>{progress}%</b>
                        </Label>
                        <input
                            id="g-progress"
                            type="range"
                            min={GOAL_PROGRESS_MIN}
                            max={GOAL_PROGRESS_MAX}
                            step={GOAL_PROGRESS_STEP}
                            value={progress}
                            onChange={(e) => setProgress(Number(e.target.value))}
                            className="h-7 w-full cursor-pointer accent-primary"
                        />
                    </div>

                    <DialogFooter className="gap-2">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
                            <X className="size-4" />
                            {t("cancel")}
                        </Button>
                        <Button type="submit" disabled={busy}>
                            <Check className="size-4" />
                            {t("save")}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
