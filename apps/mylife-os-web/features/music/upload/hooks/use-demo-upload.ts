"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { DEMO_AUDIOS, DEMO_SONGS } from "@/lib/music/music-demo-data"
import { DEMO_TICK_MS } from "../upload.constants"
import type { RecentUpload, UploadQueueItem, UploadSettings } from "../upload.types"
import { validateAudioFile } from "../upload.utils"

const initialRecent = (): RecentUpload[] =>
  DEMO_AUDIOS.slice(-5)
    .reverse()
    .map((a) => ({ key: a.id, title: a.title, songId: a.songId, kind: a.kind, sizeBytes: a.sizeBytes }))

/**
 * Upload queue with a simulated upload (demo: files never leave the browser).
 * Files are uploaded one at a time, like the real upload will be.
 */
export function useDemoUpload(onAllDone: () => void) {
  const [queue, setQueue] = useState<UploadQueueItem[]>([])
  const [recent, setRecent] = useState<RecentUpload[]>(initialRecent)
  const [running, setRunning] = useState(false)
  const [settings, setSettings] = useState<UploadSettings>({
    songId: DEMO_SONGS[0]!.id,
    versionNumber: "",
    kind: "DEMO",
    title: "",
    isPrimary: false,
  })
  const uid = useRef(0)
  // Settings captured when "Upload all" is pressed (later edits do not change running uploads).
  const runSettings = useRef(settings)
  const onAllDoneRef = useRef(onAllDone)
  useEffect(() => {
    onAllDoneRef.current = onAllDone
  }, [onAllDone])

  const add = useCallback((files: FileList | File[]) => {
    const items = Array.from(files).map<UploadQueueItem>((file) => ({
      id: ++uid.current,
      name: file.name,
      size: file.size,
      progress: 0,
      state: "waiting",
      error: validateAudioFile(file),
    }))
    setQueue((q) => [...q, ...items])
  }, [])

  const remove = (id: number) => setQueue((q) => q.filter((item) => item.id !== id))
  const clearFinished = () => setQueue((q) => q.filter((item) => item.state !== "done"))

  const start = () => {
    runSettings.current = settings
    setRunning(true)
  }

  // Latest queue for the timer (state updaters must stay free of side effects).
  const queueRef = useRef(queue)
  useEffect(() => {
    queueRef.current = queue
  }, [queue])

  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => {
      const finished: UploadQueueItem[] = []
      let next = queueRef.current.map((item) => {
        if (item.state !== "uploading") return item
        const progress = Math.min(100, item.progress + 8 + Math.random() * 12)
        if (progress < 100) return { ...item, progress }
        const done = { ...item, progress: 100, state: "done" as const }
        finished.push(done)
        return done
      })

      let allDone = false
      if (!next.some((item) => item.state === "uploading")) {
        const waitingIndex = next.findIndex((item) => item.state === "waiting" && !item.error)
        if (waitingIndex >= 0) {
          next = next.map((item, i) => (i === waitingIndex ? { ...item, state: "uploading" as const } : item))
        } else {
          allDone = true
        }
      }

      queueRef.current = next
      setQueue(next)
      if (finished.length) {
        const s = runSettings.current
        const uploaded = finished.map<RecentUpload>((f) => ({
          key: `upload-${f.id}`,
          title: s.title.trim() || f.name,
          songId: s.songId,
          kind: s.kind,
          sizeBytes: f.size,
        }))
        setRecent((r) => [...uploaded, ...r])
      }
      if (allDone) {
        setRunning(false)
        onAllDoneRef.current()
      }
    }, DEMO_TICK_MS)
    return () => clearInterval(timer)
  }, [running])

  return {
    queue,
    recent,
    running,
    settings,
    setSettings,
    add,
    remove,
    clearFinished,
    start,
    waitingCount: queue.filter((item) => item.state === "waiting" && !item.error).length,
    hasFinished: queue.some((item) => item.state === "done"),
  }
}
