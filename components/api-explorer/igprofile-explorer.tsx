"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { Loader2 } from "lucide-react"
import { ResponseViewer } from "./response-viewer"
import { CopyUrlButton } from "@/components/copy-url-button"

export default function IGProfileExplorer() {
  const [username, setUsername] = useState("")
  const [apiKey, setApiKey] = useState("Godszeal")
  const [loading, setLoading] = useState(false)
  const [response, setResponse] = useState<any>(null)

  const handleTest = async () => {
    if (!username || !apiKey) return

    setLoading(true)
    try {
      const res = await fetch("/api/ig-profile-info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, apiKey }),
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
    if (!username || !apiKey) return ""
    const baseUrl = typeof window !== "undefined" ? window.location.origin : ""
    return `${baseUrl}/api/ig-profile-info?username=${encodeURIComponent(username)}&apiKey=${encodeURIComponent(apiKey)}`
  }

  return (
    <Card className="p-6 bg-slate-900/50 border-slate-700">
      <div className="space-y-4">
        <div>
          <Label htmlFor="ig-username" className="text-slate-200">
            Instagram Username
          </Label>
          <Input
            id="ig-username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="username"
            className="bg-slate-800 border-slate-600 text-slate-200"
          />
        </div>

        <div>
          <Label htmlFor="igp-apikey" className="text-slate-200">
            API Key
          </Label>
          <Input
            id="igp-apikey"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Godszeal"
            className="bg-slate-800 border-slate-600 text-slate-200"
          />
        </div>

        <div className="flex gap-2">
          <Button onClick={handleTest} disabled={loading || !username || !apiKey} className="flex-1">
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Test API
          </Button>
          <CopyUrlButton url={getEndpointUrl()} disabled={!username || !apiKey} />
        </div>

        {response && <ResponseViewer response={response} />}
      </div>
    </Card>
  )
}
