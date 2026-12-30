"use client"

import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { Loader2, TriangleAlert, X } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import { Button } from "@workspace/ui/components/button"
import { CloseText } from "@workspace/ui/components/ui-texts"

const Dialog = DialogPrimitive.Root
const DialogTrigger = DialogPrimitive.Trigger
const DialogPortal = DialogPrimitive.Portal
const DialogClose = DialogPrimitive.Close

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className
    )}
    {...props}
  />
))
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName

/** Toasts lie above the dialog: a press on one (e.g. "Undo") is not a press outside the dialog. */
const isOnToast = (event: Event) => event.target instanceof Element && event.target.closest("[data-app-toaster]") !== null

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, onInteractOutside, onEscapeKeyDown, ...props }, ref) => (
  <DialogPortal>
    <DialogOverlay />
    <DialogPrimitive.Content
      ref={ref}
      onInteractOutside={(event) => {
        if (isOnToast(event)) event.preventDefault()
        onInteractOutside?.(event)
      }}
      // This dialog can lie over one of the other library (dialog.tsx), which would close as well.
      onEscapeKeyDown={(event) => {
        event.stopPropagation()
        onEscapeKeyDown?.(event)
      }}
      className={cn(
        "fixed left-1/2 top-1/2 z-50 grid w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 gap-4 rounded-2xl border border-border bg-popover p-6 text-popover-foreground shadow-2xl duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
        className
      )}
      {...props}
    >
      {children}
      <DialogPrimitive.Close
        type="button"
        className="absolute right-4 top-4 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:pointer-events-none"
      >
        <X className="size-4" />
        <span className="sr-only"><CloseText /></span>
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPortal>
))
DialogContent.displayName = DialogPrimitive.Content.displayName

const DialogHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn("flex flex-col space-y-1.5 text-left", className)}
    {...props}
  />
)
DialogHeader.displayName = "DialogHeader"

const DialogFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end",
      className
    )}
    {...props}
  />
)
DialogFooter.displayName = "DialogFooter"

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(
      "text-base font-bold leading-snug tracking-tight text-foreground",
      className
    )}
    {...props}
  />
))
DialogTitle.displayName = DialogPrimitive.Title.displayName

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-sm leading-relaxed text-muted-foreground", className)}
    {...props}
  />
))
DialogDescription.displayName = DialogPrimitive.Description.displayName

// ─────────────────────────────────────────────
// Confirm Dialog
// ─────────────────────────────────────────────

export interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: React.ReactNode
  confirmText?: string
  cancelText?: string
  confirmLabel?: string
  cancelLabel?: string
  onConfirm?: () => void | boolean | Promise<void | boolean>
  variant?: "default" | "destructive"
  isLoading?: boolean
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmText,
  cancelText,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  onConfirm,
  variant = "default",
  isLoading = false,
}: ConfirmDialogProps) {
  const [submitting, setSubmitting] = React.useState(false)
  const busy = isLoading || submitting

  const resolvedConfirmText = confirmText ?? confirmLabel
  const resolvedCancelText = cancelText ?? cancelLabel

  const handleOpenChange = (nextOpen: boolean) => {
    if (busy && !nextOpen) return
    onOpenChange(nextOpen)
  }

  const handleConfirm = async () => {
    if (busy) return
    if (!onConfirm) {
      onOpenChange(false)
      return
    }

    try {
      setSubmitting(true)
      const shouldClose = await onConfirm()
      if (shouldClose !== false) {
        onOpenChange(false)
      }
    } catch {
      // ໃຫ້ caller ຈັດການ toast/error ຂອງຕົນເອງ ແລະ ຄ້າງ dialog ໄວ້ຖ້າຕ້ອງການ
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-150 gap-5 rounded-2xl p-6">
        <DialogHeader className="flex-row items-start gap-3.5 space-y-0 pr-7">
          {variant === "destructive" && (
            <div className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl bg-destructive/15 text-destructive">
              <TriangleAlert className="size-5" aria-hidden="true" />
            </div>
          )}
          <div className="min-w-0 flex-1 space-y-1.5">
            <DialogTitle className="text-base font-bold leading-6">
              {title}
            </DialogTitle>
            {description && (
              <DialogDescription className="text-sm leading-relaxed">
                {description}
              </DialogDescription>
            )}
          </div>
        </DialogHeader>

        <DialogFooter className="pt-1">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={busy}
            className="h-9 rounded-xl px-4 text-sm font-medium"
          >
            {resolvedCancelText}
          </Button>
          <Button
            type="button"
            variant={variant === "destructive" ? "destructive" : "default"}
            onClick={() => void handleConfirm()}
            disabled={busy}
            className="h-9 rounded-xl px-4 text-sm font-semibold"
          >
            {busy && (
              <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
            )}
            {resolvedConfirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
}