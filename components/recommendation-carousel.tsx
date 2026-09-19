"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ChevronLeft, ChevronRight, Star } from "lucide-react"
import Link from "next/link"

interface Recommendation {
  subjectId: string
  title: string
  poster: string
  rating?: number
  detailPath: string
}

interface RecommendationCarouselProps {
  recommendations: Recommendation[]
}

export default function RecommendationCarousel({ recommendations }: RecommendationCarouselProps) {
  const [startIndex, setStartIndex] = useState(0)
  const visibleCount = 5

  const handlePrev = () => {
    setStartIndex(Math.max(0, startIndex - visibleCount))
  }

  const handleNext = () => {
    setStartIndex(Math.min(recommendations.length - visibleCount, startIndex + visibleCount))
  }

  const visibleRecommendations = recommendations.slice(startIndex, startIndex + visibleCount)

  return (
    <div className="relative">
      <div className="flex items-center gap-3">
        <Button
          onClick={handlePrev}
          disabled={startIndex === 0}
          variant="ghost"
          size="icon"
          className="glass border-primary/30 hover:bg-primary/10 shrink-0"
        >
          <ChevronLeft className="w-5 h-5" />
        </Button>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 flex-1">
          {visibleRecommendations.map((rec) => (
            <Link key={rec.subjectId} href={`/movies/${rec.detailPath}?subjectId=${rec.subjectId}`}>
              <Card className="glass border-primary/20 hover:border-primary/50 transition-all group cursor-pointer overflow-hidden">
                <div className="relative aspect-[2/3] overflow-hidden">
                  <img
                    src={rec.poster || "/placeholder.svg"}
                    alt={rec.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="absolute bottom-0 p-2 w-full">
                      <h3 className="text-white text-sm font-semibold line-clamp-2 mb-1">{rec.title}</h3>
                      {rec.rating && (
                        <div className="flex items-center gap-1 text-yellow-400 text-xs">
                          <Star className="w-3 h-3 fill-current" />
                          <span>{rec.rating}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>

        <Button
          onClick={handleNext}
          disabled={startIndex + visibleCount >= recommendations.length}
          variant="ghost"
          size="icon"
          className="glass border-primary/30 hover:bg-primary/10 shrink-0"
        >
          <ChevronRight className="w-5 h-5" />
        </Button>
      </div>

      <div className="text-center mt-4 text-sm text-muted-foreground">
        Showing {startIndex + 1}-{Math.min(startIndex + visibleCount, recommendations.length)} of{" "}
        {recommendations.length}
      </div>
    </div>
  )
}
