"use client"

import { useState } from "react"
import { Check, Pencil, Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { GOAL_PROGRESS_MAX, GOAL_PROGRESS_MIN, GOAL_PROGRESS_STEP } from "@workspace/shared/schema/personal-growth"
import { NS } from "../goals.constants"
import { formatMomentDay } from "@/lib/dates/dates"
import { formatDate } from "../goals.utils"
import type { Goal } from "../goals.types"
import { GoalDue } from "./goal-due"
import { GoalStatusBadge } from "./goal-status-badge"

interface Props {
    goal: Goal | null
    onClose: () => void
    onUpdateProgress: (progress: number, note: string | null) => Promise<void>
    onEdit: () => void
    onDelete: () => Promise<void>
}

export function GoalDetailDialog({ goal, onClose, onUpdateProgress, onEdit, onDelete }: Props) {
    const { t } = useT(NS)
    const [value, setValue] = useState(0)
    const [note, setNote] = useState("")
    const [busy, setBusy] = useState(false)
    const [confirming, setConfirming] = useState(false)

    // Start from the goal's progress with an empty note whenever another goal (or a new
    // progress value) is shown. Set during render: React's "adjust state when a prop
    // changes" pattern.
    const goalKey = goal ? `${goal.id}:${goal.progress}` : null
    const [syncedKey, setSyncedKey] = useState<string | null | undefined>(undefined)
    if (syncedKey !== goalKey) {
        setSyncedKey(goalKey)
        if (goal) {
            setValue(goal.progress)
            setNote("")
        }
    }

    const saveProgress = async () => {
        setBusy(true)
        try {
            await onUpdateProgress(value, note.trim() || null)
        } catch {
            // The error toast is already shown; keep the dialog open.
        } finally {
            setBusy(false)
        }
    }

    const logs = goal?.progressLogs ?? []

    return (
        <>
            <Dialog open={goal !== null} onOpenChange={(o) => !o && onClose()}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
                    {goal && (
                        <>
                            <DialogHeader className="items-start gap-2 text-left">
                                <GoalStatusBadge status={goal.status} />
                                <DialogTitle className="text-xl leading-snug">{goal.title}</DialogTitle>
                            </DialogHeader>

                            {goal.description && <p className="text-muted-foreground">{goal.description}</p>}

                            <div className="grid grid-cols-1 gap-1 text-[13px] text-muted-foreground sm:grid-cols-2 sm:gap-3">
                                <span>
                                    {t("form.start")}: {formatDate(goal.startDate)}
                                </span>
                                <span>
                                    {t("form.target")}: {formatDate(goal.targetDate)}
                                </span>
                            </div>

                            <div className="space-y-3 rounded-xl bg-muted/50 p-3.5">
                                <div className="flex items-center justify-between">
                                    <span className="text-3xl font-bold">{goal.progress}%</span>
                                    <span className="text-[13px] text-muted-foreground">
                                        <GoalDue goal={goal} />
                                    </span>
                                </div>
                                <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                                    <div className="h-full rounded-full bg-primary" style={{ width: `${goal.progress}%` }} />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="g-range">
                                        {t("detail.updateProgress")}: <b>{value}%</b>
                                    </Label>
                                    <input
                                        id="g-range"
                                        type="range"
                                        min={GOAL_PROGRESS_MIN}
                                        max={GOAL_PROGRESS_MAX}
                                        step={GOAL_PROGRESS_STEP}
                                        value={value}
                                        onChange={(e) => setValue(Number(e.target.value))}
                                        className="h-7 w-full cursor-pointer accent-primary"
                                    />
                                    <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("detail.notePlaceholder")} />
                                </div>

                                <div className="flex justify-end">
                                    <Button size="sm" onClick={saveProgress} disabled={busy}>
                                        <Check className="size-4" />
                                        {t("save")}
                                    </Button>
                                </div>
                            </div>

                            <div>
                                <h3 className="mb-2 text-[15px] font-semibold">{t("detail.history")}</h3>
                                {logs.length === 0 ? (
                                    <small className="text-muted-foreground">{t("detail.noHistory")}</small>
                                ) : (
                                    <ul className="space-y-3">
                                        {logs.map((l) => (
                                            <li key={l.id} className="grid grid-cols-[14px_1fr] gap-2.5">
                                                <span className="mt-1.5 size-2.5 rounded-full bg-primary" />
                                                <div>
                                                    <b>
                                                        {l.previousProgress}% → {l.progress}%
                                                    </b>
                                                    <small className="block text-muted-foreground">
                                                        {formatMomentDay(l.createdAt)}
                                                        {l.note ? ` · ${l.note}` : ""}
                                                    </small>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>

                            <div className="flex flex-wrap justify-end gap-2.5">
                                <Button variant="outline" size="sm" className="border-destructive text-destructive" onClick={() => setConfirming(true)} disabled={busy}>
                                    <Trash2 className="size-4" />
                                    {t("delete")}
                                </Button>
                                <Button variant="outline" size="sm" onClick={onEdit} disabled={busy}>
                                    <Pencil className="size-4" />
                                    {t("edit")}
                                </Button>
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            {/* When deleting fails the error toast is already shown, and the question stays open. */}
            <ConfirmDialog
                open={confirming}
                onOpenChange={setConfirming}
                title={t("confirmDelete")}
                description={t("confirmTrash")}
                confirmLabel={t("delete")}
                cancelLabel={t("cancel")}
                variant="destructive"
                onConfirm={onDelete}
            />
        </>
    )
}
