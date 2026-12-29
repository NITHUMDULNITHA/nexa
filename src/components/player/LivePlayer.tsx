import { useCallback, useEffect, useRef, useState } from 'react'
import Hls from 'hls.js'
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Radio,
  RefreshCw,
  SignalZero,
  Volume2,
  VolumeX,
  WifiOff,
  Loader2,
  SlidersHorizontal,
} from 'lucide-react'
import type { Channel, PlayerStatus } from '../../types'
import { isPlaceholderStreamUrl } from '../../lib/streamUtils'
import { ChannelAvatar } from '../common/ChannelAvatar'
import { LiveIndicator } from '../common/LiveIndicator'

interface LivePlayerProps {
  channel: Channel | null
}

interface QualityOption {
  index: number
  label: string
}

type FullscreenElement = HTMLDivElement & {
  webkitRequestFullscreen?: () => Promise<void> | void
}

type WebkitVideoElement = HTMLVideoElement & {
  webkitEnterFullscreen?: () => void
  webkitExitFullscreen?: () => void
}

export function LivePlayer({ channel }: LivePlayerProps) {
  const containerRef = useRef<FullscreenElement | null>(null)
  const videoRef = useRef<WebkitVideoElement | null>(null)
  const hlsRef = useRef<Hls | null>(null)
  const hideTimerRef = useRef<number | null>(null)
  const retryTimerRef = useRef<number | null>(null)

  const [status, setStatus] = useState<PlayerStatus>('idle')
  const [statusDetail, setStatusDetail] = useState<string>('')
  const [isBuffering, setIsBuffering] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [volume, setVolume] = useState(0.85)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [controlsVisible, setControlsVisible] = useState(true)
  const [qualityLevels, setQualityLevels] = useState<QualityOption[]>([])
  const [selectedLevel, setSelectedLevel] = useState<number>(-1)
  const [qualityMenuOpen, setQualityMenuOpen] = useState(false)

  // Key stream loading strictly on id + trimmed stream_url so unrelated Realtime refreshes
  // never tear down and reload an active HLS playback session.
  const channelId = channel?.id ?? null
  const streamUrl = (channel?.stream_url ?? '').trim()

  const destroyHls = useCallback(() => {
    if (hlsRef.current) {
      hlsRef.current.destroy()
      hlsRef.current = null
    }
    setQualityLevels([])
    setSelectedLevel(-1)
    setQualityMenuOpen(false)
  }, [])

  const scheduleHideControls = useCallback(() => {
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current)
    }
    setControlsVisible(true)
    if (status === 'playing' && !isBuffering) {
      hideTimerRef.current = window.setTimeout(() => {
        setControlsVisible(false)
        setQualityMenuOpen(false)
      }, 3200)
    }
  }, [status, isBuffering])

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current)
      if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current)
    }
  }, [])

  // Sync volume & muted state to HTMLVideoElement
  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    video.volume = isMuted ? 0 : volume
    video.muted = isMuted
  }, [volume, isMuted])

  // Track fullscreen changes across desktop and mobile browsers (incl. Android Chrome)
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }
    document.addEventListener('fullscreenchange', handleFsChange)
    document.addEventListener('webkitfullscreenchange', handleFsChange)
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange)
      document.removeEventListener('webkitfullscreenchange', handleFsChange)
    }
  }, [])

  // Load stream whenever channel identity, stream URL, or retryCount changes
  useEffect(() => {
    const video = videoRef.current
    destroyHls()
    setIsBuffering(false)

    if (!channelId) {
      setStatus('idle')
      setStatusDetail('')
      setIsPlaying(false)
      return
    }

    if (isPlaceholderStreamUrl(streamUrl)) {
      if (video) {
        video.removeAttribute('src')
        video.load()
      }
      setStatus('unavailable')
      setIsPlaying(false)
      setStatusDetail(
        'This channel is awaiting an authorized live HLS (.m3u8) broadcast URL from the administrator.'
      )
      return
    }

    if (
      typeof window !== 'undefined' &&
      window.location.protocol === 'https:' &&
      streamUrl.toLowerCase().startsWith('http://')
    ) {
      setStatus('error')
      setIsPlaying(false)
      setStatusDetail(
        'Mixed content blocked: this stream uses insecure http:// on an HTTPS site. Update it to an https:// .m3u8 URL.'
      )
      return
    }

    if (!video) return

    let cancelled = false
    let networkRecoveryAttempts = 0
    let mediaRecoveryAttempts = 0

    setStatus('loading')
    setStatusDetail('Connecting to live broadcast stream...')
    setIsPlaying(false)

    const attemptPlay = () => {
      const playPromise = video.play()
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            if (!cancelled) {
              setIsPlaying(true)
              setStatus('playing')
              setIsBuffering(false)
              setStatusDetail('')
            }
          })
          .catch((err: unknown) => {
            if (cancelled) return
            const isAutoplayBlocked =
              err instanceof DOMException && err.name === 'NotAllowedError'
            setIsPlaying(false)
            setStatus('paused')
            setIsBuffering(false)
            setStatusDetail(
              isAutoplayBlocked
                ? 'Tap play to start the live stream.'
                : 'Press play to start the live stream.'
            )
          })
      }
    }

    // Prefer HLS.js when MediaSource is supported (desktop Chrome, Firefox, Edge, Android Chrome)
    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        // Keep standard HLS buffering mode so non-LL-HLS feeds play smoothly on Android Chrome
        lowLatencyMode: false,
        backBufferLength: 30,
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
        manifestLoadingTimeOut: 12000,
        manifestLoadingMaxRetry: 2,
        levelLoadingMaxRetry: 3,
        fragLoadingMaxRetry: 3,
        startFragPrefetch: true,
      })

      hlsRef.current = hls

      hls.loadSource(streamUrl)
      hls.attachMedia(video)

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        if (cancelled) return
        if (data.levels && data.levels.length > 1) {
          const opts: QualityOption[] = data.levels.map((lvl, idx) => ({
            index: idx,
            label: lvl.height ? `${lvl.height}p` : `Level ${idx + 1}`,
          }))
          setQualityLevels(opts.reverse())
        }
        attemptPlay()
      })

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (cancelled || !data.fatal) return

        const httpCode = data.response?.code
        const detailSuffix = httpCode
          ? ` (HTTP ${httpCode})`
          : data.details
            ? ` (${data.details})`
            : ''

        switch (data.type) {
          case Hls.ErrorTypes.NETWORK_ERROR:
            if (networkRecoveryAttempts < 2) {
              networkRecoveryAttempts += 1
              setIsBuffering(true)
              setStatusDetail(`Reconnecting to live signal (${networkRecoveryAttempts}/2)...`)
              hls.startLoad()
            } else {
              destroyHls()
              setIsPlaying(false)
              setIsBuffering(false)
              setStatus('error')
              setStatusDetail(
                `Unable to reach the broadcast server${detailSuffix}. The stream may be offline, geo-restricted, or blocked by CORS.`
              )
            }
            break
          case Hls.ErrorTypes.MEDIA_ERROR:
            if (mediaRecoveryAttempts < 2) {
              mediaRecoveryAttempts += 1
              setIsBuffering(true)
              setStatusDetail(`Recovering stream playback (${mediaRecoveryAttempts}/2)...`)
              if (mediaRecoveryAttempts === 2) {
                hls.swapAudioCodec()
              }
              hls.recoverMediaError()
            } else {
              destroyHls()
              setIsPlaying(false)
              setIsBuffering(false)
              setStatus('error')
              setStatusDetail(
                `Media decoding failed for this stream format${detailSuffix}. Please try again.`
              )
            }
            break
          default:
            destroyHls()
            setIsPlaying(false)
            setIsBuffering(false)
            setStatus('error')
            setStatusDetail(
              `Stream is currently unavailable${detailSuffix}. Please retry in a moment.`
            )
            break
        }
      })
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Native HLS playback (Safari / iOS / older WebKit browsers)
      video.src = streamUrl
      const handleLoaded = () => {
        if (!cancelled) attemptPlay()
      }
      const handleNativeError = () => {
        if (!cancelled) {
          setIsPlaying(false)
          setIsBuffering(false)
          setStatus('error')
          setStatusDetail(
            'Native HLS stream could not be loaded. Please verify the stream URL and retry.'
          )
        }
      }
      video.addEventListener('loadedmetadata', handleLoaded, { once: true })
      video.addEventListener('error', handleNativeError, { once: true })

      return () => {
        cancelled = true
        video.removeEventListener('loadedmetadata', handleLoaded)
        video.removeEventListener('error', handleNativeError)
        video.removeAttribute('src')
        video.load()
      }
    } else {
      setStatus('error')
      setStatusDetail('Your browser does not support HLS live playback.')
    }

    return () => {
      cancelled = true
      destroyHls()
    }
  }, [channelId, streamUrl, retryCount, destroyHls])

  const handleRetry = useCallback(() => {
    if (!channel) return
    if (retryTimerRef.current) {
      window.clearTimeout(retryTimerRef.current)
    }
    if (isPlaceholderStreamUrl(streamUrl)) {
      setStatus('loading')
      setStatusDetail('Checking for an authorized broadcast feed...')
      retryTimerRef.current = window.setTimeout(() => {
        setStatus('unavailable')
        setStatusDetail(
          'No authorized .m3u8 stream URL is configured yet. An administrator can add one in the Admin Console.'
        )
      }, 650)
      return
    }
    setRetryCount((c) => c + 1)
  }, [channel, streamUrl])

  const handleTogglePlay = useCallback(() => {
    const video = videoRef.current
    if (!channel) return
    if (status === 'unavailable' || status === 'error') {
      handleRetry()
      return
    }
    if (!video) return

    if (video.paused) {
      video
        .play()
        .then(() => {
          setIsPlaying(true)
          setStatus('playing')
          setIsBuffering(false)
          setStatusDetail('')
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === 'NotAllowedError') {
            setIsPlaying(false)
            setStatus('paused')
            setStatusDetail('Tap play again or enable audio playback to start the stream.')
            return
          }
          const detail = err instanceof Error && err.message ? ` (${err.message})` : ''
          setStatus('error')
          setIsBuffering(false)
          setStatusDetail(`Playback could not start${detail}. Click retry to reconnect.`)
        })
    } else {
      video.pause()
      setIsPlaying(false)
      setIsBuffering(false)
      setStatus('paused')
    }
  }, [channel, status, handleRetry])

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev
      if (!next && volume === 0) {
        setVolume(0.7)
      }
      return next
    })
  }, [volume])

  const handleVolumeChange = useCallback((nextVolume: number) => {
    setVolume(nextVolume)
    if (nextVolume === 0) {
      setIsMuted(true)
    } else {
      setIsMuted(false)
    }
  }, [])

  const handleToggleFullscreen = useCallback(async () => {
    const container = containerRef.current
    const video = videoRef.current
    if (!container) return
    try {
      if (!document.fullscreenElement) {
        if (container.requestFullscreen) {
          await container.requestFullscreen()
        } else if (container.webkitRequestFullscreen) {
          await container.webkitRequestFullscreen()
        } else if (video?.webkitEnterFullscreen) {
          video.webkitEnterFullscreen()
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen()
      }
    } catch {
      // Ignore fullscreen permission errors gracefully on restricted browsers
    }
  }, [])

  const handleSelectQuality = (levelIndex: number) => {
    setSelectedLevel(levelIndex)
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIndex
    }
    setQualityMenuOpen(false)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === ' ' || event.key === 'k') {
      event.preventDefault()
      handleTogglePlay()
    } else if (event.key === 'm' || event.key === 'M') {
      handleToggleMute()
    } else if (event.key === 'f' || event.key === 'F') {
      void handleToggleFullscreen()
    }
  }

  const indicatorVariant =
    status === 'playing' ? 'live' : status === 'error' ? 'offline' : 'standby'
  const indicatorLabel =
    status === 'playing'
      ? isBuffering
        ? 'BUFFERING'
        : 'LIVE'
      : status === 'loading'
        ? 'CONNECTING'
        : status === 'error'
          ? 'OFFLINE'
          : 'STANDBY'

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseMove={scheduleHideControls}
      onTouchStart={scheduleHideControls}
      onMouseLeave={() => {
        if (status === 'playing' && !isBuffering) {
          setControlsVisible(false)
          setQualityMenuOpen(false)
        }
      }}
      className="group relative aspect-video w-full overflow-hidden rounded-2xl bg-[#03060c] ring-1 ring-white/[0.1] shadow-[0_32px_90px_rgba(0,0,0,0.68)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3ea3ff]"
      aria-label={channel ? `${channel.name} live video player` : 'NEXA TV video player'}
    >
      {/* Video Element — inline playback enabled for Android Chrome & iOS */}
      <video
        ref={videoRef}
        playsInline
        preload="auto"
        controlsList="nodownload"
        onClick={handleTogglePlay}
        onWaiting={() => {
          // Keep current video frame visible during brief mid-stream rebuffering
          if (status === 'playing') setIsBuffering(true)
        }}
        onCanPlay={() => {
          setIsBuffering(false)
        }}
        onPlaying={() => {
          setIsPlaying(true)
          setIsBuffering(false)
          setStatus('playing')
          setStatusDetail('')
        }}
        onPause={() => {
          if (status === 'playing') {
            setIsPlaying(false)
            setIsBuffering(false)
            setStatus('paused')
          }
        }}
        className={`h-full w-full object-contain transition-opacity duration-300 ${
          status === 'playing' || status === 'paused' ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Cinematic Standby Backdrop (shown only when idle, unavailable, error, or initial loading) */}
      {(status === 'idle' || status === 'unavailable' || status === 'error' || status === 'loading') && (
        <div className="pointer-events-none absolute inset-0">
          <img
            src="/images/standby-backdrop.jpg"
            alt=""
            className="h-full w-full object-cover opacity-85 transition-opacity duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#03060d] via-[#040a16]/55 to-[#040812]/65" />
        </div>
      )}

      {/* Subtle mid-stream rebuffering overlay (preserves active video frame) */}
      {status === 'playing' && isBuffering && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/30">
          <div className="flex items-center gap-2.5 rounded-full bg-[#091325]/85 px-4 py-2 text-xs font-medium text-sky-100 ring-1 ring-[#3ea3ff]/35 backdrop-blur-md">
            <Loader2 className="h-4 w-4 animate-spin text-[#58b8ff]" />
            <span>{statusDetail || 'Buffering...'}</span>
          </div>
        </div>
      )}

      {/* Top Overlay Bar */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 bg-gradient-to-b from-[#02050b]/85 via-[#02050b]/40 to-transparent p-4 transition-opacity duration-300 sm:p-5 ${
          controlsVisible || status !== 'playing' ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <LiveIndicator variant={indicatorVariant} label={indicatorLabel} />
          {channel && (
            <span className="hidden rounded-full bg-[#091325]/80 px-3 py-1 text-[11px] font-medium text-slate-200 ring-1 ring-white/10 backdrop-blur-md sm:inline-flex">
              {channel.country}
            </span>
          )}
        </div>

        {channel && (
          <div className="hidden items-center gap-2 rounded-full bg-[#091325]/75 px-3 py-1 text-[11px] font-medium text-slate-300 ring-1 ring-white/10 backdrop-blur-md md:flex">
            <Radio className="h-3 w-3 text-[#58b8ff]" />
            <span>{channel.name}</span>
          </div>
        )}
      </div>

      {/* Center Status Overlay */}
      {status === 'idle' && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center">
          <div className="glass-panel flex flex-col items-center rounded-2xl px-8 py-7">
            <Radio className="mb-3 h-8 w-8 text-[#58b8ff]" />
            <p className="font-display text-lg font-semibold text-white">Select a Channel</p>
            <p className="mt-1 max-w-sm text-sm text-slate-400">
              Choose a Sri Lankan or international broadcaster from the list to begin watching live.
            </p>
          </div>
        </div>
      )}

      {status === 'loading' && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0a162b]/80 ring-1 ring-[#3ea3ff]/35 backdrop-blur-md">
            <Loader2 className="h-6 w-6 animate-spin text-[#58b8ff]" />
          </div>
          <p className="mt-4 font-display text-base font-semibold text-white">
            {channel ? `Tuning into ${channel.name}` : 'Loading stream...'}
          </p>
          <p className="mt-1 text-xs text-slate-300">{statusDetail || 'Buffering HLS manifest...'}</p>
          <div className="mt-4 h-1 w-44 overflow-hidden rounded-full bg-white/10">
            <div className="animate-shimmer h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-[#3ea3ff] to-transparent" />
          </div>
        </div>
      )}

      {status === 'unavailable' && channel && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-4 text-center sm:px-8">
          <div className="glass-panel-strong animate-fade-up flex max-w-md flex-col items-center rounded-2xl px-6 py-6 sm:px-8 sm:py-7">
            <ChannelAvatar
              name={channel.name}
              logoUrl={channel.logo_url}
              accentColor={channel.accent_color}
              size="lg"
              active
            />
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#1d8eff]/20 px-3 py-1 text-[11px] font-semibold tracking-wider text-sky-200 uppercase ring-1 ring-[#3ea3ff]/45">
              <SignalZero className="h-3.5 w-3.5 text-[#58b8ff]" />
              <span>Stream Unavailable</span>
            </div>
            <h2 className="mt-3 font-display text-lg font-bold text-white sm:text-xl">
              {channel.name} — Signal Standby
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
              {statusDetail}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                id="player-retry-btn"
                onClick={handleRetry}
                className="inline-flex items-center gap-2 rounded-full bg-[#1d8eff] px-5 py-2 text-xs font-semibold text-white shadow-[0_8px_24px_rgba(29,142,255,0.36)] hover:bg-[#3ea3ff] sm:text-sm"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Retry Connection</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {status === 'error' && channel && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-4 text-center sm:px-8">
          <div className="glass-panel-strong animate-fade-up flex max-w-md flex-col items-center rounded-2xl px-6 py-6 sm:px-8 sm:py-7">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30">
              <WifiOff className="h-5 w-5" />
            </div>
            <h2 className="mt-4 font-display text-lg font-bold text-white">
              Unable to Play {channel.name}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
              {statusDetail}
            </p>
            <button
              type="button"
              id="player-retry-error-btn"
              onClick={handleRetry}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#1d8eff] px-5 py-2 text-xs font-semibold text-white shadow-[0_8px_24px_rgba(29,142,255,0.36)] hover:bg-[#3ea3ff] sm:text-sm"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry Stream</span>
            </button>
          </div>
        </div>
      )}

      {/* Tap-to-play overlay (crucial for Android Chrome autoplay policy) */}
      {status === 'paused' && (
        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label="Play live stream"
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/28 transition-colors hover:bg-black/38"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1d8eff] text-white shadow-[0_12px_36px_rgba(29,142,255,0.55)] ring-4 ring-white/15 transition-transform hover:scale-105">
            <Play className="ml-0.5 h-7 w-7 fill-current" />
          </span>
          {statusDetail && (
            <span className="rounded-full bg-[#060c18]/80 px-3.5 py-1 text-xs font-medium text-slate-200 ring-1 ring-white/10 backdrop-blur-md">
              {statusDetail}
            </span>
          )}
        </button>
      )}

      {/* Bottom Controls Bar */}
      <div
        className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#02050b]/95 via-[#02050b]/70 to-transparent px-3.5 pt-10 pb-3 transition-opacity duration-300 sm:px-5 sm:pb-4 ${
          controlsVisible || status !== 'playing' || isBuffering ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          {/* Left Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              id="player-play-pause-btn"
              onClick={handleTogglePlay}
              disabled={!channel}
              aria-label={isPlaying ? 'Pause stream' : 'Play stream'}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md ring-1 ring-white/15 hover:bg-[#1d8eff] hover:ring-[#3ea3ff]/60 disabled:cursor-not-allowed disabled:opacity-40 sm:h-9 sm:w-9"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              )}
            </button>

            <button
              type="button"
              id="player-retry-control-btn"
              onClick={handleRetry}
              disabled={!channel}
              aria-label="Reload stream"
              title="Reload live stream"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.06] text-slate-200 ring-1 ring-white/10 hover:bg-white/15 hover:text-white disabled:opacity-40 sm:h-9 sm:w-9"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${status === 'loading' || isBuffering ? 'animate-spin' : ''}`}
              />
            </button>

            {/* Volume Control */}
            <div className="flex items-center gap-2 rounded-full bg-white/[0.05] px-2 py-1 ring-1 ring-white/[0.08]">
              <button
                type="button"
                id="player-mute-btn"
                onClick={handleToggleMute}
                aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-200 hover:bg-white/10 hover:text-white sm:h-7 sm:w-7"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-4 w-4 text-slate-400" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <input
                id="player-volume-slider"
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                aria-label="Volume"
                className="nexa-slider hidden w-20 sm:block"
              />
            </div>

            {status === 'playing' && (
              <span className="hidden items-center gap-1.5 text-xs font-medium text-[#7cc4ff] md:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-[#3ea3ff] animate-live-dot" />
                <span>Live Edge</span>
              </span>
            )}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {qualityLevels.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setQualityMenuOpen((prev) => !prev)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white/[0.06] px-3 text-xs font-medium text-slate-200 ring-1 ring-white/10 hover:bg-white/15 sm:h-9"
                  aria-label="Select stream quality"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>
                    {selectedLevel === -1
                      ? 'Auto'
                      : qualityLevels.find((q) => q.index === selectedLevel)?.label ?? 'Auto'}
                  </span>
                </button>
                {qualityMenuOpen && (
                  <div className="glass-panel-strong absolute right-0 bottom-12 w-32 rounded-xl p-1.5 sm:bottom-11">
                    <button
                      type="button"
                      onClick={() => handleSelectQuality(-1)}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs ${
                        selectedLevel === -1
                          ? 'bg-[#1d8eff]/25 text-white'
                          : 'text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <span>Auto</span>
                    </button>
                    {qualityLevels.map((lvl) => (
                      <button
                        key={lvl.index}
                        type="button"
                        onClick={() => handleSelectQuality(lvl.index)}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs ${
                          selectedLevel === lvl.index
                            ? 'bg-[#1d8eff]/25 text-white'
                            : 'text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <span>{lvl.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              id="player-fullscreen-btn"
              onClick={() => void handleToggleFullscreen()}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.06] text-slate-200 ring-1 ring-white/10 hover:bg-white/15 hover:text-white sm:h-9 sm:w-9"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
