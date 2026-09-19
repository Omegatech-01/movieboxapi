/**
 * TypeScript client for MovieBox API
 * Supports v1 (h5.aoneroom.com) and v2 (h5-api.aoneroom.com) endpoints,
 * mirror-host discovery, and dub-language streams.
 */

const globalCookieStore: Record<string, string> = {}
let bearerToken = ""

export const MIRROR_HOSTS_V1 = [
  "h5.aoneroom.com",
  "movieboxapp.in",
  "moviebox.pk",
  "moviebox.ph",
  "moviebox.id",
  "v.moviebox.ph",
  "netnaija.video",
]

export const MIRROR_HOSTS_V2 = ["h5-api.aoneroom.com"]

export const MIRROR_HOSTS_V3 = [
  "api6.aoneroom.com",
  "api5.aoneroom.com",
  "api4.aoneroom.com",
  "api4sg.aoneroom.com",
  "api3.aoneroom.com",
  "api6sg.aoneroom.com",
  "api.inmoviebox.com",
]

const SELECTED_HOST_V1 = process.env.MOVIEBOX_API_HOST || MIRROR_HOSTS_V1[0]
const SELECTED_HOST_V2 = process.env.MOVIEBOX_API_HOST_V2 || MIRROR_HOSTS_V2[0]
const HOST_PROTOCOL = "https"
const HOST_URL_V1 = `${HOST_PROTOCOL}://${SELECTED_HOST_V1}`
const HOST_URL_V2 = `${HOST_PROTOCOL}://${SELECTED_HOST_V2}`

const DEFAULT_REQUEST_HEADERS = {
  "X-Client-Info": '{"timezone":"Africa/Nairobi"}',
  "Accept-Language": "en-US,en;q=0.5",
  Accept: "application/json",
  "User-Agent":
    "Mozilla/5.0 (X11; Linux x86_64; rv:137.0) Gecko/20100101 Firefox/137.0",
  Referer: HOST_URL_V1,
  Host: SELECTED_HOST_V1,
  Connection: "keep-alive",
  "X-Forwarded-For": "1.1.1.1",
  "CF-Connecting-IP": "1.1.1.1",
  "X-Real-IP": "1.1.1.1",
}

const V2_REFERER = "https://videodownloader.site/"
const V2_REQUEST_HEADERS = {
  "X-Client-Info": '{"timezone":"Africa/Nairobi"}',
  "Accept-Language": "en-US,en;q=0.5",
  Accept: "application/json",
  "User-Agent":
    "Mozilla/5.0 (X11; Linux x86_64; rv:137.0) Gecko/20100101 Firefox/137.0",
  Referer: V2_REFERER,
  Host: SELECTED_HOST_V2,
}

export enum SubjectType {
  ALL = 0,
  MOVIES = 1,
  TV_SERIES = 2,
  EDUCATION = 5,
  MUSIC = 6,
  ANIME = 7,
  UNKNOWN = 9,
}

interface ApiResponse {
  code: number
  message: string
  data: any
}

function getAbsoluteUrl(relativePath: string, base: string = HOST_URL_V1): string {
  if (relativePath.startsWith("http")) return relativePath
  return `${base}${relativePath}`
}

function processApiResponse(json: ApiResponse): any {
  if (json.code === 0 && json.message === "ok") {
    return json.data
  }
  throw new Error(`Unsuccessful response: ${json.message || "Unknown error"}`)
}

export class MovieBoxClient {
  private appInfoFetched = false
  protected baseUrl: string
  protected headers: Record<string, string>

  constructor(baseUrl: string = HOST_URL_V1, headers: Record<string, string> = DEFAULT_REQUEST_HEADERS) {
    this.baseUrl = baseUrl
    this.headers = headers
  }

  async ensureCookiesAssigned(): Promise<void> {
    if (!this.appInfoFetched) {
      await this.fetchAppInfo()
      this.appInfoFetched = true
    }
  }

  private async fetchAppInfo(): Promise<void> {
    try {
      const url = getAbsoluteUrl("/wefeed-h5-bff/app/get-latest-app-pkgs?app_name=moviebox", this.baseUrl)
      const response = await fetch(url, {
        headers: this.headers,
        cache: "no-store",
      })

      if (response.ok) {
        const setCookieHeaders = response.headers.getSetCookie?.() || []
        setCookieHeaders.forEach((cookie) => {
          const parts = cookie.split(";")[0].split("=")
          if (parts.length === 2) {
            globalCookieStore[parts[0].trim()] = parts[1].trim()
          }
        })
      }
    } catch (error) {
      console.warn("Failed to fetch app info:", error)
    }

    try {
      const tokenResponse = await fetch(`${HOST_URL_V2}/wefeed-h5api-bff/subject/search-suggest`, {
        method: "POST",
        headers: {
          ...V2_REQUEST_HEADERS,
          "Content-Type": "application/json",
          ...(this.buildCookieHeader() ? { Cookie: this.buildCookieHeader() } : {}),
        },
        body: JSON.stringify({ keyword: "avatar", per_page: 0 }),
        cache: "no-store",
      })
      const tokenCookies = tokenResponse.headers.getSetCookie?.() || []
      for (const cookie of tokenCookies) {
        const pair = cookie.split(";")[0]
        const separator = pair.indexOf("=")
        if (separator < 1) continue
        const key = pair.slice(0, separator).trim()
        const value = pair.slice(separator + 1).trim()
        if (key && value) globalCookieStore[key] = value
        if (key === "token") bearerToken = value
      }
      const xUser = tokenResponse.headers.get("x-user")
      if (xUser) {
        try {
          const parsed = JSON.parse(xUser) as { token?: string }
          if (parsed.token) bearerToken = parsed.token
        } catch {
          // Optional metadata is not required when the token cookie is present.
        }
      }
    } catch (error) {
      console.warn("Failed to bootstrap MovieBox H5 token:", error)
    }
  }

