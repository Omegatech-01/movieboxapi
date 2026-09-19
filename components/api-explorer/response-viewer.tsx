"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Copy, Check } from "lucide-react"

interface ResponseViewerProps {
  data: any
}

export function ResponseViewer({ data }: ResponseViewerProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(data, null, 2))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const syntaxHighlight = (json: string) => {
    if (!json) return ""
    json = json.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    return json.replace(
      /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
      (match) => {
        let cls = "text-orange-400"
        if (/^"/.test(match)) {
          if (/:$/.test(match)) {
            cls = "text-blue-400"
          } else {
            cls = "text-green-400"
          }
        } else if (/true|false/.test(match)) {
          cls = "text-purple-400"
        } else if (/null/.test(match)) {
          cls = "text-red-400"
        }
        return `<span class="${cls}">${match}</span>`
      },
    )
  }

  const formattedJSON = data ? syntaxHighlight(JSON.stringify(data, null, 2)) : ""

  return (
    <Card className="bg-slate-900/50 border-slate-700 overflow-hidden backdrop-blur-sm shadow-xl">
      <div className="flex items-center justify-between p-3 sm:p-4 border-b border-slate-700 bg-gradient-to-r from-slate-800 to-slate-900">
        <h3 className="font-semibold text-white flex items-center gap-2 text-sm sm:text-base">
          <span className="text-green-400">✓</span> Response
        </h3>
        <Button
          onClick={handleCopy}
          size="sm"
          className="bg-slate-700 hover:bg-slate-600 text-white border border-slate-600 text-xs sm:text-sm"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
              Copied
            </>
          ) : (
            <>
              <Copy className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
              Copy
            </>
          )}
        </Button>
      </div>
      <div className="p-2 sm:p-4 overflow-auto max-h-[400px] sm:max-h-[500px] md:max-h-[600px] bg-slate-950/50">
        <pre
          className="text-[10px] sm:text-xs md:text-sm font-mono whitespace-pre-wrap break-all sm:break-words"
          dangerouslySetInnerHTML={{ __html: formattedJSON }}
        />
      </div>
    </Card>
  )
}

export default ResponseViewer
