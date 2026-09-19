"use client"

import { useMemo, useState } from "react"
import { MovieBoxFooter, MovieBoxNav } from "@/components/moviebox-chrome"
import { BirthdayLanding } from "@/components/birthday-landing"

const endpoints = [
  ["Search", "/api/search?query=Inception&perPage=10", "Find movies and series"],
  ["Suggestions", "/api/search-suggestions?query=In&per_page=8", "Autocomplete search terms"],
  ["Homepage", "/api/homepage", "Discover featured content"],
  ["Trending", "/api/trending?page=0&perPage=18", "Current trending titles"],
  ["Popular searches", "/api/popular-searches", "Community search trends"],
]

export default function Home() {
  const [query, setQuery] = useState("Inception")
  const [result, setResult] = useState("Run a request to inspect the JSON response.")
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState(endpoints[0][1])
  const origin = useMemo(() => typeof window === "undefined" ? (process.env.NEXT_PUBLIC_HOST_URL || "") : window.location.origin, [])

  async function run(path = `/api/search?query=${encodeURIComponent(query)}&perPage=10`) {
    setBusy(true); setSelected(path)
    try { const response = await fetch(path, { headers: { Accept: "application/json" } }); const data = await response.json(); setResult(JSON.stringify({ http: response.status, ...data }, null, 2)) }
    catch (error) { setResult(JSON.stringify({ error: error instanceof Error ? error.message : "Request failed" }, null, 2)) }
    finally { setBusy(false) }
  }

  return <main className="console-shell">
    <MovieBoxNav active="Home" />
    <section className="hero"><div className="eyebrow">UNOFFICIAL MOVIEBOX GATEWAY</div><h1>Search. Resolve.<br /><em>Stream beautifully.</em></h1><p>A focused MovieBox API for metadata, search suggestions, media resolution, subtitles, and CDN-aware playback proxies.</p><div className="hero-actions"><a className="primary-button" href="/playground">Open API playground ↓</a><code>{origin || "Current host"}/api/search?query=Inception</code></div></section>
    <section className="metrics"><div><strong>18</strong><span>MovieBox routes</span></div><div><strong>GET + POST</strong><span>JSON contracts</span></div><div><strong>206</strong><span>Range-ready media</span></div><div><strong>CF</strong><span>Proxy friendly</span></div></section>
    <section id="console" className="console-grid"><div className="endpoint-panel neumorph"><div className="panel-heading"><div><span className="eyebrow">ROUTE CATALOG</span><h2>MovieBox endpoints</h2></div><span className="status-dot">● online</span></div><div className="endpoint-list">{endpoints.map(([name, path, description]) => <button key={path} className={`endpoint-row ${selected === path ? "selected" : ""}`} onClick={() => run(path)}><span className="method">GET</span><span><b>{name}</b><small>{description}</small></span><span className="arrow">→</span></button>)}</div><div className="custom-query"><label>Search the catalog</label><div className="query-row"><input value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => event.key === "Enter" && run()} placeholder="Try Dune, Interstellar..." /><button className="primary-button" onClick={() => run()} disabled={busy}>{busy ? "Loading…" : "Run search"}</button></div></div></div><div className="response-panel neumorph"><div className="panel-heading"><div><span className="eyebrow">LIVE RESPONSE</span><h2>JSON inspector</h2></div><span className="response-code">{busy ? "…" : "200 OK"}</span></div><div className="url-bar"><span>GET</span>{selected}</div><pre>{result}</pre></div></section>
    <section className="feature-grid"><article className="neumorph"><span className="feature-icon">⌕</span><h3>Search first</h3><p>Search, suggestions, trending, homepage, and recommendation routes share a clean JSON envelope.</p></article><article className="neumorph"><span className="feature-icon">↗</span><h3>Media that plays</h3><p>Stream and download links are normalized and routed through range-aware proxies for Vercel or Pterodactyl.</p></article><article className="neumorph"><span className="feature-icon">◇</span><h3>Current host</h3><p className="host-note">{origin || "Detected from the browser URL"}</p><p>Deploy behind Vercel, Katabump, or Cloudflare without hardcoding a host into the frontend.</p></article></section>
    <MovieBoxFooter />
    <BirthdayLanding />
  </main>
}
