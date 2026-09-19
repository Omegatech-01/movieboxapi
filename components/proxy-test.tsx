"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export function ProxyTest() {
  const [testing, setTesting] = useState(false)
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null)

  const testProxy = async () => {
    setTesting(true)
    setResult(null)

    try {
      // Test with a sample CDN URL
      const testUrl = "https://bcdnw.hakunaymatata.com/test.mp4"
      const response = await fetch(`/api/proxy?url=${encodeURIComponent(testUrl)}&test=true`)
      const data = await response.json()

      if (data.success) {
        setResult({ success: true, message: "Proxy is working! Geo-restrictions bypassed successfully." })
      } else {
        setResult({ success: false, message: data.error || "Proxy test failed" })
      }
    } catch (error) {
      setResult({ success: false, message: error instanceof Error ? error.message : "Proxy test failed" })
    } finally {
      setTesting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Proxy Test</CardTitle>
        <CardDescription>Test if the geo-restriction bypass proxy is working correctly</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button onClick={testProxy} disabled={testing}>
          {testing ? "Testing..." : "Test Proxy"}
        </Button>

        {result && (
          <div className="flex items-center gap-2">
            <Badge variant={result.success ? "default" : "destructive"}>{result.success ? "Success" : "Failed"}</Badge>
            <p className="text-sm">{result.message}</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
