"use client"

import { useState, useEffect, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Copy,
  Check,
  Clock,
  Code2,
  Send,
  ChevronDown,
  ChevronUp,
  ImageIcon,
  ExternalLink,
} from "lucide-react"

export interface ApiParam {
  name: string
  label: string
  type: "text" | "number" | "select" | "textarea"
  placeholder?: string
  required?: boolean
  options?: string[]
  defaultValue?: string
  description?: string
}

export interface ApiTesterProps {
  name: string
  description: string
  endpoint: string
  method?: "GET" | "POST"
  allowMethodSwitch?: boolean
  params: ApiParam[]
  color?: string
  /**
   * If true, the apikey query/body parameter is appended automatically.
   * Defaults to true for backwards compatibility.
   */
  requiresApiKey?: boolean
}

function syntaxHighlight(json: string): string {
  if (!json) return ""
  const escaped = json
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
  return escaped.replace(
    /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
    (match) => {
      let cls = "text-amber-400"
      if (/^"/.test(match)) {
        cls = /:$/.test(match) ? "text-sky-400" : "text-emerald-400"
      } else if (/true|false/.test(match)) {
        cls = "text-fuchsia-400"
      } else if (/null/.test(match)) {
        cls = "text-rose-400"
      }
      return `<span class="${cls}">${match}</span>`
    },
  )
}

function findImageUrl(data: any): string | null {
  if (!data || typeof data !== "object") return null
  const candidates = [
    data?.data?.imageUrl,
    data?.data?.image_url,
    data?.data?.url,
    data?.data?.result,
    data?.imageUrl,
    data?.image_url,
    data?.url,
    data?.result,
  ]
  for (const c of candidates) {
    if (
      typeof c === "string" &&
      /^https?:\/\//.test(c) &&
      /\.(png|jpe?g|gif|webp|bmp|svg)(\?|$)/i.test(c)
    ) {
      return c
    }
  }
  return null
}

