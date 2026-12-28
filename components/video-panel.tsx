"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Download } from "lucide-react"
import { toast } from "sonner"
import Segmented from "@/components/segmented"
import { SliderField, ToggleField } from "@/components/dial-controls"
import { Button } from "@/components/ui/button"
import { currentDocument } from "@/lib/session"
import { canMakeVideo, createFrameRenderer, renderVideo, type FrameRenderer } from "@/lib/video"

const FORMATS = {
  wide: { label: "Wide", width: 1920, height: 1080, hint: "YouTube, slides" },
  square: { label: "Square", width: 1080, height: 1080, hint: "Feed posts" },
  tall: { label: "Tall", width: 1080, height: 1920, hint: "Stories, Reels, Shorts" },
} as const
type Format = keyof typeof FORMATS

const FORMAT_OPTIONS = (Object.keys(FORMATS) as Format[]).map((value) => ({ value, label: FORMATS[value].label }))
const FPS_OPTIONS = [
  { value: "60", label: "60 fps" },
  { value: "30", label: "30 fps" },
] as const

/** The document as a video: what plays here is exactly what gets saved. */
export default function VideoPanel() {
  // Taken once per opening, so the preview and the file can't disagree
  const [doc] = useState(currentDocument)
  const [format, setFormat] = useState<Format>("wide")
  const [fps, setFps] = useState<(typeof FPS_OPTIONS)[number]["value"]>("60")
  const [zoom, setZoom] = useState(doc.mode === "text" ? 2 : 1)
  const [transparent, setTransparent] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const [duration, setDuration] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const { width, height, hint } = FORMATS[format]
  const options = useMemo(() => ({ width, height, zoom, transparent }), [width, height, zoom, transparent])

  // Live preview: the same renderer, on a smaller canvas, looping
  useEffect(() => {
    let renderer: FrameRenderer | null = null
    let frame = 0
    let live = true
    void createFrameRenderer(doc, options).then((r) => {
      if (!live) return r.destroy()
      renderer = r
      setDuration(r.duration)
      const start = performance.now()
      const tick = () => {
        if (canvasRef.current) r.draw(canvasRef.current, ((performance.now() - start) / 1000) % r.duration)
        frame = requestAnimationFrame(tick)
      }
      tick()
    })
    return () => {
      live = false
      cancelAnimationFrame(frame)
      renderer?.destroy()
    }
  }, [doc, options])

  useEffect(() => () => abortRef.current?.abort(), [])

  const save = async () => {
    const controller = new AbortController()
    abortRef.current = controller
    setProgress(0)
    try {
      const { blob, extension } = await renderVideo(doc, { ...options, fps: Number(fps), onProgress: setProgress, signal: controller.signal })
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = `text-animation-${width}x${height}.${extension}`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
      toast.success("Video saved", { description: `${link.download}, ${(blob.size / 1_048_576).toFixed(1)} MB` })
    } catch (error) {
      if (!controller.signal.aborted) {
        toast.error("The video couldn't be made.", { description: error instanceof Error ? error.message : undefined })
      }
    } finally {
      abortRef.current = null
      setProgress(null)
    }
  }

  const busy = progress !== null
  const supported = canMakeVideo()

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto sm:flex-row sm:overflow-hidden">
      <div className="well flex min-h-60 min-w-0 flex-1 items-center justify-center rounded-lg p-4">
        <canvas
          ref={canvasRef}
          width={width / 2}
          height={height / 2}
          role="img"
          aria-label="Video preview"
          className="max-h-full max-w-full rounded-md shadow-[0_0_0_1px_var(--border)]"
          style={{ aspectRatio: `${width} / ${height}`, ...(transparent ? { background: "repeating-conic-gradient(var(--muted) 0 25%, var(--card) 0 50%) 0 0 / 20px 20px" } : {}) }}
        />
      </div>

      <div className="flex shrink-0 flex-col gap-4 sm:w-64">
        <fieldset disabled={busy} className="flex flex-col gap-1.5 disabled:pointer-events-none disabled:opacity-50">
          <Segmented label="Shape" value={format} options={FORMAT_OPTIONS} onChange={setFormat} />
          <p className="mb-2 px-1 text-xs text-muted-foreground">{hint} · <span className="font-mono text-[11px] tnum">{width}×{height}</span></p>
          <SliderField label="Zoom" value={zoom} min={0.5} max={5} step={0.1} onChange={setZoom} suffix="×" />
          <ToggleField label="Transparent" checked={transparent} onChange={setTransparent} />
          <Segmented label="Frame rate" size="sm" value={fps} options={FPS_OPTIONS} onChange={setFps} />
        </fieldset>

        <div className="mt-auto flex flex-col gap-2">
          {!supported ? (
            <p role="status" className="text-xs text-warning">This browser can&apos;t make videos. Try a recent Chrome, Edge or Safari.</p>
          ) : busy ? (
            <>
              <div className="well h-2 overflow-hidden rounded-full" role="progressbar" aria-label="Making the video" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
                <div className="h-full origin-left bg-primary" style={{ transform: `scaleX(${progress})` }} />
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="tnum">Making the video, {Math.round(progress * 100)}%</span>
                <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => abortRef.current?.abort()}>Cancel</Button>
              </div>
            </>
          ) : (
            <>
              <p className="text-xs text-muted-foreground">
                {duration.toFixed(1)}s, {transparent ? "WebM with a see-through background for video editors" : "MP4"}. Made on your device.
              </p>
              <Button onClick={save} className="h-10 gap-2 text-[13px]"><Download /> Save video</Button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
