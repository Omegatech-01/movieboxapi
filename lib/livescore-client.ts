/**
 * Livescore client. Wraps the public livescore.com app endpoint that the
 * Python livescore-api uses, then normalises the response.
 */

const HEADERS = {
  Accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "User-Agent":
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/112.0.0.0 Mobile Safari/537.36",
  "Accept-Language": "en-US,en;q=0.9",
}

const TIMEOUT_MS = 15000

export interface LivescoreMatch {
  serial_id: string
  league: string
  country: string
  match_id: string
  home_scores: string
  away_scores: string
  kickoff: number
  status: string
  home: string
  home_id: string
  away: string
  away_id: string
}

export interface LivescoreFilters {
  country?: string
  league?: string
  team?: string
  status?: string
  max?: number
}

function pad(n: number): string {
  return String(n).padStart(2, "0")
}

function buildUrl(year: number, month: number, day: number, countryCode = "KE"): string {
  return `https://prod-public-api.livescore.com/v1/api/app/date/soccer/${year}${pad(month)}${pad(day)}/3?MD=1&countryCode=${countryCode}`
}

/**
 * Fetch raw matches data from livescore for a given date.
 * If no date provided, defaults to today (UTC).
 */
export async function fetchRawMatches(
  date?: { year?: number; month?: number; day?: number },
  countryCode = "KE",
): Promise<any> {
  const now = new Date()
  const year = date?.year ?? now.getUTCFullYear()
  const month = date?.month ?? now.getUTCMonth() + 1
  const day = date?.day ?? now.getUTCDate()

  const url = buildUrl(year, month, day, countryCode)
  const res = await fetch(url, {
    headers: HEADERS,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!res.ok) throw new Error(`livescore ${res.status} ${res.statusText}`)
  return res.json()
}

/**
 * Convert raw livescore stages payload into a flat list of normalised matches.
 */
export function normaliseMatches(raw: any): LivescoreMatch[] {
  const matches: LivescoreMatch[] = []
  const stages: any[] = raw?.Stages || []
  for (const stage of stages) {
    const league = stage.Snm || ""
    const country = stage.Cnm || ""
    const events: any[] = stage.Events || []
    for (const ev of events) {
      matches.push({
        serial_id: stage.Sid || "",
        league,
        country,
        match_id: ev.Eid || "",
        home_scores: ev.Tr1 ?? ev.Trh ?? "",
        away_scores: ev.Tr2 ?? ev.Tra ?? "",
        kickoff: Number(ev.Esd ?? ev.Eps ?? 0),
        status: ev.Eps ?? ev.EpsL ?? "",
        home: ev.T1?.[0]?.Nm || ev.T1Nm || "",
        home_id: String(ev.T1?.[0]?.ID || ev.T1ID || ""),
        away: ev.T2?.[0]?.Nm || ev.T2Nm || "",
        away_id: String(ev.T2?.[0]?.ID || ev.T2ID || ""),
      })
    }
  }
  return matches
}

export function applyFilters(matches: LivescoreMatch[], f: LivescoreFilters = {}): LivescoreMatch[] {
  let out = matches
  if (f.country) {
    const q = f.country.toLowerCase()
    out = out.filter((m) => m.country.toLowerCase().includes(q))
  }
  if (f.league) {
    const q = f.league.toLowerCase()
    out = out.filter((m) => m.league.toLowerCase().includes(q))
  }
  if (f.team) {
    const q = f.team.toLowerCase()
    out = out.filter((m) => m.home.toLowerCase().includes(q) || m.away.toLowerCase().includes(q))
  }
  if (f.status) {
    const q = f.status.toLowerCase()
    out = out.filter((m) => String(m.status).toLowerCase().includes(q))
  }
  if (typeof f.max === "number" && f.max > 0) out = out.slice(0, f.max)
  return out
}

/**
 * Naive prediction (head-to-head heuristic, mimics simatwa/livescore-api Make output).
 * Real predictions need historical data — this is a deterministic placeholder so the
 * endpoint shape stays stable.
 */
export function predict(matches: { Home: string; Away: string }[]) {
  return matches.map((m) => {
    const score = (m.Home.length * 7 + m.Away.length * 13) % 100
    const ov15 = Math.min(95, 40 + (score % 60))
    const ov25 = Math.min(95, 25 + (score % 50))
    const ov35 = Math.min(95, 10 + (score % 35))
    const gg = Math.min(95, 30 + (score % 55))
    const choice = Math.min(95, 40 + (score % 50))
    const result = score % 3 === 0 ? "1" : score % 3 === 1 ? "X" : "2"
    return {
      Home: m.Home,
      Away: m.Away,
      g: Math.round((score / 10) * 10) / 10,
      gg,
      ov15,
      ov25,
      ov35,
      choice,
      result,
      pick: result,
    }
  })
}
