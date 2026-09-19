import type { NextRequest } from "next/server"
import { trackApiRequest } from "@/lib/stats-tracker"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Range, If-None-Match, If-Modified-Since, If-Range",
  "Access-Control-Expose-Headers": "Content-Length, Content-Range, Accept-Ranges, Content-Type, Content-Disposition, ETag, Last-Modified",
  "X-Content-Type-Options": "nosniff",
}

const MOVIEBOX_MEDIA_HOSTS = new Set(["bcdnxw.hakunaymatata.com", "pbcdnw.aoneroom.com", "cacdn.hakunaymatata.com", "api.zstlab.cyou", "zstlab.cyou"])

function movieBoxIdentityHeaders(targetUrl: URL): Record<string, string> {
  if (!MOVIEBOX_MEDIA_HOSTS.has(targetUrl.hostname.toLowerCase()) && !process.env.PROXY_CLIENT_IP) return {}
  const ip = process.env.PROXY_CLIENT_IP || "1.1.1.1"
  return { "X-Forwarded-For": ip, "CF-Connecting-IP": ip, "X-Real-IP": ip }
}

function safeFilename(value: string | null, quality: string | null): string {
  const base = (value || "gzmovie_download")
    .replace(/\.[a-z0-9]{2,5}$/i, "")
    .replace(/[^a-z0-9\s_-]/gi, "")
    .trim()
    .replace(/\s+/g, "_")
    .slice(0, 120) || "gzmovie_download"
  const suffix = quality ? `_${quality.replace(/[^a-z0-9_-]/gi, "")}` : ""
  return `${base}${suffix}.mp4`
}

async function fetchDownloadWithFallback(targetUrl: URL, request: NextRequest, headers: HeadersInit): Promise<Response> {
  const method = request.method === "HEAD" ? "HEAD" : "GET"
  let response = await fetch(targetUrl, { method, headers, redirect: "follow" })
  if (![403, 426, 429].includes(response.status)) return response
  const range = request.headers.get("range")
  for (const origin of ["https://h5.aoneroom.com", "https://movieboxapp.in", "https://moviebox.pk"]) {
    const fallbackHeaders: Record<string, string> = {
      "User-Agent": process.env.CDN_USER_AGENT || "okhttp/4.12.0",
      Referer: origin,
      Origin: origin,
      Accept: request.headers.get("accept") || "*/*",
      "X-Client-Info": '{"timezone":"Africa/Nairobi"}',
      ...movieBoxIdentityHeaders(targetUrl),
      ...(range ? { Range: range } : {}),
    }
    if (process.env.PROXY_CLIENT_IP) {
      fallbackHeaders["X-Forwarded-For"] = process.env.PROXY_CLIENT_IP
      fallbackHeaders["CF-Connecting-IP"] = process.env.PROXY_CLIENT_IP
      fallbackHeaders["X-Real-IP"] = process.env.PROXY_CLIENT_IP
    }
    response = await fetch(targetUrl, { method, headers: fallbackHeaders, redirect: "follow" })
    if (response.ok) return response
  }
  const relayUrls = [
    `https://zst-proxy-cdn.vercel.app/api/proxy?url=${encodeURIComponent(targetUrl.toString())}`,
    `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(targetUrl.toString())}`,
    `https://corsproxy.io/?${encodeURIComponent(targetUrl.toString())}`,
  ]
  for (const relayUrl of relayUrls) {
    try {
      response = await fetch(relayUrl, { method, headers: range ? { Range: range } : {}, redirect: "follow" })
      if (response.ok) return response
    } catch {
      // Try the next relay.
    }
  }
  return response
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders })
}

async function handle(request: NextRequest) {
  const params = new URL(request.url).searchParams
  const targetUrl = params.get("url")
  if (!targetUrl) return Response.json({ error: "URL parameter is required" }, { status: 400, headers: corsHeaders })

  let decodedUrl: URL
  try {
    decodedUrl = new URL(targetUrl)
    if (!/^https?:$/.test(decodedUrl.protocol)) throw new Error("Unsupported URL protocol")
  } catch {
    return Response.json({ error: "A valid http(s) URL is required" }, { status: 400, headers: corsHeaders })
  }

  trackApiRequest()
  try {
    const headers: HeadersInit = {
      "User-Agent": process.env.CDN_USER_AGENT || "okhttp/4.12.0",
      Referer: process.env.FORCE_REFERER_DOMAIN || "https://fmoviesunblocked.net/",
      Origin: process.env.FORCE_REFERER_DOMAIN || "https://fmoviesunblocked.net",
      Accept: request.headers.get("accept") || "*/*",
      "X-Client-Info": '{"timezone":"Africa/Nairobi"}',
      ...movieBoxIdentityHeaders(decodedUrl),
    }
    if (process.env.PROXY_CLIENT_IP) {
      headers["X-Forwarded-For"] = process.env.PROXY_CLIENT_IP
      headers["CF-Connecting-IP"] = process.env.PROXY_CLIENT_IP
      headers["X-Real-IP"] = process.env.PROXY_CLIENT_IP
    }
    const range = request.headers.get("range")
    if (range) headers.Range = range
    for (const [incoming, outgoing] of [["if-none-match", "If-None-Match"], ["if-modified-since", "If-Modified-Since"], ["if-range", "If-Range"]] as const) {
      const value = request.headers.get(incoming)
      if (value) headers[outgoing] = value
    }

    const response = await fetchDownloadWithFallback(decodedUrl, request, headers)
    if (!response.ok) {
      return Response.json({ error: `Failed to fetch resource: ${response.status}`, status: response.status }, { status: response.status, headers: corsHeaders })
    }

    const outputHeaders = new Headers(corsHeaders)
    outputHeaders.set("Content-Type", response.headers.get("Content-Type") || "video/mp4")
    outputHeaders.set("Cache-Control", "no-store")
    for (const name of ["content-length", "content-range", "accept-ranges", "content-disposition", "etag", "last-modified"]) {
      const value = response.headers.get(name)
      if (value) outputHeaders.set(name, value)
    }
    outputHeaders.set("Content-Disposition", `attachment; filename="${safeFilename(params.get("name"), params.get("quality"))}"`)

    return new Response(request.method === "HEAD" ? null : response.body, { status: response.status, headers: outputHeaders })
  } catch (error) {
    console.error("Proxy download error:", error)
    return Response.json({ error: error instanceof Error ? error.message : "Proxy request failed" }, { status: 502, headers: corsHeaders })
  }
}

export const GET = handle
export const HEAD = handle
