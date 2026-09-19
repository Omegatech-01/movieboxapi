"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ChevronLeft, ChevronRight, Play } from "lucide-react"

interface Episode {
  episodeNumber: number
  title?: string
  cover?: string
}

interface EpisodeCarouselProps {
  episodes: Episode[]
  selectedEpisode: number
  onSelectEpisode: (episode: number) => void
}

export default function EpisodeCarousel({ episodes, selectedEpisode, onSelectEpisode }: EpisodeCarouselProps) {
  const [startIndex, setStartIndex] = useState(0)
  const visibleCount = 4

  if (!Array.isArray(episodes) || episodes.length === 0) {
    return <div className="text-center text-muted-foreground py-4">No episodes available</div>
  }

  const handlePrev = () => {
    setStartIndex(Math.max(0, startIndex - visibleCount))
  }

  const handleNext = () => {
    setStartIndex(Math.min(episodes.length - visibleCount, startIndex + visibleCount))
  }

  const visibleEpisodes = episodes.slice(startIndex, startIndex + visibleCount)

  return (
    <div className="relative">
      <div className="flex items-center gap-2">
        <Button
          onClick={handlePrev}
          disabled={startIndex === 0}
          variant="ghost"
          size="icon"
          className="glass border-primary/30 hover:bg-primary/10 shrink-0"
        >
          <ChevronLeft className="w-5 h-5" />
        </Button>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1">
          {visibleEpisodes.map((episode) => (
            <Card
              key={episode.episodeNumber}
              className={`cursor-pointer transition-all hover:border-primary/50 ${
                selectedEpisode === episode.episodeNumber
                  ? "glass border-primary ring-2 ring-primary"
                  : "glass border-primary/20"
              }`}
              onClick={() => onSelectEpisode(episode.episodeNumber)}
            >
              <CardContent className="p-3">
                <div className="relative aspect-video bg-muted rounded-lg mb-2 overflow-hidden group">
                  {episode.cover ? (
                    <img
                      src={episode.cover || "/placeholder.svg"}
                      alt={`Episode ${episode.episodeNumber}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Play className="w-8 h-8 text-muted-foreground" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Play className="w-8 h-8 text-white" />
                  </div>
                </div>
                <p className="text-sm font-semibold text-white">Episode {episode.episodeNumber}</p>
                {episode.title && <p className="text-xs text-muted-foreground truncate">{episode.title}</p>}
              </CardContent>
            </Card>
          ))}
        </div>

        <Button
          onClick={handleNext}
          disabled={startIndex + visibleCount >= episodes.length}
          variant="ghost"
          size="icon"
          className="glass border-primary/30 hover:bg-primary/10 shrink-0"
        >
          <ChevronRight className="w-5 h-5" />
        </Button>
      </div>

      <div className="text-center mt-4 text-sm text-muted-foreground">
        Showing {startIndex + 1}-{Math.min(startIndex + visibleCount, episodes.length)} of {episodes.length}
      </div>
    </div>
  )
}
