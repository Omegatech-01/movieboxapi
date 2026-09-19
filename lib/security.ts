import { NextRequest, NextResponse } from "next/server"

const rateLimitStore = new Map<string, { count: number; resetTime: number }>()

const RATE_LIMIT_WINDOW = 60 * 1000
const RATE_LIMIT_MAX_REQUESTS = 100

export function getRateLimitKey(request: NextRequest): string {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] || 
             request.headers.get("x-real-ip") || 
             "unknown"
  return ip
}

export function checkRateLimit(key: string): { allowed: boolean; remaining: number; resetIn: number } {
  const now = Date.now()
  const record = rateLimitStore.get(key)

  if (!record || now > record.resetTime) {
    rateLimitStore.set(key, { count: 1, resetTime: now + RATE_LIMIT_WINDOW })
    return { allowed: true, remaining: RATE_LIMIT_MAX_REQUESTS - 1, resetIn: RATE_LIMIT_WINDOW }
  }

  if (record.count >= RATE_LIMIT_MAX_REQUESTS) {
    return { allowed: false, remaining: 0, resetIn: record.resetTime - now }
  }

  record.count++
  return { allowed: true, remaining: RATE_LIMIT_MAX_REQUESTS - record.count, resetIn: record.resetTime - now }
}

export function rateLimitResponse(resetIn: number): NextResponse {
  return NextResponse.json(
    {
      status: "error",
      statusCode: 429,
      message: "Too many requests. Please try again later.",
      retryAfter: Math.ceil(resetIn / 1000),
      creator: "Godszeal",
      channel: "t.me/aitoolshub01",
    },
    {
      status: 429,
      headers: {
        "Retry-After": Math.ceil(resetIn / 1000).toString(),
        "X-RateLimit-Limit": RATE_LIMIT_MAX_REQUESTS.toString(),
        "X-RateLimit-Remaining": "0",
        "Access-Control-Allow-Origin": "*",
      },
    }
  )
}

export function validateApiKey(apiKey: string | null): boolean {
  const validKeys = ["Godszeal", "godszeal"]
  return validKeys.includes(apiKey || "")
}

export function sanitizeInput(input: string, maxLength: number = 10000): string {
  if (!input) return ""
  
  let sanitized = input.slice(0, maxLength)
  
  sanitized = sanitized.replace(/[<>]/g, (char) => {
    return char === "<" ? "&lt;" : "&gt;"
  })
  
  return sanitized.trim()
}

export function sanitizeUrl(url: string): string {
  if (!url) return ""
  
  try {
    const parsed = new URL(url)
    if (!["http:", "https:"].includes(parsed.protocol)) {
      return ""
    }
    return parsed.href
  } catch {
    if (url.match(/^[a-zA-Z0-9][a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)) {
      return `https://${url}`
    }
    return ""
  }
}

export function sanitizeCode(code: string, maxLength: number = 50000): string {
  if (!code) return ""
  return code.slice(0, maxLength)
}

export function addSecurityHeaders(headers: Record<string, string> = {}): Record<string, string> {
  return {
    ...headers,
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "X-XSS-Protection": "1; mode=block",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "geolocation=(), microphone=(), camera=()",
  }
}

export function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-API-Key",
    "Access-Control-Max-Age": "86400",
  }
}

export function createSecureResponse(
  data: any,
  status: number = 200,
  additionalHeaders: Record<string, string> = {}
): NextResponse {
  const headers = {
    ...corsHeaders(),
    ...addSecurityHeaders(),
    ...additionalHeaders,
  }

  return NextResponse.json(data, { status, headers })
}

export function validateImageUrl(url: string): boolean {
  if (!url) return false
  
  try {
    const parsed = new URL(url)
    if (!["http:", "https:"].includes(parsed.protocol)) {
      return false
    }
    
    const imageExtensions = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg", ".bmp"]
    const pathname = parsed.pathname.toLowerCase()
    const hasImageExtension = imageExtensions.some((ext) => pathname.endsWith(ext))
    
    const isImageService = [
      "imgur.com",
      "i.imgur.com",
      "cdn.discordapp.com",
      "media.discordapp.net",
      "pbs.twimg.com",
      "images.unsplash.com",
      "picsum.photos",
      "placeholder.com",
    ].some((domain) => parsed.hostname.includes(domain))

    return hasImageExtension || isImageService || true
  } catch {
    return false
  }
}
