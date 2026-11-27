import { type NextRequest } from "next/server"

export function getHostUrl(request?: NextRequest): string {
  if (typeof window !== "undefined") return window.location.origin

  if (request) {
    const forwardedProto = request.headers.get("x-forwarded-proto")
    const forwardedHost = request.headers.get("x-forwarded-host")
    const host = forwardedHost || request.headers.get("host")
    if (host) return `${forwardedProto || "https"}://${host}`
  }

  const vercelUrl = process.env.NEXT_PUBLIC_VERCEL_URL
  if (vercelUrl) return vercelUrl.startsWith("http") ? vercelUrl : `https://${vercelUrl}`
  return process.env.NEXT_PUBLIC_HOST_URL || "http://localhost:3000"
}

function isProxyUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    return /\/api\/proxy(?:-download)?$/.test(parsed.pathname) && parsed.searchParams.has("url")
  } catch {
    return value.includes("/api/proxy?url=") || value.includes("/api/proxy-download?url=")
  }
}

function getMediaProxyHost(request?: NextRequest): string {
  const configured = process.env.MEDIA_PROXY_BASE_URL?.trim() || "https://moviebox-proxy.omegatech.app"
  if (configured) return configured.replace(/\/$/, "")
  return getHostUrl(request)
}

export function proxyDownloadUrl(url: string, movieName?: string, quality?: string, request?: NextRequest): string {
  if (!url || isProxyUrl(url)) return url

  const proxyUrl = new URL(`${getMediaProxyHost(request)}/api/proxy-download`)
  proxyUrl.searchParams.set("url", url)
  if (movieName) proxyUrl.searchParams.set("name", movieName)
  if (quality) proxyUrl.searchParams.set("quality", quality)
  return proxyUrl.toString()
}

export function proxyUrl(url: string, request?: NextRequest): string {
  if (!url || isProxyUrl(url)) return url

  const proxy = new URL(`${getMediaProxyHost(request)}/api/proxy`)
  proxy.searchParams.set("url", url)
  return proxy.toString()
}

export function proxyUrls(data: any, isDownloadable = false, request?: NextRequest): any {
  if (!data) return data
  if (Array.isArray(data)) return data.map((item) => proxyUrls(item, isDownloadable, request))

  if (typeof data === "object") {
    const processed: any = {}
    for (const [key, value] of Object.entries(data)) {
      if (typeof value === "string" && /^https?:\/\//i.test(value)) {
        processed[key] = !value.includes("/api/") && !value.includes(getHostUrl(request))
          ? isDownloadable ? proxyDownloadUrl(value, undefined, undefined, request) : proxyUrl(value, request)
          : value
      } else if (value && typeof value === "object") {
        processed[key] = proxyUrls(value, isDownloadable, request)
      } else {
        processed[key] = value
      }
    }
    return processed
  }

  return data
}

export function firstMediaUrl(item: any): string | undefined {
  if (!item || typeof item !== "object") return typeof item === "string" ? item : undefined
  const candidates = [item.url, item.streamUrl, item.stream_url, item.playUrl, item.play_url, item.masterUrl, item.master_url, item.resourceUrl, item.resource_url, item.mediaUrl, item.media_url, item.fileUrl, item.file_url, item.videoUrl, item.video_url, item.downloadUrl, item.download_url, item.srcUrl, item.src_url, item.src, item.href, item.link]
  return candidates.find((value) => typeof value === "string" && value.length > 0)
}

export function qualityLabel(item: any): string {
  const value = item?.quality ?? item?.resolution ?? item?.definition ?? item?.name
  if (value === undefined || value === null || value === "") return "best"
  return /^\d+$/.test(String(value)) ? `${value}p` : String(value)
}
