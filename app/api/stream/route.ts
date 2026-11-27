import { type NextRequest, NextResponse } from "next/server"
import { movieBoxClient } from "@/lib/moviebox-client"
import { firstMediaUrl, proxyDownloadUrl, proxyUrl, proxyUrls, qualityLabel } from "@/lib/proxy-helper"

const corsHeaders = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" }
const errorJson = (error: string, status = 400) => NextResponse.json({ status: "error", statusCode: status, creator: "God's Zeal", error }, { status, headers: corsHeaders })

type StreamResource = { quality: string; format: string; url: string; streamUrl: string; downloadUrl: string; download_url: string }

const VIDEO_KEY = /(?:video|stream|play|resource|download|file|media|source|master|playlist)/i
const VIDEO_FORMAT = /\.(m3u8|mp4|mkv|mpd|webm)(?:$|[?#])/i

function addResource(originalUrl: string, meta: any, request: NextRequest, output: StreamResource[], seen: Set<string>) {
  if (!/^https?:\/\//i.test(originalUrl) || seen.has(originalUrl)) return
  const typeText = [meta?.mimeType, meta?.mime_type, meta?.contentType, meta?.content_type, meta?.type, meta?.format].map((v) => String(v ?? "")).join(" ")
  const hasVideoMetadata = /video|mpegurl|dash|mp4|m3u8|\d{3,4}p|4k|hd|sd/i.test(typeText)
    || [meta?.quality, meta?.resolution, meta?.definition].some((v) => v !== undefined && v !== null && String(v).length > 0)
  if (!VIDEO_FORMAT.test(originalUrl) && !hasVideoMetadata) return
  seen.add(originalUrl)
  const quality = qualityLabel(meta)
  const stream = proxyUrl(originalUrl, request)
  const download = proxyDownloadUrl(originalUrl, undefined, quality, request)
  const format = VIDEO_FORMAT.exec(originalUrl)?.[1]?.toUpperCase() || (typeText || "video").toUpperCase()
  output.push({ quality, format, url: stream, streamUrl: stream, downloadUrl: download, download_url: download })
}

function collectResources(value: any, request: NextRequest, output: StreamResource[] = [], seen = new Set<string>(), parentKey = "", parentMeta: any = {}): StreamResource[] {
  if (!value || typeof value !== "object") {
    if (typeof value === "string" && VIDEO_KEY.test(parentKey)) addResource(value, parentMeta, request, output, seen)
    return output
  }
  if (Array.isArray(value)) {
    for (const item of value) collectResources(item, request, output, seen, parentKey, parentMeta)
    return output
  }

  const candidate = firstMediaUrl(value)
  if (candidate) addResource(candidate, value, request, output, seen)

  for (const [key, child] of Object.entries(value)) {
    if (child && typeof child === "object") collectResources(child, request, output, seen, key, value)
    else if (typeof child === "string" && VIDEO_KEY.test(key)) addResource(child, value, request, output, seen)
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
      resourceCount: resources.length,
      resources,
      selectedResource,
      data: proxyUrls(upstream, false, request),
      ...(resources.length ? {} : { diagnostic: "MovieBox returned no recognizable video URL. Check upstream response structure, authentication, and selected episode." }),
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
