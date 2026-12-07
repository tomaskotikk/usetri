'use client'

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Download, Loader2, Maximize2, Monitor, Pause, Play, RotateCcw, Smartphone, Volume2, VolumeX } from 'lucide-react'
import { AdScene, CANVAS, type AdFormat } from './AdScene'
import { VIDEOS, beatAt, videoById, videoLength } from './beats'
import { SceneView } from './scenes'
import { AdAudio } from './audio'
import { canRecord, captureThisTab, recordStage, saveBlob } from './recorder'

/** Pushing state at 60fps would re-render the whole scene every frame for nothing. */
const TICK_MS = 50

const noopSubscribe = () => () => {}

const subscribeViewport = (onChange: () => void) => {
  window.addEventListener('resize', onChange)
  return () => window.removeEventListener('resize', onChange)
}
const readViewport = () => `${window.innerWidth}x${window.innerHeight}`
/** Prerender has no window; the real size arrives on hydration. */
const readViewportOnServer = () => '1600x900'

function useViewport() {
  const raw = useSyncExternalStore(subscribeViewport, readViewport, readViewportOnServer)
  const [w, h] = raw.split('x').map(Number)
  return { w, h }
}

export function AdStage({
  clean = false,
  native = false,
  sound = false,
  initialFormat = '16:9',
  initialVideo,
  freezeAt,
}: {
  clean?: boolean
  native?: boolean
  sound?: boolean
  initialFormat?: AdFormat
  initialVideo?: string
  /** Opens paused at this many ms, for checking a single frame. */
  freezeAt?: number
}) {
  const [format, setFormat] = useState<AdFormat>(initialFormat)
  const [videoId, setVideoId] = useState(videoById(initialVideo).id)
  const video = videoById(videoId)
  const totalMs = videoLength(video)
  const [playing, setPlaying] = useState(freezeAt === undefined)
  const [elapsed, setElapsed] = useState(freezeAt ?? 0)
  /** Bumped on restart so a scene remounts and replays its entrances. */
  const [run, setRun] = useState(0)
  const [chrome, setChrome] = useState(!clean)
  const [nativeScale, setNativeScale] = useState(native)
  const [soundOn, setSoundOn] = useState(false)
  const [rec, setRec] = useState<'idle' | 'rec' | 'saving'>('idle')
  const [recError, setRecError] = useState<string | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const recordable = useSyncExternalStore(noopSubscribe, canRecord, () => false)

  const accumulated = useRef(freezeAt ?? 0)
  const lastFrame = useRef<number | null>(null)
  const lastPush = useRef(0)
  const audio = useRef<AdAudio | null>(null)
  const lastCued = useRef(-1)

  const viewport = useViewport()
  const canvas = CANVAS[format]
  const scale = nativeScale ? 1 : Math.min(viewport.w / canvas.w, viewport.h / canvas.h)
  const { index, progress } = video.kind === 'phone' ? beatAt(video.beats, elapsed) : { index: 0, progress: 0 }
  const sceneT = elapsed % totalMs
  const loop = Math.floor(elapsed / totalMs)
  const passed = video.kind === 'scene' ? video.cues.filter((c) => c.at <= sceneT).length : 0

  useEffect(() => {
    if (!playing) {
      lastFrame.current = null
      return
    }
    let raf = 0
    const tick = (t: number) => {
      if (lastFrame.current === null) lastFrame.current = t
      accumulated.current += t - lastFrame.current
      lastFrame.current = t
      if (t - lastPush.current >= TICK_MS) {
        lastPush.current = t
        setElapsed(accumulated.current)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      lastFrame.current = null
    }
  }, [playing])

  const restart = useCallback(() => {
    accumulated.current = 0
    lastFrame.current = null
    lastCued.current = -1
    audio.current?.resetMusic()
    setElapsed(0)
    setRun((r) => r + 1)
  }, [setElapsed, setRun])

  /** Audio can only start from a user gesture, so this always runs from a click or key. */
  const toggleSound = useCallback(async () => {
    if (soundOn) {
      audio.current?.stopMusic()
      setSoundOn(false)
      return
    }
    if (!audio.current) audio.current = new AdAudio()
    await audio.current.resume()
    audio.current.resetMusic()
    audio.current.startMusic()
    lastCued.current = -1
    setSoundOn(true)
  }, [soundOn, setSoundOn])

  useEffect(() => () => audio.current?.close(), [])

  // One cue per beat, fired the moment the beat changes.
  useEffect(() => {
    if (!soundOn || !playing || video.kind !== 'phone') return
    if (lastCued.current === index) return
    lastCued.current = index
    audio.current?.cue(video.beats[index].screen)
  }, [index, soundOn, playing, video])

  // Scenes carry their own cue list; fire every cue the clock has passed since last tick.
  useEffect(() => {
    if (!soundOn || !playing || video.kind !== 'scene') return
    const last = lastCued.current
    if (last === passed) return
    // Fresh start: only the newest cue, never a burst of everything already behind us.
    const from = last < 0 ? Math.max(0, passed - 1) : passed < last ? 0 : last
    for (let i = from; i < passed; i++) audio.current?.cue(video.cues[i].cue)
    lastCued.current = passed
  }, [passed, soundOn, playing, video])

  useEffect(() => {
    if (!soundOn) return
    if (playing) audio.current?.startMusic()
    else audio.current?.stopMusic()
  }, [playing, soundOn])

  const pickFormat = useCallback(
    (next: AdFormat) => {
      setFormat(next)
      restart()
    },
    [restart],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault()
        setPlaying((p) => !p)
      }
      if (e.key === 'r') restart()
      if (e.key === 'c') setChrome((c) => !c)
      if (e.key === 'm') void toggleSound()
      if (e.key === 'f') pickFormat(format === '16:9' ? '9:16' : '16:9')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [restart, pickFormat, toggleSound, format])

  /**
   * One full loop of the chosen video, recorded from this tab and saved as a file
   * at the exact export size of the chosen format.
   */
  const download = async () => {
    if (rec !== 'idle' || !stageRef.current) return
    setRecError(null)
    let tab: MediaStream
    try {
      tab = await captureThisTab()
    } catch {
      setRecError('Nahrávání zrušeno. V dialogu vyber „Tato karta“.')
      return
    }

    setChrome(false)
    setPlaying(true)
    setRec('rec')
    // Two frames for the bar to vanish before the first frame is taken.
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))

    const recording = recordStage({
      tab,
      stage: stageRef.current,
      width: canvas.w,
      height: canvas.h,
      audio: soundOn ? audio.current?.stream : null,
    })
    restart()

    // Stop after one loop, or earlier if the user ends sharing from the browser bar.
    const timer = window.setTimeout(recording.stop, totalMs + 200)
    tab.getVideoTracks()[0]?.addEventListener('ended', () => {
      window.clearTimeout(timer)
      recording.stop()
    })

    const { blob, sharpness } = await recording.done
    setRec('saving')
    saveBlob(blob, `usetri-${video.id}-${format === '16:9' ? '1920x1080' : '1080x1920'}.mp4`)
    if (sharpness < 0.9)
      setRecError(
        `Video se nahrálo jen v ${Math.round(sharpness * 100)} % ostrosti. Dej prohlížeč na celou obrazovku (F11) a stáhni znovu.`,
      )
    setRec('idle')
    setChrome(true)
  }

  const tab = (value: AdFormat, Icon: typeof Monitor, label: string, title: string) => (
    <button
      onClick={() => pickFormat(value)}
      title={title}
      className={`h-9 px-3 rounded-xl text-[12px] font-semibold transition ${
        format === value ? 'bg-[#00d99a] text-[#00251a]' : 'bg-white/10 hover:bg-white/20'
      }`}
    >
      <span className="flex items-center gap-1.5">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </span>
    </button>
  )

  return (
    <div className="h-full w-full grid place-items-center overflow-auto">
      <div ref={stageRef} style={{ width: canvas.w * scale, height: canvas.h * scale }} className="relative shrink-0">
        <div
          style={{
            width: canvas.w,
            height: canvas.h,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
          className="absolute top-0 left-0"
        >
          {video.kind === 'phone' ? (
            <AdScene key={video.id} beats={video.beats} index={index} progress={progress} format={format} />
          ) : (
            <SceneView key={`${video.id}-${run}-${loop}`} id={video.scene} t={sceneT} format={format} />
          )}
        </div>
      </div>

      {chrome && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1.5 rounded-2xl bg-[#11151d]/95 backdrop-blur border border-white/10 px-2.5 py-2 text-white shadow-2xl">
          <button
            onClick={() => setPlaying((p) => !p)}
            className="h-9 w-9 grid place-items-center rounded-xl bg-white/10 hover:bg-white/20 transition"
            title="Přehrát / pauza (mezerník)"
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <button
            onClick={restart}
            className="h-9 w-9 grid place-items-center rounded-xl bg-white/10 hover:bg-white/20 transition"
            title="Od začátku (R)"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <span className="mx-1 h-6 w-px bg-white/15" />

          {VIDEOS.map((v) => (
            <button
              key={v.id}
              onClick={() => {
                setVideoId(v.id)
                restart()
              }}
              title={v.note}
              className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                v.id === video.id ? 'bg-white text-[#050b1a]' : 'bg-white/10 hover:bg-white/20'
              }`}
            >
              {v.label}
            </button>
          ))}
          <span className="mx-1 h-5 w-px bg-white/15" />
          {tab('16:9', Monitor, '16:9', 'YouTube, web, X')}
          {tab('9:16', Smartphone, '9:16', 'Reels, TikTok, Stories')}

          <span className="mx-1 h-6 w-px bg-white/15" />

          <button
            onClick={() => void toggleSound()}
            className={`h-9 w-9 grid place-items-center rounded-xl transition ${
              soundOn ? 'bg-[#00d99a] text-[#00251a]' : 'bg-white/10 hover:bg-white/20'
            }`}
            title="Zvuk a hudba (M)"
          >
            {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          <button
            onClick={() => setNativeScale((n) => !n)}
            className={`h-9 w-9 grid place-items-center rounded-xl transition ${
              nativeScale ? 'bg-[#00d99a] text-[#00251a]' : 'bg-white/10 hover:bg-white/20'
            }`}
            title={`1:1 — ${canvas.w}x${canvas.h} px`}
          >
            <Maximize2 className="h-4 w-4" />
          </button>

          <span className="mx-1 h-6 w-px bg-white/15" />

          {recordable && (
            <button
              onClick={() => void download()}
              disabled={rec !== 'idle'}
              className="flex h-9 items-center gap-1.5 rounded-xl bg-[#00d99a] px-3 text-[12px] font-bold text-[#00251a] transition hover:bg-[#7cf3ce] disabled:opacity-60"
              title={`Nahraje jednu smyčku a stáhne ${canvas.w}×${canvas.h}${soundOn ? ' se zvukem' : ' bez zvuku (zapni M)'}`}
            >
              {rec === 'idle' ? <Download className="h-4 w-4" /> : <Loader2 className="h-4 w-4 animate-spin" />}
              {rec === 'idle' ? 'Stáhnout MP4' : 'Nahrávám…'}
            </button>
          )}

          <span className="px-2.5 font-mono text-[11px] text-white/55 tabular-nums">
            {((elapsed % totalMs) / 1000).toFixed(1)}s / {(totalMs / 1000).toFixed(1)}s · {Math.round(scale * 100)} %
          </span>
          <span className="pr-1.5 text-[11px] text-white/35">C skryje lištu</span>
        </div>
      )}

      {recError && chrome && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-[#11151d]/95 border border-white/10 px-4 py-2.5 text-[13px] text-white">
          {recError}
        </div>
      )}

      {sound && !soundOn && (
        <button
          onClick={() => {
            void toggleSound().then(restart)
          }}
          className="fixed inset-0 z-[60] grid place-items-center bg-[#0b0d12]/85 backdrop-blur-sm text-white"
        >
          <span className="flex flex-col items-center gap-4">
            <span className="h-20 w-20 rounded-full bg-[#00d99a] grid place-items-center">
              <Volume2 className="h-8 w-8 text-[#00251a]" />
            </span>
            <span className="text-[17px] font-semibold">Spustit se zvukem</span>
            <span className="text-[13px] text-white/45">Prohlížeč vyžaduje jedno kliknutí</span>
          </span>
        </button>
      )}
    </div>
  )
}