  private buildCookieHeader(): string {
    return Object.entries(globalCookieStore)
      .map(([key, value]) => `${key}=${value}`)
      .join("; ")
  }

  async makeRequest(url: string, options: RequestInit = {}): Promise<Response> {
    await this.ensureCookiesAssigned()

    const cookieHeader = this.buildCookieHeader()
    const headers = {
      ...this.headers,
      ...(cookieHeader && { Cookie: cookieHeader }),
      ...(bearerToken && { Authorization: `Bearer ${bearerToken}` }),
      ...((options.headers as Record<string, string>) || {}),
    }

    let lastError: Error | null = null

    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const response = await fetch(url, {
          ...options,
          headers,
          cache: "no-store",
        })

        if ((response.status === 403 || response.status === 429) && attempt < 4) {
          lastError = new Error(`HTTP error! status: ${response.status}`)
          const delay = Math.min(300 * Math.pow(2, attempt), 3000)
          await new Promise((resolve) => setTimeout(resolve, delay))
          continue
        }

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`)
        }

        return response
      } catch (error) {
        lastError = error as Error
        if (attempt < 4) {
          const delay = Math.min(300 * Math.pow(2, attempt), 3000)
          await new Promise((resolve) => setTimeout(resolve, delay))
        }
      }
    }

    throw lastError || new Error("Request failed after 5 attempts")
  }

  async get(url: string, params?: Record<string, any>): Promise<Response> {
    const urlObj = new URL(url)
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          urlObj.searchParams.append(key, String(value))
        }
      })
    }
    return this.makeRequest(urlObj.toString())
  }

  async post(url: string, data: Record<string, any>): Promise<Response> {
    return this.makeRequest(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
  }

  async getHomepage(): Promise<any> {
    const url = getAbsoluteUrl("/wefeed-h5-bff/web/home", this.baseUrl)
    const response = await this.get(url)
    const json = await response.json()
    return processApiResponse(json)
  }

  async search(query: string, subjectType: SubjectType = SubjectType.ALL, page = 1, perPage = 24): Promise<any> {
    const url = getAbsoluteUrl("/wefeed-h5-bff/web/subject/search", this.baseUrl)
    const payload = { keyword: query, page, perPage, subjectType }
    const response = await this.post(url, payload)
    const json = await response.json()
    return processApiResponse(json)
  }

  async getTrending(page = 0, perPage = 18): Promise<any> {
    const url = getAbsoluteUrl("/wefeed-h5-bff/web/subject/trending", this.baseUrl)
    const params = { page, perPage, uid: "5591179548772780352" }
    const response = await this.get(url, params)
    const json = await response.json()
    return processApiResponse(json)
  }

  async getPopularSearches(): Promise<any> {
    const url = getAbsoluteUrl("/wefeed-h5-bff/web/subject/everyone-search", this.baseUrl)
    const response = await this.get(url)
    const json = await response.json()
    return processApiResponse(json)
  }

  async getSearchSuggestions(query: string, perPage = 10): Promise<any> {
    const url = getAbsoluteUrl("/wefeed-h5-bff/web/subject/search-suggest", this.baseUrl)
    const payload = { keyword: query, per_page: perPage }
    const response = await this.post(url, payload)
    const json = await response.json()
    return processApiResponse(json)
  }

  async getHotMoviesAndTVSeries(): Promise<any> {
    const url = getAbsoluteUrl("/wefeed-h5-bff/web/subject/search-rank", this.baseUrl)
    const response = await this.get(url)
    const json = await response.json()
    return processApiResponse(json)
  }

  async getItemDetails(subjectId: string): Promise<any> {
    const url = getAbsoluteUrl("/wefeed-h5-bff/web/subject/detail", this.baseUrl)
    const params = { subjectId }
    const response = await this.get(url, params)
    const json = await response.json()
    return processApiResponse(json)
  }

  /**
   * Get downloads + captions in a single response (legacy combined endpoint).
   */
  async getDownloads(subjectId: string, detailPath: string, season = 0, episode = 0): Promise<any> {
    const url = getAbsoluteUrl("/wefeed-h5-bff/web/subject/download", this.baseUrl)
    const refererUrl = `https://fmoviesunblocked.net/spa/videoPlayPage/movies/${detailPath}?id=${subjectId}&type=/movie/detail`
    const response = await this.makeRequest(
      url + "?" + new URLSearchParams({ subjectId, se: String(season), ep: String(episode) }).toString(),
      {
        headers: {
          Referer: refererUrl,
          Origin: "https://fmoviesunblocked.net",
        },
      },
    )
    return response.json()
  }

