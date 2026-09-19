import { type NextRequest, NextResponse } from "next/server"
import { movieBoxClient } from "@/lib/moviebox-client"
import { proxyUrls } from "@/lib/proxy-helper"

const corsHeaders = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" }
const errorJson = (error: string, status = 400) => NextResponse.json({ status: "error", statusCode: status, creator: "God's Zeal", error }, { status, headers: corsHeaders })

async function handle(request: NextRequest, input: any) {
  const { subjectId, detailPath, quality = "best", season = 0, episode = 0 } = input
  if (!subjectId || !detailPath) return errorJson("subjectId and detailPath are required")
  try {
    const data = await movieBoxClient.getStream(subjectId, detailPath, season, episode)
    return NextResponse.json({ status: "success", statusCode: 200, creator: "God's Zeal", endpoint: "/api/stream", subjectId, detailPath, requestedQuality: quality, season, episode, data: proxyUrls(data, false, request) }, { headers: corsHeaders })
  } catch (error) {
    return errorJson(error instanceof Error ? error.message : "API request failed", 502)
  }
}
export function OPTIONS() { return NextResponse.json({}, { headers: corsHeaders }) }
export async function GET(request: NextRequest) { const p = request.nextUrl.searchParams; return handle(request, { subjectId: p.get("subjectId"), detailPath: p.get("detailPath"), quality: p.get("quality") || "best", season: Number(p.get("season") || 0), episode: Number(p.get("episode") || 0) }) }
export async function POST(request: NextRequest) { try { return handle(request, await request.json()) } catch { return errorJson("Invalid request body") } }
