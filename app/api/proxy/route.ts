import { type NextRequest, NextResponse } from "next/server"
import { trackApiRequest } from "@/lib/stats-tracker"

// CORS headers for cross-origin requests
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Range, If-None-Match, If-Modified-Since, If-Range",
  "Access-Control-Expose-Headers": "Content-Length, Content-Range, Accept-Ranges, Content-Type, Content-Disposition, ETag, Last-Modified",
  "X-Content-Type-Options": "nosniff",
}

const CDN_PROXY_HEADERS = {
  "User-Agent": process.env.CDN_USER_AGENT || "okhttp/4.12.0",
  Referer: process.env.FORCE_REFERER_DOMAIN || "https://fmoviesunblocked.net/",
  Origin: process.env.FORCE_REFERER_DOMAIN || "https://fmoviesunblocked.net",
  "X-Client-Info": '{"timezone":"Africa/Nairobi"}',
  "Accept-Encoding": "gzip, deflate, br",
}

const CONFIGURED_IDENTITY_HEADERS: Record<string, string> = process.env.PROXY_CLIENT_IP ? {
  "X-Forwarded-For": process.env.PROXY_CLIENT_IP,
  "CF-Connecting-IP": process.env.PROXY_CLIENT_IP,
  "X-Real-IP": process.env.PROXY_CLIENT_IP,
} : {}

const MOVIEBOX_MEDIA_HOSTS = new Set([
  "bcdnxw.hakunaymatata.com",
  "pbcdnw.aoneroom.com",
  "cacdn.hakunaymatata.com",
  "api.zstlab.cyou",
  "zstlab.cyou",
])

function movieBoxIdentityHeaders(targetUrl: string): Record<string, string> {
  try {
    const hostname = new URL(targetUrl).hostname.toLowerCase()
    if (MOVIEBOX_MEDIA_HOSTS.has(hostname)) {
      return {
        "X-Forwarded-For": process.env.PROXY_CLIENT_IP || "1.1.1.1",
        "CF-Connecting-IP": process.env.PROXY_CLIENT_IP || "1.1.1.1",
        "X-Real-IP": process.env.PROXY_CLIENT_IP || "1.1.1.1",
      }
    }
  } catch {
    // Invalid targets are handled by the upstream fetch error response.
  }
  return CONFIGURED_IDENTITY_HEADERS
}

async function fetchMediaWithFallback(targetUrl: string, request: NextRequest, headers: HeadersInit): Promise<Response> {
  const method = request.method === "HEAD" ? "HEAD" : "GET"
  let response = await fetch(targetUrl, { method, headers, redirect: "follow" })
  if (![403, 426, 429].includes(response.status)) return response

  const range = request.headers.get("range")
  const fallbackOrigins = ["https://h5.aoneroom.com", "https://movieboxapp.in", "https://moviebox.pk"]
  for (const origin of fallbackOrigins) {
    response = await fetch(targetUrl, {
      method,
      headers: {
        ...CDN_PROXY_HEADERS,
        ...movieBoxIdentityHeaders(targetUrl),
        Referer: origin,
        Origin: origin,
        ...(range ? { Range: range } : {}),
      },
      redirect: "follow",
    })
    if (response.ok) return response
  }

  // Some hosted runtimes receive HTTP 426 from the MovieBox CDN even after
  // browser-header retries. API-Hub uses a public CDN relay as a final,
  // server-side fallback; preserve Range so Vercel can still seek MP4 media.
  const relayUrls = [
    `https://zst-proxy-cdn.vercel.app/api/proxy?url=${encodeURIComponent(targetUrl)}`,
    `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(targetUrl)}`,
    `https://corsproxy.io/?${encodeURIComponent(targetUrl)}`,
  ]
  for (const relayUrl of relayUrls) {
    try {
      response = await fetch(relayUrl, {
        method,
        headers: range ? { Range: range } : {},
        redirect: "follow",
      })
      if (response.ok) return response
    } catch {
      // Try the next relay without exposing relay internals to clients.
    }
  }
  return response
}

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders })
}

export async function GET(request: NextRequest) {
  // Track API request
  trackApiRequest()
  
  try {
    const { searchParams } = new URL(request.url)
    const targetUrl = searchParams.get("url")

    if (!targetUrl) {
      return NextResponse.json(
        { success: false, error: "URL parameter is required", creator: "God's Zeal" },
        { status: 400, headers: corsHeaders },
      )
    }

    // Decode the URL
    const decodedUrl = decodeURIComponent(targetUrl)

    const fetchHeaders: HeadersInit = {
      ...CDN_PROXY_HEADERS,
      ...movieBoxIdentityHeaders(decodedUrl),
      Accept: request.headers.get("accept") || "*/*",
      ...(request.headers.get("if-none-match") ? { "If-None-Match": request.headers.get("if-none-match")! } : {}),
      ...(request.headers.get("if-modified-since") ? { "If-Modified-Since": request.headers.get("if-modified-since")! } : {}),
      ...(request.headers.get("if-range") ? { "If-Range": request.headers.get("if-range")! } : {}),
      // Forward Range header for video streaming
      ...(request.headers.get("range") ? { Range: request.headers.get("range")! } : {}),
    }

    let response: Response

    try {
      // Try with primary headers first
      response = await fetchMediaWithFallback(decodedUrl, request, fetchHeaders)
    } catch (err) {
      if (err instanceof Error && err.message.includes("403")) {
        response = await fetchMediaWithFallback(decodedUrl, request, {
          ...CDN_PROXY_HEADERS,
          ...CONFIGURED_IDENTITY_HEADERS,
          Referer: "https://h5.aoneroom.com",
          Origin: "https://h5.aoneroom.com",
        })
      } else {
        throw err
      }
    }

    if (!response.ok) {
      return NextResponse.json(
        {
          success: false,
          error: `Failed to fetch resource`,
          status: response.status,
          statusText: response.statusText,
          creator: "God's Zeal",
        },
        { status: response.status >= 400 ? response.status : 500, headers: corsHeaders },
      )
    }

    // Get the content type
    const contentType = response.headers.get("content-type") || "application/octet-stream"

    const testMode = searchParams.get("test") === "true"
    if (testMode) {
      return NextResponse.json(
        {
          success: true,
          message: "Proxy working correctly",
          contentType,
          url: decodedUrl,
          creator: "God's Zeal",
        },
        { status: 200, headers: corsHeaders },
      )
    }

    // For actual streaming/download, return the media content
    const responseHeaders = new Headers(corsHeaders)
    responseHeaders.set("Content-Type", contentType)
    for (const name of ["content-range", "accept-ranges", "content-length", "content-disposition", "etag", "last-modified"]) {
      const value = response.headers.get(name)
      if (value) responseHeaders.set(name, value)
    }
    responseHeaders.set("Cache-Control", request.method === "HEAD" ? "public, max-age=3600" : "no-store")
    const proxyResponse = new NextResponse(request.method === "HEAD" ? null : response.body, {
      status: response.status,
      headers: responseHeaders,
    })

    return proxyResponse
  } catch (error) {
    console.error("Proxy error:", error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Proxy request failed", creator: "God's Zeal" },
      { status: 500, headers: corsHeaders },
    )
  }
}

export async function HEAD(request: NextRequest) {
  return GET(request)
}
