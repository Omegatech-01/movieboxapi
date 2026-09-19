"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Check, Copy } from "lucide-react"

interface CopyUrlButtonProps {
  url: string
  className?: string
  disabled?: boolean
}

export function CopyUrlButton({ url, className, disabled }: CopyUrlButtonProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error("Failed to copy:", error)
    }
  }

  return (
    <Button
      onClick={handleCopy}
      size="sm"
      variant="outline"
      disabled={disabled || !url}
      className={`${className} ${copied ? "bg-green-500/20 border-green-500 text-green-400" : "border-slate-600 text-slate-300 hover:bg-slate-700"}`}
    >
      {copied ? (
        <>
          <Check className="w-4 h-4 mr-1" />
          Copied
        </>
      ) : (
        <>
          <Copy className="w-4 h-4 mr-1" />
          Copy URL
        </>
      )}
    </Button>
  )
}

export default CopyUrlButton
