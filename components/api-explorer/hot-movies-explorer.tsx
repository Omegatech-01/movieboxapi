"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import ResponseViewer from "./response-viewer"
import CopyUrlButton from "@/components/copy-url-button"

export default function HotMoviesExplorer() {
  const [loading, setLoading] = useState(false)
  const [response, setResponse] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFetch = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/hot-movies-series", {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      })
      const data = await res.json()
      setResponse(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred")
    } finally {
      setLoading(false)
    }
  }

  const getFullUrl = () => {
    const baseUrl = typeof window !== "undefined" ? window.location.origin : ""
    return `${baseUrl}/api/hot-movies-series`
  }

  return (
    <div className="space-y-6">
      <div className="bg-blue-900/20 border border-blue-700 text-blue-300 px-4 py-3 rounded text-sm">
        <p className="font-semibold mb-1">Get hot and trending movies and TV series</p>
        <p>Discover the most popular content right now</p>
      </div>

      <div className="flex gap-2">
        <Button onClick={handleFetch} disabled={loading} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white">
          {loading ? (
            <>
              <Spinner className="mr-2 h-4 w-4" />
              Fetching...
            </>
          ) : (
            "Get Hot Movies & Series"
          )}
        </Button>
        <CopyUrlButton url={getFullUrl()} />
      </div>

      {error && <div className="bg-red-900/20 border border-red-700 text-red-400 px-4 py-3 rounded">{error}</div>}

      {response && <ResponseViewer data={response} />}
    </div>
  )
}
