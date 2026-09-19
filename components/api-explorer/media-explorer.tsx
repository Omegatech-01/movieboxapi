"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Copy, Check } from "lucide-react"
import ResponseViewer from "./response-viewer"

export default function MediaExplorer() {
  const [subjectId, setSubjectId] = useState("")
  const [detailPath, setDetailPath] = useState("")
  const [season, setSeason] = useState("0")
  const [episode, setEpisode] = useState("0")
  const [loading, setLoading] = useState(false)
  const [response, setResponse] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [copiedUrl, setCopiedUrl] = useState(false)

  const handleFetch = async () => {
    if (!subjectId.trim() || !detailPath.trim()) {
      setError("Please enter both subjectId and detailPath")
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId,
          detailPath,
          season: Number.parseInt(season),
          episode: Number.parseInt(episode),
        }),
      })
      const data = await res.json()
      setResponse(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred")
    } finally {
      setLoading(false)
    }
  }

  const copyEndpointUrl = async () => {
    const baseUrl = typeof window !== "undefined" ? window.location.origin : ""

    // If parameters are filled, include them in the URL
    if (subjectId.trim() && detailPath.trim()) {
      const params = new URLSearchParams({
        subjectId: subjectId.trim(),
        detailPath: detailPath.trim(),
        season: season,
        episode: episode,
      })
      const fullUrl = `${baseUrl}/api/media?${params.toString()}`

      try {
        await navigator.clipboard.writeText(fullUrl)
        setCopiedUrl(true)
        setTimeout(() => setCopiedUrl(false), 2000)
      } catch (err) {
        console.error("Failed to copy:", err)
      }
    } else {
      // If no parameters, just copy the base URL
      const fullUrl = `${baseUrl}/api/media`
      try {
        await navigator.clipboard.writeText(fullUrl)
        setCopiedUrl(true)
        setTimeout(() => setCopiedUrl(false), 2000)
      } catch (err) {
        console.error("Failed to copy:", err)
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-900/30 to-purple-900/30 border border-blue-700/50 text-blue-200 px-6 py-4 rounded-lg backdrop-blur-sm">
        <p className="font-semibold mb-2 text-lg">📦 Combined Media API</p>
        <p className="text-sm">
          Get downloads, subtitles, and streams in one call. Provide subjectId and detailPath from search results.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-white mb-2">
            Subject ID <span className="text-red-400">*</span>
          </label>
          <Input
            placeholder="e.g., 6391474290696802080"
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="bg-slate-800 border-slate-600 text-white placeholder-slate-500 focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-white mb-2">
            Detail Path <span className="text-red-400">*</span>
          </label>
          <Input
            placeholder="e.g., inception-e1BOR6f19C7"
            value={detailPath}
            onChange={(e) => setDetailPath(e.target.value)}
            className="bg-slate-800 border-slate-600 text-white placeholder-slate-500 focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-white mb-2">Season (optional)</label>
          <Input
            type="number"
            min="0"
            value={season}
            onChange={(e) => setSeason(e.target.value)}
            className="bg-slate-800 border-slate-600 text-white focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-white mb-2">Episode (optional)</label>
          <Input
            type="number"
            min="0"
            value={episode}
            onChange={(e) => setEpisode(e.target.value)}
            className="bg-slate-800 border-slate-600 text-white focus:border-blue-500"
          />
        </div>
      </div>

      <div className="flex gap-3">
        <Button
          onClick={handleFetch}
          disabled={loading}
          className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg"
        >
          {loading ? (
            <>
              <Spinner className="mr-2 h-4 w-4" />
              Fetching Media...
            </>
          ) : (
            "Get All Media"
          )}
        </Button>

        <Button
          onClick={copyEndpointUrl}
          variant="outline"
          className="bg-slate-800 hover:bg-slate-700 text-white border-slate-600"
        >
          {copiedUrl ? (
            <>
              <Check className="mr-2 h-4 w-4" />
              Copied!
            </>
          ) : (
            <>
              <Copy className="mr-2 h-4 w-4" />
              Copy URL
            </>
          )}
        </Button>
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-700/50 text-red-300 px-4 py-3 rounded-lg backdrop-blur-sm">
          {error}
        </div>
      )}

      {response && <ResponseViewer data={response} />}
    </div>
  )
}