export function ApiTester({
  name,
  description,
  endpoint,
  method = "GET",
  allowMethodSwitch = false,
  params,
  color = "from-primary to-accent",
  requiresApiKey = true,
}: ApiTesterProps) {
  const [formData, setFormData] = useState<Record<string, string>>({})
  const [response, setResponse] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [responseTime, setResponseTime] = useState<number | null>(null)
  const [endpointUrl, setEndpointUrl] = useState("")
  const [copiedUrl, setCopiedUrl] = useState(false)
  const [copiedJson, setCopiedJson] = useState(false)
  const [copiedSnippet, setCopiedSnippet] = useState<string | null>(null)
  const [activeMethod, setActiveMethod] = useState<"GET" | "POST">(method)
  const [showResponse, setShowResponse] = useState(true)
  const [hostUrl, setHostUrl] = useState("")
  const [statusCode, setStatusCode] = useState<number | null>(null)

  useEffect(() => {
    setHostUrl(window.location.origin)
    const defaults: Record<string, string> = {}
    params.forEach((p) => {
      if (p.defaultValue !== undefined) defaults[p.name] = p.defaultValue
    })
    setFormData(defaults)
  }, [params])

  useEffect(() => {
    setActiveMethod(method)
  }, [method])

  const buildUrl = () => {
    const queryParams = new URLSearchParams()
    if (requiresApiKey) queryParams.append("apikey", "Godszeal")
    Object.entries(formData).forEach(([k, v]) => {
      if (v !== undefined && v !== "") queryParams.append(k, v)
    })
    const qs = queryParams.toString()
    return `${hostUrl}${endpoint}${qs ? `?${qs}` : ""}`
  }

  const buildBody = () => {
    const body: Record<string, any> = {}
    if (requiresApiKey) body.apikey = "Godszeal"
    Object.entries(formData).forEach(([k, v]) => {
      if (v !== undefined && v !== "") body[k] = v
    })
    return body
  }

  const handleTest = async () => {
    setIsLoading(true)
    setResponse(null)
    setStatusCode(null)
    const startTime = Date.now()

    try {
      const url = buildUrl()
      setEndpointUrl(url)

      let res: Response
      if (activeMethod === "POST") {
        res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildBody()),
        })
      } else {
        res = await fetch(url.replace(hostUrl, ""))
      }

      setStatusCode(res.status)
      const contentType = res.headers.get("content-type") || ""
      let data: any
      if (contentType.includes("application/json")) {
        data = await res.json()
      } else {
        const text = await res.text()
        try {
          data = JSON.parse(text)
        } catch {
          data = { raw: text.slice(0, 5000) }
        }
      }

      setResponseTime(Date.now() - startTime)
      setResponse(data)
      setShowResponse(true)

      // best-effort tracking
      fetch("/api/stats/track", { method: "POST" }).catch(() => {})
    } catch (error) {
      setResponseTime(Date.now() - startTime)
      setResponse({
        status: "error",
        message: error instanceof Error ? error.message : "Request failed",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const copyUrl = async () => {
    await navigator.clipboard.writeText(buildUrl())
    setCopiedUrl(true)
    setTimeout(() => setCopiedUrl(false), 2000)
  }

  const copyJson = async () => {
    if (!response) return
    await navigator.clipboard.writeText(JSON.stringify(response, null, 2))
    setCopiedJson(true)
    setTimeout(() => setCopiedJson(false), 2000)
  }

  const copySnippet = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text)
    setCopiedSnippet(key)
    setTimeout(() => setCopiedSnippet(null), 2000)
  }

  const getCurlCommand = () => {
    if (activeMethod === "POST") {
      return `curl -X POST "${hostUrl}${endpoint}" \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify(buildBody())}'`
    }
    return `curl -X GET "${buildUrl()}"`
  }

  const getPythonCode = () => {
    if (activeMethod === "POST") {
      return `import requests

response = requests.post(
    "${hostUrl}${endpoint}",
    json=${JSON.stringify(buildBody(), null, 4)}
)
data = response.json()
print(data)`
    }
    return `import requests

response = requests.get("${buildUrl()}")
data = response.json()
print(data)`
  }

  const getJsCode = () => {
    if (activeMethod === "POST") {
      return `const response = await fetch("${hostUrl}${endpoint}", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(${JSON.stringify(buildBody(), null, 2)})
});
const data = await response.json();
console.log(data);`
    }
    return `const response = await fetch("${buildUrl()}");
const data = await response.json();
console.log(data);`
  }

  const formattedJson = useMemo(
    () => (response ? syntaxHighlight(JSON.stringify(response, null, 2)) : ""),
    [response],
  )
  const previewImage = useMemo(() => findImageUrl(response), [response])
  const isSuccess =
    response &&
    (response.status === "success" ||
      response.statusCode === 200 ||
      (statusCode !== null && statusCode >= 200 && statusCode < 300))

  return (
    <Card className="border-border/50 overflow-hidden">
      <CardHeader className={`bg-gradient-to-r ${color} p-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <CardTitle className="text-white text-lg">{name}</CardTitle>
            <Badge variant="secondary" className="bg-white/20 text-white border-0">
              {activeMethod}
            </Badge>
          </div>
          <code className="text-white/80 text-xs sm:text-sm font-mono break-all">
            {endpoint}
          </code>
        </div>
        <p className="text-white/80 text-sm mt-1">{description}</p>
      </CardHeader>

      <CardContent className="p-4 sm:p-6 space-y-6">
        {/* Method tabs */}
        {allowMethodSwitch && (
          <div className="flex items-center gap-4">
            <Label className="text-sm font-medium">Method</Label>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={activeMethod === "GET" ? "default" : "outline"}
                onClick={() => setActiveMethod("GET")}
                className="px-4"
              >
                GET
              </Button>
              <Button
                size="sm"
                variant={activeMethod === "POST" ? "default" : "outline"}
                onClick={() => setActiveMethod("POST")}
                className="px-4"
              >
                POST
              </Button>
            </div>
          </div>
        )}

        {/* Parameters */}
        {(params.length > 0 || requiresApiKey) && (
          <div className="space-y-3">
            <Label className="text-sm font-medium">Parameters</Label>

            <div className="grid gap-4 sm:grid-cols-2">
              {requiresApiKey && (
                <div>
                  <Label className="text-xs text-muted-foreground mb-1.5 block">
                    API Key
                  </Label>
                  <Input
                    value="Godszeal"
                    disabled
                    className="bg-secondary/50 font-mono text-sm"
                  />
                </div>
              )}

              {params.map((param) => (
                <div key={param.name} className={param.type === "textarea" ? "sm:col-span-2" : ""}>
                  <Label className="text-xs text-muted-foreground mb-1.5 block">
                    {param.label}
                    {param.required && <span className="text-destructive ml-1">*</span>}
                  </Label>
                  {param.type === "select" && param.options ? (
                    <Select
                      value={formData[param.name] ?? ""}
                      onValueChange={(value) =>
                        setFormData({ ...formData, [param.name]: value })
                      }
                    >
                      <SelectTrigger className="bg-secondary/50">
                        <SelectValue placeholder={param.placeholder || "Select..."} />
                      </SelectTrigger>
                      <SelectContent>
                        {param.options.map((option) => (
                          <SelectItem key={option} value={option}>
                            {option || "(none)"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : param.type === "textarea" ? (
                    <textarea
                      placeholder={param.placeholder}
                      value={formData[param.name] ?? ""}
                      onChange={(e) =>
                        setFormData({ ...formData, [param.name]: e.target.value })
                      }
                      rows={3}
                      className="w-full rounded-md border border-input bg-secondary/50 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  ) : (
                    <Input
                      type={param.type}
                      placeholder={param.placeholder}
                      value={formData[param.name] ?? ""}
                      onChange={(e) =>
                        setFormData({ ...formData, [param.name]: e.target.value })
                      }
                      className="bg-secondary/50"
                    />
                  )}
                  {param.description && (
                    <p className="text-[11px] text-muted-foreground mt-1">{param.description}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex flex-wrap gap-3">
          <Button
            onClick={handleTest}
            disabled={isLoading}
            className={`gap-2 flex-1 sm:flex-none bg-gradient-to-r ${color} hover:opacity-90 text-white`}
          >
            {isLoading ? (
              <>
                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Testing...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Send Request
              </>
            )}
          </Button>
          <Button variant="outline" onClick={copyUrl} className="gap-2">
            {copiedUrl ? (
              <Check className="h-4 w-4 text-green-500" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            Copy URL
          </Button>
        </div>

        {/* Endpoint preview */}
        {endpointUrl && (
          <div className="p-3 rounded-lg bg-secondary/50 border border-border">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-muted-foreground">Full Endpoint URL</span>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                {statusCode !== null && (
                  <span
                    className={`font-mono ${
                      statusCode >= 200 && statusCode < 300
                        ? "text-green-500"
                        : statusCode >= 400
                          ? "text-rose-500"
                          : "text-amber-500"
                    }`}
                  >
                    {statusCode}
                  </span>
                )}
                {responseTime !== null && (
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {responseTime}ms
                  </span>
                )}
              </div>
            </div>
            <code className="text-xs font-mono break-all text-foreground">{endpointUrl}</code>
          </div>
        )}

        {/* Response */}
        {response && (
          <div className="space-y-4">
            <div
              className="flex items-center justify-between cursor-pointer"
              onClick={() => setShowResponse(!showResponse)}
            >
              <div className="flex items-center gap-2">
                <Label className="text-sm font-medium">Response</Label>
                <Badge
                  variant={isSuccess ? "default" : "destructive"}
                  className="text-xs"
                >
                  {isSuccess ? "success" : "error"}
                </Badge>
              </div>
              {showResponse ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </div>

            {showResponse && (
              <Tabs defaultValue="json" className="w-full">
                <TabsList className="w-full justify-start">
                  <TabsTrigger value="json" className="gap-2">
                    <Code2 className="h-3 w-3" />
                    JSON
                  </TabsTrigger>
                  {previewImage && (
                    <TabsTrigger value="preview" className="gap-2">
                      <ImageIcon className="h-3 w-3" />
                      Preview
                    </TabsTrigger>
                  )}
                  <TabsTrigger value="curl">cURL</TabsTrigger>
                  <TabsTrigger value="python">Python</TabsTrigger>
                  <TabsTrigger value="javascript">JS</TabsTrigger>
                </TabsList>

                <TabsContent value="json" className="mt-4">
                  <div className="relative rounded-lg border border-border bg-slate-950/80 overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-slate-900/80">
                      <span className="text-[11px] font-mono text-muted-foreground">
                        application/json
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 gap-1 text-xs"
                        onClick={copyJson}
                      >
                        {copiedJson ? (
                          <>
                            <Check className="h-3 w-3 text-green-500" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> Copy JSON
                          </>
                        )}
                      </Button>
                    </div>
                    <ScrollArea className="h-[340px]">
                      <pre
                        className="p-4 font-mono text-[12px] leading-relaxed whitespace-pre-wrap break-words"
                        dangerouslySetInnerHTML={{ __html: formattedJson }}
                      />
                    </ScrollArea>
                  </div>
                </TabsContent>

                {previewImage && (
                  <TabsContent value="preview" className="mt-4">
                    <div className="rounded-lg border border-border bg-secondary/30 p-4 flex flex-col items-center gap-3">
                      <img
                        src={previewImage}
                        alt="API result preview"
                        className="max-h-[400px] rounded-md shadow-lg"
                      />
                      <a
                        href={previewImage}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-primary inline-flex items-center gap-1 hover:underline"
                      >
                        Open original <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </TabsContent>
                )}

                {(["curl", "python", "javascript"] as const).map((lang) => {
                  const text =
                    lang === "curl"
                      ? getCurlCommand()
                      : lang === "python"
                        ? getPythonCode()
                        : getJsCode()
                  return (
                    <TabsContent key={lang} value={lang} className="mt-4">
                      <div className="relative rounded-lg border border-border bg-slate-950/80 overflow-hidden">
                        <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-slate-900/80">
                          <span className="text-[11px] font-mono text-muted-foreground">{lang}</span>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 gap-1 text-xs"
                            onClick={() => copySnippet(lang, text)}
                          >
                            {copiedSnippet === lang ? (
                              <>
                                <Check className="h-3 w-3 text-green-500" /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" /> Copy
                              </>
                            )}
                          </Button>
                        </div>
                        <ScrollArea className="h-[220px]">
                          <pre className="p-4 font-mono text-[12px] leading-relaxed whitespace-pre-wrap break-words text-slate-200">
                            {text}
                          </pre>
                        </ScrollArea>
                      </div>
                    </TabsContent>
                  )
                })}
              </Tabs>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default ApiTester
