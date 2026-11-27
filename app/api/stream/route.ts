import { type NextRequest, NextResponse } from "next/server"
import { movieBoxClient } from "@/lib/moviebox-client"
import { firstMediaUrl, proxyDownloadUrl, proxyUrl, proxyUrls, qualityLabel } from "@/lib/proxy-helper"

const corsHeaders = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" }
const errorJson = (error: string, status = 400) => NextResponse.json({ status: "error", statusCode: status, creator: "God's Zeal", error }, { status, headers: corsHeaders })

type StreamResource = { quality: string; url: string; streamUrl: string; downloadUrl: string; download_url: string }

function collectResources(value: any, request: NextRequest, output: StreamResource[] = [], seen = new Set<string>()): StreamResource[] {
  if (!value || typeof value !== "object") return output
  if (Array.isArray(value)) {
    for (const item of value) collectResources(item, request, output, seen)
    return output
  }

  const originalUrl = firstMediaUrl(value)
  if (originalUrl && /^https?:\/\//i.test(originalUrl)) {
    const label = qualityLabel(value)
    const urlKey = originalUrl.trim()
    const looksLikeVideo = /\.(m3u8|mp4|mkv|mpd|webm)(?:$|[?#])/i.test(urlKey)
      || [value.quality, value.resolution, value.definition, value.format, value.mimeType, value.type].some((v) => /video|\d{3,4}p|4k|hd|sd/i.test(String(v ?? "")))
    if (looksLikeVideo && !seen.has(urlKey)) {
      seen.add(urlKey)
      const stream = proxyUrl(originalUrl, request)
      output.push({
        quality: label,
        url: stream,
        streamUrl: stream,
        downloadUrl: proxyDownloadUrl(originalUrl, undefined, label, request),
        download_url: proxyDownloadUrl(originalUrl, undefined, label, request),
      })
    }
  }

  for (const child of Object.values(value)) {
    if (child && typeof child === "object") collectResources(child, request, output, seen)
  }
  return output
}

function chooseResource(resources: StreamResource[], requested: string): StreamResource | null {
  if (!resources.length) return null
  if (!requested || requested.toLowerCase() === "best") return resources[0]
  const wanted = requested.toLowerCase().replace(/\s+/g, "")
  return resources.find((item) => item.quality.toLowerCase().replace(/\s+/g, "") === wanted)
    || resources.find((item) => item.quality.toLowerCase().replace(/\s+/g, "").includes(wanted))
    || null
}

async function handle(request: NextRequest, input: any) {
  const { subjectId, detailPath, quality = "best", season = 0, episode = 0 } = input
  if (!subjectId || !detailPath) return errorJson("subjectId and detailPath are required")
  try {
    const upstream = await movieBoxClient.getStream(subjectId, detailPath, season, episode)
    const resources = collectResources(upstream, request)
    const selectedResource = chooseResource(resources, String(quality || "best"))
    return NextResponse.json({
      status: "success",
      statusCode: 200,
      creator: "God's Zeal",
      endpoint: "/api/stream",
      subjectId,
      detailPath,
      requestedQuality: quality,
      season,
      episode,
      resources,
      selectedResource,
      data: proxyUrls(upstream, false, request),
    }, { headers: corsHeaders })
  } catch (error) {
    return errorJson(error instanceof Error ? error.message : "API request failed", 502)
  }
}

export function OPTIONS() { return NextResponse.json({}, { headers: corsHeaders }) }
export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams
  return handle(request, { subjectId: p.get("subjectId"), detailPath: p.get("detailPath"), quality: p.get("quality") || "best", season: Number(p.get("season") || 0), episode: Number(p.get("episode") || 0) })
}
export async function POST(request: NextRequest) {
  try { return handle(request, await request.json()) } catch { return errorJson("Invalid request body") }
}
