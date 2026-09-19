/**
 * fztvseries.live (and mirrors) HTML-scraping client.
 * Ported from Python fzseries-api by Simatwa.
 */

import * as cheerio from "cheerio"

export const FZSERIES_MIRRORS = [
  "https://tvseries.in/",
  "https://mobiletvshows.site/",
  "https://fztvseries.live/",
]

const SITE_URL = (process.env.FZSERIES_DEFAULT_SITE || FZSERIES_MIRRORS[0]).replace(/\/$/, "")

const HEADERS = {
  Accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/png,image/svg+xml,*/*;q=0.8",
  "User-Agent":
    "Mozilla/5.0 (X11; Linux x86_64; rv:129.0) Gecko/20100101 Firefox/129.0",
  "Accept-Language": "en-US,en;q=0.9",
  Referer: SITE_URL + "/",
}

const TIMEOUT_MS = 20000
const cookieJar: Record<string, string> = {}

function abs(url: string | null | undefined): string {
  if (!url) return ""
  if (url.startsWith("//")) return "https:" + url
  if (url.startsWith("http")) return url
  if (url.startsWith("/")) return SITE_URL + url
  return SITE_URL + "/" + url
}

function captureCookies(res: Response) {
  const setCookies = res.headers.getSetCookie?.() || []
  for (const c of setCookies) {
    const [pair] = c.split(";")
    const [k, v] = pair.split("=")
    if (k && v) cookieJar[k.trim()] = v.trim()
  }
}

function cookieHeader() {
  return Object.entries(cookieJar)
    .map(([k, v]) => `${k}=${v}`)
    .join("; ")
}

let sessionInitialized = false
async function ensureSession() {
  if (sessionInitialized) return
  const res = await fetch(SITE_URL + "/", {
    headers: HEADERS,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  captureCookies(res)
  sessionInitialized = true
}

async function httpGet(url: string): Promise<string> {
  await ensureSession()
  const res = await fetch(url, {
    headers: { ...HEADERS, Cookie: cookieHeader() },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  captureCookies(res)
  if (!res.ok) throw new Error(`fzseries GET ${url} -> ${res.status}`)
  return res.text()
}

export type FzsSearchBy = "series" | "episodes"

export interface FzsSeries {
  title: string
  url: string
  cover_photo: string
  about: string
}

export interface FzsSearchResult {
  series: FzsSeries[]
  pagination: { first?: string; previous?: string; next?: string; last?: string }
}

export interface FzsSeason {
  title: string
  url: string
}

export interface FzsEpisode {
  title: string
  url: string
  size?: string
}

export async function fzsSearch(
  query: string,
  by: FzsSearchBy = "series",
): Promise<FzsSearchResult> {
  const url = new URL(SITE_URL + "/search.php")
  url.searchParams.set("search", query)
  url.searchParams.set("beginsearch", "")
  url.searchParams.set("insearch", "Search")
  url.searchParams.set("vsearch", "")
  url.searchParams.set("by", by)

  const html = await httpGet(url.toString())
  const $ = cheerio.load(html)

  // Find the "Searching for X in <by>" marker and parse only what follows.
  // Results live in <div class='mainbox3'> blocks with <table> rows containing
  //   <a href='subfolder-...'> (series) or <a href='episode.php?fileid=...'> (episodes).
  const series: FzsSeries[] = []
  const seen = new Set<string>()

  $("div.mainbox3 table").each((_, table) => {
    const $table = $(table)
    // skip tables nested inside the popular carousel
    if ($table.parents(".owl-carousel").length > 0) return

    const matchingAnchors = $table
      .find("a")
      .filter((_, a) => {
        const h = $(a).attr("href") || ""
        return /subfolder-/.test(h) || /episode\.php\?fileid=/.test(h)
      })
    if (matchingAnchors.length === 0) return

    // Prefer the anchor that has text content (the title), fall back to first.
    let titleAnchor = matchingAnchors.filter((_, a) => $(a).text().trim().length > 0).first()
    if (titleAnchor.length === 0) titleAnchor = matchingAnchors.first()

    const href = abs(titleAnchor.attr("href"))
    if (seen.has(href)) return
    seen.add(href)

    const titleText = titleAnchor.text().trim()
    const decodedHref = decodeURIComponent(href.split("/").pop() || "")
    const titleFromHref = decodedHref
      .replace(/^subfolder-/, "")
      .replace(/\.html?$/i, "")
    const title = titleText || titleAnchor.attr("alt") || titleFromHref
    const img = $table.find("img").first().attr("src") || ""
    const cover = img && !img.startsWith("data:") ? abs(img) : ""
    const about = $table.find("small").last().text().trim()
    if (href) series.push({ title, url: href, cover_photo: cover, about })
  })

  const pagination: FzsSearchResult["pagination"] = {}
  $("div.mainbox2 a").each((_, el) => {
    const $a = $(el)
    const link = abs($a.attr("href"))
    const text = $a.text().trim()
    if (text === "First") pagination.first = link
    else if (text === "Prev") pagination.previous = link
    else if (text === "Next") pagination.next = link
    else if (text === "Last") pagination.last = link
  })

  return { series, pagination }
}

export interface FzsSeriesPage {
  title: string
  cover_photo: string
  about: string
  seasons: FzsSeason[]
}

export async function fzsSeriesPage(seriesUrl: string): Promise<FzsSeriesPage> {
  if (!/\/subfolder-/.test(seriesUrl)) {
    throw new Error(`Invalid series page url '${seriesUrl}'`)
  }
  const html = await httpGet(seriesUrl)
  const $ = cheerio.load(html)
  const title = $("h2, h1").first().text().trim() || $("title").text().trim()
  const cover = abs($("img").first().attr("src"))
  const about = $("div.mainbox p").first().text().trim()

  const seasons: FzsSeason[] = []
  $("a").each((_, el) => {
    const $a = $(el)
    const href = $a.attr("href")
    if (href && /files-/.test(href)) {
      seasons.push({ title: $a.text().trim() || href, url: abs(href) })
    }
  })

  return { title, cover_photo: cover, about, seasons }
}

export async function fzsSeasonEpisodes(seasonUrl: string): Promise<FzsEpisode[]> {
  if (!/\/files-/.test(seasonUrl)) {
    throw new Error(`Invalid season url '${seasonUrl}'`)
  }
  const html = await httpGet(seasonUrl)
  const $ = cheerio.load(html)
  const episodes: FzsEpisode[] = []
  $("a").each((_, el) => {
    const $a = $(el)
    const href = $a.attr("href") || ""
    if (/episode\.php\?fileid=/.test(href)) {
      const title = $a.text().trim() || href
      episodes.push({ title, url: abs(href) })
    }
  })
  return episodes
}

export async function fzsEpisodeDownload(episodeUrl: string): Promise<{ url: string; filename?: string }> {
  if (!/episode\.php\?fileid=/.test(episodeUrl)) {
    throw new Error(`Invalid episode url '${episodeUrl}'`)
  }
  // Step 1: episode page -> dlink2 anchor
  const html1 = await httpGet(episodeUrl)
  const $1 = cheerio.load(html1)
  const downloadMp4Url = abs($1("a#dlink2").attr("href"))
  if (!downloadMp4Url || !/downloadmp4\.php\?fileid=/.test(downloadMp4Url)) {
    throw new Error("Could not extract dlink2 anchor")
  }

  // Step 2: downloadmp4 page -> filelink anchor
  const html2 = await httpGet(downloadMp4Url)
  const $2 = cheerio.load(html2)
  let filelinkHref = ""
  $2("a").each((_, el) => {
    const h = $2(el).attr("href") || ""
    if (/filelink\.php\?sn=/.test(h)) {
      filelinkHref = abs(h)
      return false
    }
  })
  if (!filelinkHref) throw new Error("Could not find filelink anchor")

  // Step 3: filelink page -> final URL
  const html3 = await httpGet(filelinkHref)
  const $3 = cheerio.load(html3)
  const finalUrl = abs($3("div.mainbox3 a, div.mainbox a").first().attr("href"))
  const filename = $3("textcolor1").first().text().trim() || undefined

  return { url: finalUrl, filename }
}
