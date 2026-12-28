"use client"

import { useEffect, useState } from "react"
import { cameraProblemOf, closeCamera, openCamera, type CameraProblem } from "../items.camera"

/** The camera is on while the component that uses this is on the screen, and off as soon as it is not. */
export function useCamera() {
  // A new object opens the camera again: another device, or another try.
  const [request, setRequest] = useState<{ deviceId?: string }>({})
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([])
  const [problem, setProblem] = useState<CameraProblem | null>(null)

  useEffect(() => {
    let isClosed = false
    let opened: MediaStream | null = null

    const start = async () => {
      try {
        const camera = await openCamera(request.deviceId)
        if (isClosed) return closeCamera(camera) // closed while the browser was asking
        opened = camera
        // Unplugged, or no longer allowed.
        camera.getVideoTracks()[0]?.addEventListener("ended", () => {
          if (isClosed) return
          setStream(null)
          setProblem("notFound")
        })
        setStream(camera)
        // Their names are known only after the user has allowed the camera.
        const devices = await navigator.mediaDevices.enumerateDevices()
        if (!isClosed) setCameras(devices.filter(({ kind }) => kind === "videoinput"))
      } catch (error) {
        if (!isClosed && !opened) setProblem(cameraProblemOf(error))
      }
    }
    void start()
    return () => {
      isClosed = true
      if (opened) closeCamera(opened)
    }
  }, [request])

  const open = (deviceId?: string) => {
    setStream(null)
    setProblem(null)
    setRequest({ deviceId })
  }
  return {
    stream,
    cameras,
    problem,
    deviceId: stream?.getVideoTracks()[0]?.getSettings().deviceId ?? request.deviceId ?? "",
    choose: (deviceId: string) => open(deviceId),
    retry: () => open(),
  }
}
