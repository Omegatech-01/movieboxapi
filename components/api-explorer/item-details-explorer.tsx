"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import ResponseViewer from "./response-viewer"
import CopyUrlButton from "@/components/copy-url-button"

export default function ItemDetailsExplorer() {
  const [subjectId, setSubjectId] = useState("")
  const [loading, setLoading] = useState(false)
  const [response, setResponse] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFetch = async () => {
    if (!subjectId.trim()) {
      setError("Please enter subjectId")
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/item-details", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId }),
      })
      const data = await res.json()
      setResponse(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred")
    } finally {
      setLoading(false)
    }
  }

  const fullUrl =
    typeof window !== "undefined" && subjectId.trim()
      ? `${window.location.origin}/api/item-details?subjectId=${encodeURIComponent(subjectId)}`
      : ""

  return (
    <div className="space-y-6">
      <div className="bg-blue-900/20 border border-blue-700 text-blue-300 px-4 py-3 rounded text-sm">
        <p className="font-semibold mb-1">Get detailed information about a movie or TV series</p>
        <p>Copy subjectId from search results to get full details</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-white mb-2">Subject ID</label>
        <Input
          placeholder="e.g., 6391474290696802080"
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          className="bg-slate-700 border-slate-600 text-white placeholder-slate-400"
        />
      </div>

      <div className="flex gap-2">
        <Button onClick={handleFetch} disabled={loading} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white">
          {loading ? (
            <>
              <Spinner className="mr-2 h-4 w-4" />
              Fetching...
            </>
          ) : (
            "Get Details"
          )}
        </Button>
        {fullUrl && <CopyUrlButton url={fullUrl} />}
      </div>

      {error && <div className="bg-red-900/20 border border-red-700 text-red-400 px-4 py-3 rounded">{error}</div>}

      {response && <ResponseViewer data={response} />}
    </div>
  )
}
