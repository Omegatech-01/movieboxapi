import { type NextRequest, NextResponse } from "next/server"
import { movieBoxClient } from "@/lib/moviebox-client"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
}

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders })
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const subjectId = searchParams.get("subjectId")

  if (!subjectId) {
    return NextResponse.json(
      {
        status: "error",
        statusCode: 400,
        error: "subjectId is required",
        creator: "God's Zeal",
      },
      { status: 400, headers: corsHeaders },
    )
  }

  try {
    const response = await movieBoxClient.getItemDetails(subjectId)

    return NextResponse.json(
      {
        status: "success",
        statusCode: 200,
        creator: "God's Zeal",
        endpoint: "/api/item-details",
        subjectId,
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
        endpoint: "/api/item-details",
        subjectId,
        error: error instanceof Error ? error.message : "API request failed",
      },
      { status: 500, headers: corsHeaders },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { subjectId } = body

    if (!subjectId) {
      return NextResponse.json(
        {
          status: "error",
          statusCode: 400,
          error: "subjectId is required",
          creator: "God's Zeal",
        },
        { status: 400, headers: corsHeaders },
      )
    }

    try {
      const response = await movieBoxClient.getItemDetails(subjectId)

      return NextResponse.json(
        {
          status: "success",
          statusCode: 200,
          creator: "God's Zeal",
          endpoint: "/api/item-details",
          subjectId,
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
          endpoint: "/api/item-details",
          subjectId,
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
