"use client"

import { useEffect, useRef, useState } from "react"
import { Camera, Check, RotateCcw, Timer, X } from "lucide-react"
import { useT } from "next-i18next/client"
import toast from "react-hot-toast"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { cn } from "@workspace/ui/lib/utils"
import { LoadError } from "@/components/common/load-error"
import { useCamera } from "../hooks/use-camera"
import { CAMERA_TIMERS, isMirror, takePhoto, type CameraTimer } from "../items.camera"
import { NS } from "../items.constants"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The user kept this photo. */
  onSave: (photo: File) => void
}

/** Takes photos with the camera of the device. Nothing leaves the device before "save". */
export function CameraDialog({ open, onOpenChange, onSave }: Props) {
  const { t } = useT(NS)
  // Kept here, so it is the same when the camera is opened again.
  const [timer, setTimer] = useState<CameraTimer>(0)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t("camera.title")}</DialogTitle>
          <DialogDescription>{t("camera.hint")}</DialogDescription>
        </DialogHeader>
        <CameraBody timer={timer} onTimerChange={setTimer} onSave={onSave} />
      </DialogContent>
    </Dialog>
  )
}

interface BodyProps {
  timer: CameraTimer
  onTimerChange: (timer: CameraTimer) => void
  onSave: (photo: File) => void
}

interface Photo {
  file: File
  url: string
}

function CameraBody({ timer, onTimerChange, onSave }: BodyProps) {
  const { t } = useT(NS)
  const { stream, cameras, problem, deviceId, choose, retry } = useCamera()
  const video = useRef<HTMLVideoElement>(null)
  const [size, setSize] = useState({ width: 16, height: 9 })
  const [isReady, setIsReady] = useState(false)
  /** Seconds left before the photo is taken. */
  const [left, setLeft] = useState<number | null>(null)
  const [photo, setPhoto] = useState<Photo | null>(null)

  useEffect(() => {
    if (video.current) video.current.srcObject = stream
  }, [stream])

  // The picture is freed when another one takes its place, or the window closes.
  useEffect(() => () => {
    if (photo) URL.revokeObjectURL(photo.url)
  }, [photo])

  const shoot = async () => {
    setLeft(null)
    if (!video.current || !stream) return
    try {
      const file = await takePhoto(video.current)
      setPhoto({ file, url: URL.createObjectURL(file) })
    } catch {
      toast.error(t("camera.photoError"))
    }
  }

  useEffect(() => {
    if (left === null) return
    const tick = setTimeout(() => (left > 1 ? setLeft(left - 1) : void shoot()), 1000)
    return () => clearTimeout(tick)
    // shoot is new on every render; only the second that is left starts the next one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left])

  if (problem) return <LoadError message={t(`camera.problem.${problem}`)} onRetry={retry} />

  const isCounting = left !== null
  const canShoot = stream !== null && isReady
  // As large as fits, in the shape of the picture.
  const frame = { aspectRatio: `${size.width} / ${size.height}`, width: `min(100%, calc(50dvh * ${size.width / size.height}))` }

  return (
    <div className="space-y-4">
      <div className="relative mx-auto overflow-hidden rounded-xl bg-muted" style={frame}>
        <video
          ref={video}
          autoPlay
          muted
          playsInline
          aria-label={t("camera.live")}
          onLoadedMetadata={({ currentTarget }) => setSize({ width: currentTarget.videoWidth || 16, height: currentTarget.videoHeight || 9 })}
          onPlaying={() => setIsReady(true)}
          onEmptied={() => setIsReady(false)}
          className={cn("size-full object-contain", stream && isMirror(stream) && "-scale-x-100")}
        />
        {!canShoot && (
          <p className="absolute inset-0 grid place-items-center p-6 text-center text-muted-foreground">{t("camera.starting")}</p>
        )}
        {canShoot && !photo && <Viewfinder />}
        {isCounting && (
          <p role="timer" aria-live="assertive" className="absolute inset-0 grid place-items-center">
            <span className="grid size-28 place-items-center rounded-full bg-popover/80 text-6xl font-semibold text-popover-foreground">{left}</span>
          </p>
        )}
        {photo && (
          <>
            {/* A picture of this device, not sent yet: next/image could not read it. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.url} alt={t("camera.taken")} className="absolute inset-0 size-full bg-muted object-contain" />
            {/* The flash */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 animate-out bg-primary-foreground duration-500 fill-mode-forwards fade-out-0 motion-reduce:hidden"
            />
          </>
        )}
      </div>

      {photo ? (
        <div className="flex flex-wrap justify-center gap-2">
          <Button type="button" variant="outline" onClick={() => setPhoto(null)}>
            <RotateCcw className="size-4" aria-hidden="true" />
            {t("camera.retake")}
          </Button>
          <Button
            type="button"
            onClick={() => {
              onSave(photo.file)
              setPhoto(null)
            }}
          >
            <Check className="size-4" aria-hidden="true" />
            {t("camera.save")}
          </Button>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4">
          <button
            type="button"
            aria-label={t(isCounting ? "camera.stopTimer" : "camera.shoot")}
            disabled={!canShoot}
            onClick={() => (isCounting ? setLeft(null) : timer > 0 ? setLeft(timer) : void shoot())}
            className="grid size-16 place-items-center rounded-full border-4 border-primary transition-transform outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-95 disabled:opacity-50"
          >
            <span className="grid size-12 place-items-center rounded-full bg-primary text-primary-foreground">
              {isCounting ? <X className="size-6" /> : <Camera className="size-6" />}
            </span>
          </button>
          <div className="flex flex-wrap items-center justify-center gap-1.5" role="group" aria-label={t("camera.timer")}>
            <Timer className="size-4 text-muted-foreground" aria-hidden="true" />
            {CAMERA_TIMERS.map((seconds) => (
              <Button
                key={seconds}
                type="button"
                size="sm"
                variant={seconds === timer ? "default" : "outline"}
                aria-pressed={seconds === timer}
                disabled={isCounting}
                onClick={() => onTimerChange(seconds)}
              >
                {seconds === 0 ? t("camera.rightAway") : t("camera.seconds", { seconds })}
              </Button>
            ))}
          </div>
          {cameras.length > 1 && (
            <NativeSelect
              aria-label={t("camera.device")}
              className="w-full max-w-xs"
              value={deviceId}
              disabled={isCounting || !stream}
              onChange={(event) => choose(event.target.value)}
            >
              {cameras.map((camera, index) => (
                <NativeSelectOption key={camera.deviceId} value={camera.deviceId}>
                  {camera.label || `${t("camera.device")} ${index + 1}`}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          )}
        </div>
      )}
    </div>
  )
}

const CORNERS = [
  "top-4 left-4 border-t-2 border-l-2",
  "top-4 right-4 border-t-2 border-r-2",
  "bottom-4 left-4 border-b-2 border-l-2",
  "right-4 bottom-4 border-r-2 border-b-2",
]

/** The marks of a camera screen. They are not in the photo. */
function Viewfinder() {
  return CORNERS.map((corner) => (
    <span key={corner} aria-hidden="true" className={cn("pointer-events-none absolute size-7 border-primary-foreground/80", corner)} />
  ))
}
