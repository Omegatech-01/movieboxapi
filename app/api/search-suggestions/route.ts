import { type NextRequest, NextResponse } from "next/server"
import { movieBoxClient, movieBoxClientV2 } from "@/lib/moviebox-client"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
}

function responseError(message: string, status: number, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ status: "error", statusCode: status, creator: "God's Zeal", ...extra, error: message }, { status, headers: corsHeaders })
}

async function handle(query: unknown, perPage: unknown, method: "GET" | "POST") {
  const value = String(query || "").trim()
  if (!value) return responseError("query is required", 400)

  const parsedPerPage = Number.parseInt(String(perPage ?? "10"), 10)
  const limit = Number.isFinite(parsedPerPage) ? Math.min(Math.max(parsedPerPage, 1), 25) : 10

  try {
    const legacy = await movieBoxClient.getSearchSuggestions(value, limit)
    const legacyItems = legacy?.items || legacy?.data?.items
    let data = legacy
    let source = "legacy"
    if (!Array.isArray(legacyItems) || legacyItems.length === 0) {
      try {
        const h5 = await movieBoxClientV2.getSearchSuggestions(value, limit)
        const h5Items = h5?.items || h5?.data?.items
        if (Array.isArray(h5Items) && h5Items.length > 0) {
          data = h5
          source = "h5"
        } else {
          source = "legacy-empty"
        }
      } catch (fallbackError) {
        console.warn("MovieBox H5 suggestions fallback failed:", fallbackError)
        source = "legacy-empty"
      }
    }
    return NextResponse.json({
      status: "success",
      statusCode: 200,
      creator: "God's Zeal",
      endpoint: "/api/search-suggestions",
      query: value,
      per_page: limit,
      source,
      data,
    }, { headers: corsHeaders })
  } catch (error) {
    console.error(`MovieBox suggestions ${method} error:`, error)
    return responseError(error instanceof Error ? error.message : "API request failed", 502, {
      endpoint: "/api/search-suggestions",
      query: value,
      per_page: limit,
    })
  }
}

export function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders })
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  return handle(params.get("query") || params.get("q") || params.get("keyword"), params.get("per_page") || params.get("perPage"), "GET")
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    return handle(body.query || body.q || body.keyword, body.per_page ?? body.perPage, "POST")
  } catch {
    return responseError("Invalid request body", 400)
  }
}
