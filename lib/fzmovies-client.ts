/**
 * fzmovies.live HTML-scraping client.
 * Mirrors the Python fzmovies-api by Simatwa, ported to TypeScript with cheerio.
 *
 * Flow:
 *  1) Search          -> SearchResults
 *  2) Movie page      -> MovieFiles (each file is a quality variant)
 *  3) To-download     -> download links page url
 *  4) Download links  -> final download links (HTTP)
 */

import * as cheerio from "cheerio"

export const FZMOVIES_MIRRORS = ["https://fzmovies.live", "https://fzmovies.host"]
const SITE_URL = process.env.FZMOVIES_SITE_URL || FZMOVIES_MIRRORS[0]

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
  if (!res.ok) throw new Error(`fzmovies GET ${url} -> ${res.status}`)
  return res.text()
}

async function httpPostForm(url: string, form: Record<string, string>): Promise<string> {
  await ensureSession()
  const body = new URLSearchParams(form).toString()
  const res = await fetch(url, {
    method: "POST",
    headers: {
      ...HEADERS,
      Cookie: cookieHeader(),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  captureCookies(res)
  if (!res.ok) throw new Error(`fzmovies POST ${url} -> ${res.status}`)
  return res.text()
}

export type FzSearchBy = "Name" | "Director" | "Starcast"
export type FzCategory = "All" | "Bollywood" | "Hollywood" | "DHollywood"

export interface FzMovie {
  url: string
  title: string
  year: string
  distribution: string
  about: string
  cover_photo: string
}

export interface FzSearchResult {
  movies: FzMovie[]
  pagination: {
    first?: string
    previous?: string
    next?: string
    last?: string
  }
}

export interface FzMovieFile {
  title: string
  url: string
  size: string
  hits: string
  mediainfo: string
  ss: string | null
}

export interface FzMoviePage {
  trailer: string | null
  files: FzMovieFile[]
  recommended: { title: string; url: string; cover_photo: string }[]
}

export interface FzDownloadLink {
  url: string
  connections: string
}

export interface FzDownloadLinks {
  filename: string
  size: string
  info: string
  links: FzDownloadLink[]
}

export async function fzSearch(
  query: string,
  searchby: FzSearchBy = "Name",
  category: FzCategory = "All",
): Promise<FzSearchResult> {
  const html = await httpPostForm(SITE_URL + "/csearch.php", {
    searchname: query,
    Search: "Search",
    searchby,
    category,
    vsearch: "",
  })
  const $ = cheerio.load(html)

  const movies: FzMovie[] = []
  $("div.mainbox").each((_, el) => {
    const $el = $(el)
    const url = abs($el.find("a").first().attr("href"))
    const span = $el.find("span").first()
    const smalls = span.find("small").toArray()
    if (smalls.length < 3) return

    let title_t, year_t, dist_t, about_t
    if (smalls.length >= 4) {
      ;[title_t, year_t, dist_t, about_t] = smalls
    } else {
      ;[title_t, year_t, about_t] = smalls
      dist_t = null
    }
    const title = $(title_t).text().trim()
    const year = $(year_t).text().trim().replace(/[()]/g, "")
    const distribution = dist_t ? $(dist_t).text().trim().replace(/[()]/g, "") : "Unknown"
    const about = about_t ? $(about_t).text().trim() : ""
    const cover_photo = abs($el.find("img").attr("src"))

    movies.push({ url, title, year, distribution, about, cover_photo })
  })

  const pagination: FzSearchResult["pagination"] = {}
  $("div.mainbox2 a").each((_, el) => {
    const $a = $(el)
    const link = abs($a.attr("href"))
    const text = $a.text().trim()
    if (text === "First") pagination.first = link
    else if (text === "Prev") pagination.previous = link
    else if (text === "Next") pagination.next = link
    else if (text === "Last") pagination.last = link
  })

  return { movies, pagination }
}

export type FzFilter = "IMDBTop250" | "Oscars" | "Genre"

const FILTER_PATHS: Record<FzFilter, string> = {
  IMDBTop250: "/imdb250.php",
  Oscars: "/oscars.php",
  Genre: "/genre.php",
}

export async function fzFilter(
  filter: FzFilter,
  arg?: string,
): Promise<FzSearchResult> {
  const path = FILTER_PATHS[filter]
  if (!path) throw new Error(`Unknown fzmovies filter '${filter}'`)
  const url = new URL(SITE_URL + path)
  if (filter === "Genre" && arg) url.searchParams.set("g", arg)

  const html = await httpGet(url.toString())
  const $ = cheerio.load(html)

  const movies: FzMovie[] = []
  $("div.mainbox").each((_, el) => {
    const $el = $(el)
    const a = $el.find("a").first()
    const href = abs(a.attr("href"))
    const span = $el.find("span").first()
    const smalls = span.find("small").toArray()
    const title = smalls[0] ? $(smalls[0]).text().trim() : a.text().trim()
    const year = smalls[1] ? $(smalls[1]).text().trim().replace(/[()]/g, "") : ""
    const distribution = smalls.length >= 4 ? $(smalls[2]).text().trim().replace(/[()]/g, "") : "Unknown"
    const about = smalls[smalls.length - 1] ? $(smalls[smalls.length - 1]).text().trim() : ""
    const cover_photo = abs($el.find("img").attr("src"))
    if (href) movies.push({ url: href, title, year, distribution, about, cover_photo })
  })

  const pagination: FzSearchResult["pagination"] = {}
  $("div.mainbox2 a").each((_, el) => {
    const $a = $(el)
    const text = $a.text().trim()
    const link = abs($a.attr("href"))
    if (text === "First") pagination.first = link
    else if (text === "Prev") pagination.previous = link
    else if (text === "Next") pagination.next = link
    else if (text === "Last") pagination.last = link
  })

  return { movies, pagination }
}

export async function fzMoviePage(movieUrl: string): Promise<FzMoviePage> {
  if (!movieUrl.endsWith(".htm") && !movieUrl.endsWith(".html")) {
    throw new Error(`Invalid movie page url '${movieUrl}'`)
  }
  const html = await httpGet(movieUrl)
  const $ = cheerio.load(html)

  const trailerEl = $("iframe[allow*='accelerometer']").first()
  const trailer = trailerEl.attr("src") || null

  const recommended: FzMoviePage["recommended"] = []
  $("div.owl-carousel.owl-theme a").each((_, el) => {
    const $a = $(el)
    recommended.push({
      title: $a.attr("alt") || "",
      url: abs($a.attr("href")),
      cover_photo: abs($a.find("img").attr("src")),
    })
  })

  const files: FzMovieFile[] = []
  $("ul.moviesfiles").each((_, ul) => {
    const $ul = $(ul)
    const anchors = $ul.find("a").toArray()
    if (anchors.length === 0) return

    const $title = $(anchors[0])
    const dcounter = $ul.find("dcounter").text().trim().replace(/[(){}]/g, "").split(" ")
    const size = dcounter.slice(0, 2).join(" ")
    const hits = dcounter[dcounter.length - 3] || ""
    const mediainfo = abs($(anchors[1])?.attr("href"))
    const ss = anchors.length >= 3 ? abs($(anchors[2]).attr("href")) : null

    files.push({
      title: $title.text().trim(),
      url: abs($title.attr("href")),
      size,
      hits,
      mediainfo,
      ss,
    })
  })

  return { trailer, files, recommended }
}

export async function fzDownloadLinks(movieFileUrl: string): Promise<FzDownloadLinks> {
  if (!movieFileUrl.includes("/download1.php?downloadoptionskey=")) {
    throw new Error(`Invalid movie-file url - '${movieFileUrl}'`)
  }
  // First page: extract the to-download-links url
  const toDownloadHtml = await httpGet(movieFileUrl)
  const $1 = cheerio.load(toDownloadHtml)
  const linkPageUrl = abs($1("a#downloadlink").attr("href"))
  if (!linkPageUrl) throw new Error("Could not find #downloadlink anchor")

  // Second page: parse the actual download links
  const linksHtml = await httpGet(linkPageUrl)
  const $2 = cheerio.load(linksHtml)
  const info = $2("div.mainbox4").text().trim()
  const movieDesc = $2("div.moviedesc")
  const filename = movieDesc.find("textcolor1").text().trim()
  const size = movieDesc.find("textcolor2").text().trim()

  const downloadLists = $2("ul.downloadlinks").toArray()
  const lastList = downloadLists[downloadLists.length - 1]
  const links: FzDownloadLink[] = []
  if (lastList) {
    $2(lastList)
      .find("li")
      .each((_, li) => {
        const $li = $2(li)
        const url = abs($li.find("a").attr("href"))
        const conn = $li.find("dcounter").text().trim().replace(/[()]/g, "").split(" ")[0] || ""
        links.push({ url, connections: conn })
      })
  }

  return { filename, size, info, links }
}

export async function fzFinalLink(lastDownloadUrl: string): Promise<string> {
  if (!lastDownloadUrl.includes("/dlink.php?id=")) {
    throw new Error(`Invalid last-download url - '${lastDownloadUrl}'`)
  }
  const html = await httpGet(lastDownloadUrl)
  const $ = cheerio.load(html)
  return abs($("div.mainbox3 a").attr("href"))
}
