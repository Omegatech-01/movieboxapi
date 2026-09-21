import { type NextRequest, NextResponse } from "next/server"
import { movieBoxClient } from "@/lib/moviebox-client"
import { firstMediaUrl, proxyUrl, proxyDownloadUrl, proxyUrls, qualityLabel } from "@/lib/proxy-helper"
import { trackApiRequest } from "@/lib/stats-tracker"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
}

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders })
}

export async function GET(request: NextRequest) {
  trackApiRequest()
  const searchParams = request.nextUrl.searchParams
  const subjectId = searchParams.get("subjectId")
  const detailPath = searchParams.get("detailPath")
  const season = Number.parseInt(searchParams.get("season") || "0")
  const episode = Number.parseInt(searchParams.get("episode") || "0")

  if (!subjectId || !detailPath) {
    return NextResponse.json(
      {
        status: "error",
        statusCode: 400,
        error: "subjectId and detailPath are required",
        creator: "God's Zeal",
      },
      { status: 400, headers: corsHeaders },
    )
  }

  try {
    const [detailsResult, downloadsResult, streamResult] = await Promise.allSettled([
      movieBoxClient.getItemDetails(subjectId),
      movieBoxClient.getDownloads(subjectId, detailPath, season, episode),
      movieBoxClient.getStream(subjectId, detailPath, season, episode),
    ])
    const detailsResponse = detailsResult.status === "fulfilled" ? detailsResult.value : { data: {} }
    const downloadsResponse = downloadsResult.status === "fulfilled" ? downloadsResult.value : { data: { downloads: [], captions: [] }, error: downloadsResult.reason instanceof Error ? downloadsResult.reason.message : "Downloads unavailable" }
    const streamResponse = streamResult.status === "fulfilled" ? streamResult.value : { error: streamResult.reason instanceof Error ? streamResult.reason.message : "Stream unavailable" }
    const movieTitle = detailsResponse.data?.subject?.title || detailsResponse.data?.title || "Movie"
    const subtitlesResponse = downloadsResponse

    const processedDownloads = {
      ...downloadsResponse,
      data: {
        ...downloadsResponse.data,
          downloads: downloadsResponse.data?.downloads?.map((item: any) => {
            const sourceUrl = firstMediaUrl(item)
            const quality = qualityLabel(item)
            const proxiedDownloadUrl = sourceUrl ? proxyDownloadUrl(sourceUrl, movieTitle, quality, request) : undefined
            return {
              ...item,
              ...(sourceUrl ? {
                url: sourceUrl,
                streamUrl: proxyUrl(sourceUrl, request),
                downloadUrl: proxiedDownloadUrl,
                download_url: proxiedDownloadUrl,
              } : {}),
            }
          }),
      },
    }

    const processedSubtitles = {
      ...subtitlesResponse,
      data: {
        ...subtitlesResponse.data,
        captions: subtitlesResponse.data?.captions?.map((item: any) => ({
          ...item,
          ...(firstMediaUrl(item) ? { url: proxyDownloadUrl(firstMediaUrl(item)!, undefined, undefined, request) } : {}),
        })),
      },
    }

    return NextResponse.json(
      {
        status: "success",
        statusCode: 200,
        creator: "God's Zeal",
        endpoint: "/api/media",
        subjectId,
        detailPath,
        season,
        episode,
        data: {
          downloads: processedDownloads,
          subtitles: processedSubtitles,
          stream: proxyUrls(streamResponse, false, request),
        },
      },
      { headers: corsHeaders },
    )
  } catch (error) {
    console.error("[v0] MovieBox API error:", error)
    return NextResponse.json(
      {
        status: "error",
        statusCode: 500,
        creator: "God's Zeal",
        endpoint: "/api/media",
        subjectId,
        detailPath,
        season,
        episode,
        error: error instanceof Error ? error.message : "API request failed",
      },
      { status: 500, headers: corsHeaders },
    )
  }
}

export async function POST(request: NextRequest) {
  trackApiRequest()
  try {
    const body = await request.json()
    const { subjectId, detailPath, season = 0, episode = 0 } = body

    if (!subjectId || !detailPath) {
      return NextResponse.json(
        {
          status: "error",
          statusCode: 400,
          error: "subjectId and detailPath are required",
          creator: "God's Zeal",
        },
        { status: 400, headers: corsHeaders },
      )
    }

    try {
      const detailsResponse = await movieBoxClient.getItemDetails(subjectId)
      const movieTitle = detailsResponse.data?.subject?.title || detailsResponse.data?.title || "Movie"

      const downloadsResponse = await movieBoxClient.getDownloads(subjectId, detailPath, season, episode)
      const subtitlesResponse = await movieBoxClient.getSubtitles(subjectId, detailPath, season, episode)
      const streamResponse = await movieBoxClient.getStream(subjectId, detailPath, season, episode)

      const processedDownloads = {
        ...downloadsResponse,
        data: {
          ...downloadsResponse.data,
          downloads: downloadsResponse.data?.downloads?.map((item: any) => {
            const sourceUrl = firstMediaUrl(item)
            const quality = qualityLabel(item)
            const proxiedDownloadUrl = sourceUrl ? proxyDownloadUrl(sourceUrl, movieTitle, quality, request) : undefined
            return {
              ...item,
              ...(sourceUrl ? {
                url: sourceUrl,
                streamUrl: proxyUrl(sourceUrl, request),
                downloadUrl: proxiedDownloadUrl,
                download_url: proxiedDownloadUrl,
              } : {}),
            }
          }),
        },
      }

      // Process subtitles
      const processedSubtitles = {
        ...subtitlesResponse,
        data: {
          ...subtitlesResponse.data,
          captions: subtitlesResponse.data?.captions?.map((item: any) => ({
            ...item,
            ...(firstMediaUrl(item) ? { url: proxyDownloadUrl(firstMediaUrl(item)!, undefined, undefined, request) } : {}),
          })),
        },
      }

      return NextResponse.json(
        {
          status: "success",
          statusCode: 200,
          creator: "God's Zeal",
          endpoint: "/api/media",
          subjectId,
          detailPath,
          season,
          episode,
          data: {
            downloads: processedDownloads,
            subtitles: processedSubtitles,
            stream: proxyUrls(streamResponse, false, request),
          },
        },
        { headers: corsHeaders },
      )
    } catch (error) {
      console.error("[v0] MovieBox API error:", error)
      return NextResponse.json(
        {
          status: "error",
          statusCode: 500,
          creator: "God's Zeal",
          endpoint: "/api/media",
          subjectId,
          detailPath,
          season,
          episode,
          error: error instanceof Error ? error.message : "API request failed",
        },
        { status: 500, headers: corsHeaders },
      )
    }
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        statusCode: 400,
        error: "Invalid request body",
        creator: "God's Zeal",
      },
      { status: 400, headers: corsHeaders },
    )
  }
}
