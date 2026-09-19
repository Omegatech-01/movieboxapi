"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Subtitles,
  Settings,
  SkipForward,
  SkipBack,
  Languages,
} from "lucide-react"

interface SubtitleTrack {
  id: string
  language: string
  url: string
}

interface QualityOption {
  quality: string
  url: string
}

interface VideoPlayerProps {
  streamUrl: string
  subtitles: SubtitleTrack[]
  qualities?: QualityOption[]
  title: string
}

interface SubtitleCue {
  start: number
  end: number
  text: string
}

export default function VideoPlayer({ streamUrl, subtitles, qualities = [], title }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [volume, setVolume] = useState(100)
  const [isMuted, setIsMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [currentSubtitle, setCurrentSubtitle] = useState<string>("none")
  const [currentQuality, setCurrentQuality] = useState<string>(streamUrl)
  const [ttsLanguage, setTtsLanguage] = useState<string>("disabled")
  const [subtitleCues, setSubtitleCues] = useState<SubtitleCue[]>([])
  const [currentSubtitleText, setCurrentSubtitleText] = useState<string>("")
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showControls, setShowControls] = useState(true)
  const lastSpokenTextRef = useRef<string>("")

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const updateTime = () => setCurrentTime(video.currentTime)
    const updateDuration = () => setDuration(video.duration)

    video.addEventListener("timeupdate", updateTime)
    video.addEventListener("loadedmetadata", updateDuration)

    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }

    document.addEventListener("fullscreenchange", handleFullscreenChange)

    return () => {
      video.removeEventListener("timeupdate", updateTime)
      video.removeEventListener("loadedmetadata", updateDuration)
      document.removeEventListener("fullscreenchange", handleFullscreenChange)
    }
  }, [])

  useEffect(() => {
    if (subtitleCues.length === 0) {
      setCurrentSubtitleText("")
      return
    }

    const currentCue = subtitleCues.find((cue) => currentTime >= cue.start && currentTime <= cue.end)

    if (currentCue) {
      setCurrentSubtitleText(currentCue.text)
      // TTS: Speak subtitle if enabled and text changed
      if (ttsLanguage !== "disabled" && currentCue.text !== lastSpokenTextRef.current) {
        speakSubtitle(currentCue.text)
        lastSpokenTextRef.current = currentCue.text
      }
    } else {
      setCurrentSubtitleText("")
    }
  }, [currentTime, subtitleCues, ttsLanguage])

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause()
      } else {
        videoRef.current.play()
      }
      setIsPlaying(!isPlaying)
    }
  }

  const handleVolumeChange = (value: number[]) => {
    const newVolume = value[0]
    setVolume(newVolume)
    if (videoRef.current) {
      videoRef.current.volume = newVolume / 100
    }
    setIsMuted(newVolume === 0)
  }

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted
      setIsMuted(!isMuted)
    }
  }

  const toggleFullscreen = () => {
    if (containerRef.current) {
      if (document.fullscreenElement) {
        document.exitFullscreen()
      } else {
        containerRef.current.requestFullscreen()
      }
    }
  }

  const handleSeek = (value: number[]) => {
    if (videoRef.current) {
      videoRef.current.currentTime = value[0]
      setCurrentTime(value[0])
    }
  }

  const skip = (seconds: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime += seconds
    }
  }

  const formatTime = (time: number) => {
    const hours = Math.floor(time / 3600)
    const minutes = Math.floor((time % 3600) / 60)
    const seconds = Math.floor(time % 60)
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`
    }
    return `${minutes}:${seconds.toString().padStart(2, "0")}`
  }

  const handleSubtitleChange = (subtitleId: string) => {
    setCurrentSubtitle(subtitleId)
    if (subtitleId !== "none" && videoRef.current) {
      const subtitle = subtitles.find((s) => s.id === subtitleId)
      if (subtitle) {
        loadSubtitleFile(subtitle.url)
      }
    } else {
      setSubtitleCues([])
      setCurrentSubtitleText("")
    }
  }

  const handleQualityChange = (url: string) => {
    if (videoRef.current) {
      const currentTime = videoRef.current.currentTime
      const wasPlaying = isPlaying
      setCurrentQuality(url)
      videoRef.current.src = url
      videoRef.current.currentTime = currentTime
      if (wasPlaying) {
        videoRef.current.play()
      }
    }
  }

  const loadSubtitleFile = async (url: string) => {
    try {
      const response = await fetch(url)
      const text = await response.text()
      const cues = parseSubtitleFile(text)
      setSubtitleCues(cues)
    } catch (error) {
      console.error("Failed to load subtitle:", error)
    }
  }

  const parseSubtitleFile = (content: string): SubtitleCue[] => {
    const cues: SubtitleCue[] = []

    // Check if it's VTT format
    if (content.includes("WEBVTT")) {
      // Parse VTT
      const blocks = content.split("\n\n")
      for (const block of blocks) {
        const lines = block.trim().split("\n")
        if (lines.length >= 2) {
          const timeLine = lines.find((line) => line.includes("-->"))
          if (timeLine) {
            const [startStr, endStr] = timeLine.split("-->").map((s) => s.trim())
            const start = parseVTTTime(startStr)
            const end = parseVTTTime(endStr)
            const textLines = lines.slice(lines.indexOf(timeLine) + 1)
            const text = textLines.join(" ").replace(/<[^>]*>/g, "")
            if (text && start !== null && end !== null) {
              cues.push({ start, end, text })
            }
          }
        }
      }
    } else {
      // Parse SRT
      const blocks = content.split("\n\n")
      for (const block of blocks) {
        const lines = block.trim().split("\n")
        if (lines.length >= 3) {
          const timeLine = lines[1]
          if (timeLine && timeLine.includes("-->")) {
            const [startStr, endStr] = timeLine.split("-->").map((s) => s.trim())
            const start = parseSRTTime(startStr)
            const end = parseSRTTime(endStr)
            const text = lines
              .slice(2)
              .join(" ")
              .replace(/<[^>]*>/g, "")
            if (text && start !== null && end !== null) {
              cues.push({ start, end, text })
            }
          }
        }
      }
    }

    return cues
  }

  const parseSRTTime = (timeStr: string): number | null => {
    const match = timeStr.match(/(\d{2}):(\d{2}):(\d{2}),(\d{3})/)
    if (!match) return null
    const hours = Number.parseInt(match[1])
    const minutes = Number.parseInt(match[2])
    const seconds = Number.parseInt(match[3])
    const milliseconds = Number.parseInt(match[4])
    return hours * 3600 + minutes * 60 + seconds + milliseconds / 1000
  }

  const parseVTTTime = (timeStr: string): number | null => {
    const match = timeStr.match(/(\d{2}):(\d{2}):(\d{2})\.(\d{3})/)
    if (!match) return null
    const hours = Number.parseInt(match[1])
    const minutes = Number.parseInt(match[2])
    const seconds = Number.parseInt(match[3])
    const milliseconds = Number.parseInt(match[4])
    return hours * 3600 + minutes * 60 + seconds + milliseconds / 1000
  }

  const speakSubtitle = (text: string) => {
    if ("speechSynthesis" in window && videoRef.current) {
      // Cancel any ongoing speech
      window.speechSynthesis.cancel()

      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = ttsLanguage || "en-US"
      utterance.rate = 1.0

      const originalVolume = videoRef.current.volume
      videoRef.current.volume = originalVolume * 0.3

      utterance.onend = () => {
        if (videoRef.current) {
          videoRef.current.volume = originalVolume
        }
      }

      window.speechSynthesis.speak(utterance)
    }
  }

  return (
    <Card className="glass border-primary/20 overflow-hidden">
      <div
        ref={containerRef}
        className={`relative bg-black group ${isFullscreen ? "fixed inset-0 z-50 flex items-center justify-center" : ""}`}
        onMouseEnter={() => setShowControls(true)}
        onMouseLeave={() => setShowControls(false)}
      >
        <video
          ref={videoRef}
          src={currentQuality}
          className={`${isFullscreen ? "w-full h-full" : "w-full aspect-video"} object-contain bg-black`}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
        />

        {currentSubtitleText && (
          <div className="absolute bottom-20 sm:bottom-24 left-0 right-0 text-center px-4 pointer-events-none">
            <div className="inline-block bg-black/90 backdrop-blur-sm px-4 sm:px-6 py-2 sm:py-3 rounded-lg text-white text-sm sm:text-base md:text-lg lg:text-xl font-semibold shadow-2xl border border-white/10 max-w-[90%]">
              {currentSubtitleText}
            </div>
          </div>
        )}

        <div
          className={`absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent transition-opacity duration-300 ${
            showControls || !isPlaying ? "opacity-100" : "opacity-0"
          }`}
        >
          {/* Top controls */}
          <div className="absolute top-0 left-0 right-0 p-3 sm:p-4 bg-gradient-to-b from-black/70 to-transparent">
            <h3 className="text-white text-sm sm:text-base md:text-lg font-semibold truncate">{title}</h3>
          </div>

          {/* Bottom controls */}
          <div className="absolute bottom-0 left-0 right-0 p-3 sm:p-4 space-y-2 sm:space-y-3">
            {/* Progress bar */}
            <div className="w-full">
              <Slider
                value={[currentTime]}
                max={duration || 100}
                step={0.1}
                onValueChange={handleSeek}
                className="w-full cursor-pointer"
              />
              <div className="flex justify-between text-xs text-white/70 mt-1">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Control buttons */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 sm:gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={togglePlay}
                  className="text-white hover:bg-white/20 h-8 w-8 sm:h-10 sm:w-10 p-0"
                >
                  {isPlaying ? <Pause className="w-4 h-4 sm:w-5 sm:h-5" /> : <Play className="w-4 h-4 sm:w-5 sm:h-5" />}
                </Button>

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => skip(-10)}
                  className="text-white hover:bg-white/20 h-8 w-8 sm:h-10 sm:w-10 p-0 hidden sm:flex"
                >
                  <SkipBack className="w-4 h-4 sm:w-5 sm:h-5" />
                </Button>

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => skip(10)}
                  className="text-white hover:bg-white/20 h-8 w-8 sm:h-10 sm:w-10 p-0 hidden sm:flex"
                >
                  <SkipForward className="w-4 h-4 sm:w-5 sm:h-5" />
                </Button>

                <div className="hidden sm:flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={toggleMute}
                    className="text-white hover:bg-white/20 h-8 w-8 sm:h-10 sm:w-10 p-0"
                  >
                    {isMuted ? (
                      <VolumeX className="w-4 h-4 sm:w-5 sm:h-5" />
                    ) : (
                      <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
                    )}
                  </Button>
                  <Slider
                    value={[volume]}
                    onValueChange={handleVolumeChange}
                    max={100}
                    step={1}
                    className="w-16 md:w-24"
                  />
                </div>
              </div>

              <div className="flex items-center gap-1 sm:gap-2">
                {/* Quality selector */}
                {qualities.length > 0 && (
                  <Select value={currentQuality} onValueChange={handleQualityChange}>
                    <SelectTrigger className="w-16 sm:w-20 h-7 sm:h-8 text-xs glass border-white/20 text-white bg-black/50">
                      <Settings className="w-3 h-3 sm:w-4 sm:h-4" />
                    </SelectTrigger>
                    <SelectContent className="bg-black/95 border-white/20">
                      {qualities.map((q) => (
                        <SelectItem key={q.url} value={q.url} className="text-white hover:bg-white/10">
                          {q.quality}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                {/* Subtitles selector */}
                <Select value={currentSubtitle} onValueChange={handleSubtitleChange}>
                  <SelectTrigger className="w-16 sm:w-20 h-7 sm:h-8 text-xs glass border-white/20 text-white bg-black/50">
                    <Subtitles className="w-3 h-3 sm:w-4 sm:h-4" />
                  </SelectTrigger>
                  <SelectContent className="bg-black/95 border-white/20">
                    <SelectItem value="none" className="text-white hover:bg-white/10">
                      Off
                    </SelectItem>
                    {subtitles.map((sub) => (
                      <SelectItem key={sub.id} value={sub.id} className="text-white hover:bg-white/10">
                        {sub.language}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={ttsLanguage} onValueChange={setTtsLanguage}>
                  <SelectTrigger className="w-16 sm:w-20 h-7 sm:h-8 text-xs glass border-white/20 text-white bg-black/50">
                    <Languages className="w-3 h-3 sm:w-4 sm:h-4" />
                  </SelectTrigger>
                  <SelectContent className="bg-black/95 border-white/20">
                    <SelectItem value="disabled" className="text-white hover:bg-white/10">
                      Off
                    </SelectItem>
                    <SelectItem value="en-US" className="text-white hover:bg-white/10">
                      EN
                    </SelectItem>
                    <SelectItem value="es-ES" className="text-white hover:bg-white/10">
                      ES
                    </SelectItem>
                    <SelectItem value="fr-FR" className="text-white hover:bg-white/10">
                      FR
                    </SelectItem>
                    <SelectItem value="de-DE" className="text-white hover:bg-white/10">
                      DE
                    </SelectItem>
                    <SelectItem value="pt-BR" className="text-white hover:bg-white/10">
                      PT
                    </SelectItem>
                  </SelectContent>
                </Select>

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={toggleFullscreen}
                  className="text-white hover:bg-white/20 h-8 w-8 sm:h-10 sm:w-10 p-0"
                >
                  {isFullscreen ? (
                    <Minimize className="w-4 h-4 sm:w-5 sm:h-5" />
                  ) : (
                    <Maximize className="w-4 h-4 sm:w-5 sm:h-5" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Card>
  )
}
