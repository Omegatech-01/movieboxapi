"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { Loader2 } from "lucide-react"
import { ResponseViewer } from "./response-viewer"
import { CopyUrlButton } from "@/components/copy-url-button"

export default function ThumbnailExplorer() {
  const [url, setUrl] = useState("")
  const [apiKey, setApiKey] = useState("Godszeal")
  const [loading, setLoading] = useState(false)
  const [response, setResponse] = useState<any>(null)

  const handleTest = async () => {
    if (!url || !apiKey) return

    setLoading(true)
    try {
      const res = await fetch("/api/youtube-thumbnail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, apiKey }),
      })
      const data = await res.json()
      setResponse(data)
    } catch (error) {
      setResponse({ error: "Failed to fetch" })
    } finally {
      setLoading(false)
    }
  }

  const getEndpointUrl = () => {
    if (!url || !apiKey) return ""
    const baseUrl = typeof window !== "undefined" ? window.location.origin : ""
    return `${baseUrl}/api/youtube-thumbnail?url=${encodeURIComponent(url)}&apiKey=${encodeURIComponent(apiKey)}`
  }

  return (
    <Card className="p-6 bg-slate-900/50 border-slate-700">
      <div className="space-y-4">
        <div>
          <Label htmlFor="thumb-url" className="text-slate-200">
            YouTube URL
          </Label>
          <Input
            id="thumb-url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            className="bg-slate-800 border-slate-600 text-slate-200"
          />
        </div>

        <div>
          <Label htmlFor="thumb-apikey" className="text-slate-200">
            API Key
          </Label>
          <Input
            id="thumb-apikey"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Godszeal"
            className="bg-slate-800 border-slate-600 text-slate-200"
          />
        </div>

        <div className="flex gap-2">
          <Button onClick={handleTest} disabled={loading || !url || !apiKey} className="flex-1">
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Test API
          </Button>
          <CopyUrlButton url={getEndpointUrl()} disabled={!url || !apiKey} />
        </div>

        {response && <ResponseViewer response={response} />}
      </div>
    </Card>
  )
}
