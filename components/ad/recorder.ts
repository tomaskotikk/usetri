/**
 * Records the ad straight to an MP4 in the browser.
 *
 * The scene is live DOM (framer-motion, SVG), so it can't be rendered offline. We
 * capture this very tab, crop each frame to the stage, scale it to the exact
 * export size on a canvas, and encode that canvas ourselves with WebCodecs.
 *
 * Why not MediaRecorder: Chrome's MediaRecorder writes *fragmented* MP4 with no
 * duration in the header, which Instagram rejects as "Media type invalid".
 * Mediabunny writes a regular, fast-start MP4 (H.264 + AAC) that every platform takes.
 */
import {
  BufferTarget,
  CanvasSource,
  MediaStreamAudioTrackSource,
  Mp4OutputFormat,
  Output,
  QUALITY_VERY_HIGH,
} from 'mediabunny'

export const canRecord = () =>
  typeof window !== 'undefined' &&
  !!navigator.mediaDevices?.getDisplayMedia &&
  typeof VideoEncoder !== 'undefined'

/** Asks to share this tab. Call from a click — browsers require a gesture. */
export async function captureThisTab() {
  return navigator.mediaDevices.getDisplayMedia({
    // Asking for far more pixels than the window has makes Chrome re-render the
    // captured tab at a higher scale, so the scaled-down stage comes out sharp.
    video: { frameRate: 60, width: { ideal: 3840 }, height: { ideal: 2160 } },
    audio: false,
    // Chrome: offer the current tab first and skip the "share another tab" nag.
    preferCurrentTab: true,
    selfBrowserSurface: 'include',
    surfaceSwitching: 'exclude',
  } as DisplayMediaStreamOptions)
}

export interface Recording {
  /** Resolves with the finished file once `stop()` is called. */
  done: Promise<{ blob: Blob; sharpness: number }>
  stop: () => void
}

export function recordStage({
  tab,
  stage,
  width,
  height,
  audio,
  fps = 30,
}: {
  tab: MediaStream
  stage: HTMLElement
  width: number
  height: number
  audio?: MediaStream | null
  fps?: number
}): Recording {
  const video = document.createElement('video')
  video.srcObject = tab
  video.muted = true
  video.playsInline = true
  void video.play()

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'

  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    target: new BufferTarget(),
  })
  const frames = new CanvasSource(canvas, { codec: 'avc', quality: QUALITY_VERY_HIGH, keyFrameInterval: 1 })
  output.addVideoTrack(frames, { frameRate: fps })

  const audioTrack = audio?.getAudioTracks()[0]
  if (audioTrack) {
    output.addAudioTrack(new MediaStreamAudioTrackSource(audioTrack, { codec: 'aac', quality: QUALITY_VERY_HIGH }))
  }

  /** Captured source pixels per output pixel; below ~0.9 the file is upscaled and soft. */
  let sharpness = 1
  let running = true
  let busy = false
  let frame = 0
  let started = 0
  const ready = output.start()

  const draw = (now: number) => {
    if (!running) return
    requestAnimationFrame(draw)
    if (!video.videoWidth || busy) return
    if (!started) started = now
    // Constant frame rate: only emit when the wall clock has reached the next slot.
    if ((now - started) / 1000 < frame / fps) return

    // Tab frames are viewport-sized; map the stage's CSS box into frame pixels.
    const rect = stage.getBoundingClientRect()
    const kx = video.videoWidth / window.innerWidth
    const ky = video.videoHeight / window.innerHeight
    sharpness = Math.min(sharpness, (rect.width * kx) / width)
    ctx.drawImage(video, rect.left * kx, rect.top * ky, rect.width * kx, rect.height * ky, 0, 0, width, height)

    busy = true
    const t = frame / fps
    frame++
    void ready
      .then(() => frames.add(t, 1 / fps))
      .finally(() => {
        busy = false
      })
  }
  requestAnimationFrame(draw)

  let finish: () => void = () => {}
  const stopped = new Promise<void>((r) => (finish = r))

  const done = (async () => {
    await stopped
    running = false
    // let the last in-flight frame land before closing the file
    while (busy) await new Promise((r) => setTimeout(r, 20))
    await ready
    await output.finalize()
    tab.getTracks().forEach((t) => t.stop())
    video.srcObject = null
    const buffer = (output.target as BufferTarget).buffer!
    return { blob: new Blob([buffer], { type: 'video/mp4' }), sharpness: Math.min(1, sharpness) }
  })()

  return { done, stop: () => finish() }
}

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
