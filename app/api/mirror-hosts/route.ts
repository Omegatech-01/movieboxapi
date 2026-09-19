import { type NextRequest, NextResponse } from "next/server"
import { movieBoxClient, MIRROR_HOSTS_V1, MIRROR_HOSTS_V2, MIRROR_HOSTS_V3 } from "@/lib/moviebox-client"
import { trackApiRequest } from "@/lib/stats-tracker"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
}

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders })
}

export async function GET(_request: NextRequest) {
  trackApiRequest()
  try {
    const probes = await movieBoxClient.getMirrorHosts()
    const sorted = [...probes].sort((a, b) => {
      if (a.reachable !== b.reachable) return a.reachable ? -1 : 1
      return a.latencyMs - b.latencyMs
    })

    return NextResponse.json(
      {
        status: "success",
        statusCode: 200,
        creator: "God's Zeal",
        endpoint: "/api/mirror-hosts",
        data: {
          v1: MIRROR_HOSTS_V1,
          v2: MIRROR_HOSTS_V2,
          v3: MIRROR_HOSTS_V3,
          probed: sorted,
          recommended: sorted.find((p) => p.reachable)?.host || null,
        },
      },
      { headers: corsHeaders },
    )
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        statusCode: 500,
        creator: "God's Zeal",
        endpoint: "/api/mirror-hosts",
        error: error instanceof Error ? error.message : "Mirror probe failed",
      },
      { status: 500, headers: corsHeaders },
    )
  }
}
