import { type NextRequest, NextResponse } from "next/server"
import { movieBoxClient, movieBoxClientV2, SubjectType } from "@/lib/moviebox-client"
import { trackApiRequest } from "@/lib/stats-tracker"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
}

function parseSubjectType(value: string | number): SubjectType {
  if (typeof value === "number" || /^\d+$/.test(String(value))) {
    const numeric = Number(value)
    return Object.values(SubjectType).includes(numeric) ? numeric : SubjectType.ALL
  }
  return SubjectType[String(value).toUpperCase() as keyof typeof SubjectType] ?? SubjectType.ALL
}

function hasItems(response: any): boolean {
  const items = response?.items || response?.data?.items
  return Array.isArray(items) && items.length > 0
}

async function searchWithFallback(query: string, subjectType: SubjectType, page: number, perPage: number) {
  const legacy = await movieBoxClient.search(query, subjectType, page, perPage)
  if (hasItems(legacy)) return { response: legacy, source: "legacy" }
  try {
    const h5 = await movieBoxClientV2.search(query, subjectType, page, perPage)
    return { response: hasItems(h5) ? h5 : legacy, source: hasItems(h5) ? "h5" : "legacy-empty" }
  } catch (fallbackError) {
    console.warn("MovieBox H5 search fallback failed:", fallbackError)
    return { response: legacy, source: "h5-auth-required" }
  }
}

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders })
}

export async function GET(request: NextRequest) {
  trackApiRequest()
  const searchParams = request.nextUrl.searchParams
  const query = searchParams.get("query") || searchParams.get("keyword") || searchParams.get("q")
  const subjectType = searchParams.get("subjectType") || "ALL"
  const page = Number.parseInt(searchParams.get("page") || "1")
  const perPage = Number.parseInt(searchParams.get("perPage") || "24")

  if (!query) {
    return NextResponse.json(
      {
        status: "error",
        statusCode: 400,
        error: "Query parameter is required",
        creator: "God's Zeal",
      },
      { status: 400, headers: corsHeaders },
    )
  }

  try {
    const subjectTypeValue = parseSubjectType(subjectType)
    const { response, source } = await searchWithFallback(query, subjectTypeValue, page, perPage)

    return NextResponse.json(
      {
        status: "success",
        statusCode: 200,
        creator: "God's Zeal",
        endpoint: "/api/search",
        query,
        subjectType,
        page,
        perPage,
        source,
        data: response,
      },
      { headers: corsHeaders },
    )
  } catch (error) {
    console.error("MovieBox API error:", error)
    return NextResponse.json(
      {
        status: "error",
        statusCode: 500,
        creator: "God's Zeal",
        endpoint: "/api/search",
        query,
        subjectType,
        page,
        perPage,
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
    const { query, subjectType = "ALL", page = 1, perPage = 24 } = body

    if (!query) {
      return NextResponse.json(
        {
          status: "error",
          statusCode: 400,
          error: "Query parameter is required",
          creator: "God's Zeal",
        },
        { status: 400, headers: corsHeaders },
      )
    }

    try {
      const subjectTypeValue = parseSubjectType(subjectType)
      const { response, source } = await searchWithFallback(query, subjectTypeValue, page, perPage)

      return NextResponse.json(
        {
          status: "success",
          statusCode: 200,
          creator: "God's Zeal",
          endpoint: "/api/search",
          query,
          subjectType,
          page,
          perPage,
          source,
          data: response,
        },
        { headers: corsHeaders },
      )
    } catch (error) {
      console.error("MovieBox API error:", error)
      return NextResponse.json(
        {
          status: "error",
          statusCode: 500,
          creator: "God's Zeal",
          endpoint: "/api/search",
          query,
          subjectType,
          page,
          perPage,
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