  // Subtitles share the same response shape as getDownloads on this upstream.
  async getSubtitles(subjectId: string, detailPath: string, season = 0, episode = 0): Promise<any> {
    return this.getDownloads(subjectId, detailPath, season, episode)
  }

  /**
   * Streaming/play endpoint. Optionally accepts dub/audio language code.
   */
  async getStream(
    subjectId: string,
    detailPath: string,
    season = 0,
    episode = 0,
    dub?: string,
  ): Promise<any> {
    const url = getAbsoluteUrl("/wefeed-h5-bff/web/subject/play", this.baseUrl)
    const params: Record<string, string> = {
      subjectId,
      se: String(season),
      ep: String(episode),
    }
    if (dub) params.dub = dub

    const refererUrl = `https://fmoviesunblocked.net/spa/videoPlayPage/movies/${detailPath}?id=${subjectId}&type=/movie/detail`
    const response = await this.makeRequest(url + "?" + new URLSearchParams(params).toString(), {
      headers: {
        Referer: refererUrl,
        Origin: "https://fmoviesunblocked.net",
      },
    })
    return response.json()
  }

  async getRecommendations(subjectId: string, page = 1, perPage = 24): Promise<any> {
    const url = getAbsoluteUrl("/wefeed-h5-bff/web/subject/detail-rec", this.baseUrl)
    const params = { subjectId, page, perPage }
    const response = await this.get(url, params)
    const json = await response.json()
    return processApiResponse(json)
  }

  /**
   * Probe each known mirror host and return its reachability status.
   */
  async getMirrorHosts(): Promise<Array<{ host: string; reachable: boolean; latencyMs: number; statusCode?: number }>> {
    const allHosts = [...MIRROR_HOSTS_V1, ...MIRROR_HOSTS_V2]
    const probes = allHosts.map(async (host) => {
      const start = Date.now()
      try {
        const res = await fetch(`https://${host}/`, {
          method: "HEAD",
          headers: { "User-Agent": this.headers["User-Agent"] },
          signal: AbortSignal.timeout(5000),
        })
        return {
          host,
          reachable: res.status < 500,
          latencyMs: Date.now() - start,
          statusCode: res.status,
        }
      } catch {
        return { host, reachable: false, latencyMs: Date.now() - start }
      }
    })
    return Promise.all(probes)
  }
}

/**
 * V2 client targets h5-api.aoneroom.com with the newer wefeed-h5api-bff routes.
 */
export class MovieBoxClientV2 extends MovieBoxClient {
  constructor() {
    super(HOST_URL_V2, V2_REQUEST_HEADERS)
  }

  async search(query: string, subjectType: SubjectType = SubjectType.ALL, page = 1, perPage = 24): Promise<any> {
    const url = `${HOST_URL_V2}/wefeed-h5api-bff/subject/search`
    const response = await this.post(url, { keyword: query, page, perPage, subjectType })
    const json = await response.json()
    return processApiResponse(json)
  }

  async getSearchSuggestions(query: string, perPage = 10): Promise<any> {
    const url = `${HOST_URL_V2}/wefeed-h5api-bff/subject/search-suggest`
    const response = await this.post(url, { keyword: query, per_page: perPage })
    const json = await response.json()
    return processApiResponse(json)
  }

  async getHomepage(): Promise<any> {
    const url = `${HOST_URL_V2}/wefeed-h5api-bff/page-api/home`
    const response = await this.get(url)
    const json = await response.json()
    return processApiResponse(json)
  }

  async getItemDetails(subjectId: string): Promise<any> {
    // Try multiple v2 detail paths and return the first that succeeds.
    const paths = [
      "/wefeed-h5api-bff/page-api/subject/detail",
      "/wefeed-h5api-bff/page-api/subject/get",
      "/wefeed-h5api-bff/subject-api/get",
    ]
    let lastErr: any
    for (const p of paths) {
      try {
        const url = `${HOST_URL_V2}${p}`
        const response = await this.get(url, { subjectId })
        const json = await response.json()
        return processApiResponse(json)
      } catch (e) {
        lastErr = e
      }
    }
    throw lastErr || new Error("All v2 detail endpoints failed")
  }
}

export const movieBoxClient = new MovieBoxClient()
export const movieBoxClientV2 = new MovieBoxClientV2()
