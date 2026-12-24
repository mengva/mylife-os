"use client"

import { useRef, useState } from "react"
import { ImagePlus, LoaderCircle, Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { cn } from "@workspace/ui/lib/utils"
import { MEDIA_IMAGE_MAX_MB, MEDIA_IMAGE_MIME_TYPES, MEDIA_IMAGE_TYPES_LABEL } from "@workspace/shared/schema/media"
import type { Locale } from "@workspace/shared/locale/common"
import { imageFileError, useReleaseObjectUrl } from "@/lib/media/use-image-upload"
import { useProfileAvatar } from "../hooks/use-profile-avatar"
import { NS } from "../profile.constants"
import type { Profile } from "../profile.types"
import { initialsOf } from "../profile.utils"

const FRAME = "size-20 rounded-2xl border-4 border-card"

/** The profile photo (or initials). */
export function ProfileAvatarImage({ profile, src, busy }: { profile: Profile; src: string | null; busy?: boolean }) {
  return (
    <div className="relative shrink-0">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className={cn(FRAME, "bg-tint object-cover")} />
      ) : (
        <div
          aria-hidden="true"
          className={cn(FRAME, "flex items-center justify-center bg-primary text-2xl font-semibold text-primary-foreground")}
        >
          {initialsOf(profile)}
        </div>
      )}
      {busy && (
        <div className="absolute inset-1 grid place-items-center rounded-xl bg-background/60" aria-hidden="true">
          <LoaderCircle className="size-6 animate-spin text-foreground" />
        </div>
      )}
    </div>
  )
}

/** Change and remove buttons; the photo is saved at once. `onPreview` shows the chosen image meanwhile. */
export function ProfileAvatarActions({
  profile,
  locale,
  avatar,
  onPreview,
}: {
  profile: Profile
  locale: Locale
  avatar: ReturnType<typeof useProfileAvatar>
  onPreview: (url: string | null) => void
}) {
  const { t } = useT(NS)
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)

  const choose = async (file: File | undefined) => {
    if (!file) return
    const message = imageFileError("PROFILE_AVATAR", file, locale)
    setError(message)
    if (message) return
    const url = URL.createObjectURL(file)
    onPreview(url)
    await avatar.change(file)
    onPreview(null)
  }

  return (
    <div className="space-y-1.5">
      <input
        ref={input}
        type="file"
        accept={MEDIA_IMAGE_MIME_TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-label={t("avatar.change")}
        onChange={(event) => {
          void choose(event.target.files?.[0])
          event.target.value = ""
        }}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()} disabled={avatar.busy}>
          <ImagePlus className="size-4" />
          {avatar.busy ? t("avatar.saving") : profile.avatar ? t("avatar.change") : t("avatar.add")}
        </Button>
        {profile.avatar && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={() => setConfirming(true)}
            disabled={avatar.busy}
          >
            <Trash2 className="size-4" />
            {t("avatar.remove")}
          </Button>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{t("avatar.hint", { types: MEDIA_IMAGE_TYPES_LABEL, max: MEDIA_IMAGE_MAX_MB })}</p>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t("avatar.confirmTitle")}
        description={t("avatar.confirmDescription")}
        confirmLabel={t("avatar.remove")}
        cancelLabel={t("avatar.cancel")}
        variant="destructive"
        onConfirm={async () => {
          const removed = await avatar.remove()
          if (removed) setConfirming(false)
          return removed
        }}
      />
    </div>
  )
}

/** Holds the preview while a chosen photo uploads, and releases it afterwards. */
export function usePreviewUrl() {
  const [preview, setPreview] = useState<string | null>(null)
  useReleaseObjectUrl(preview)
  return [preview, setPreview] as const
}
