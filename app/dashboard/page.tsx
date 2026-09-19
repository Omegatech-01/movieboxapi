"use client"

import { useEffect, useState } from "react"
import { MovieBoxFooter, MovieBoxNav, PageIntro } from "@/components/moviebox-chrome"

const routeGroups = [
  ["Discovery", "homepage · hot-movies-series · trending · popular-searches"],
  ["Search", "search · search-suggestions · search-suggestion"],
  ["Metadata", "item-details · recommendations · mirror-hosts"],
  ["Playback", "media · stream · subtitles · proxy · proxy-download"],
]

export default function DashboardPage() {
  const [hostStatus, setHostStatus] = useState("Checking…")
  const [latency, setLatency] = useState("—")
  useEffect(() => { const started = performance.now(); fetch("/api/mirror-hosts").then((response) => { setHostStatus(response.ok ? "Operational" : "Degraded"); setLatency(`${Math.round(performance.now() - started)} ms`) }).catch(() => setHostStatus("Offline")) }, [])
  return <main className="console-shell"><MovieBoxNav active="Dashboard" /><PageIntro eyebrow="SYSTEM OVERVIEW" title="A calm control room for your movie API." description="Monitor the MovieBox surface, validate upstream mirror health, and keep your deployment ready for Cloudflare or Katabump." />
    <section className="dashboard-stats"><div className="neumorph stat-card"><span>API status</span><strong className="good">● {hostStatus}</strong><small>Live from mirror health</small></div><div className="neumorph stat-card"><span>Probe latency</span><strong>{latency}</strong><small>Last request round trip</small></div><div className="neumorph stat-card"><span>Routes</span><strong>15</strong><small>MovieBox-only endpoints</small></div><div className="neumorph stat-card"><span>Deployment</span><strong>READY</strong><small>Build verified</small></div></section>
    <section className="dashboard-grid"><div className="neumorph dashboard-card"><div className="panel-heading"><div><span className="eyebrow">SURFACE MAP</span><h2>Route groups</h2></div><span className="status-dot">● focused</span></div>{routeGroups.map(([title, routes]) => <div className="route-group" key={title}><b>{title}</b><span>{routes}</span></div>)}</div><div className="neumorph dashboard-card"><span className="eyebrow">DEPLOYMENT CHECKLIST</span><h2>Ship with confidence</h2><ul className="check-list"><li><span>✓</span>Build completes with TypeScript and lint checks</li><li><span>✓</span>Proxy forwards byte-range playback requests</li><li><span>✓</span>Cloudflare-friendly CORS headers enabled</li><li><span>✓</span>Search suggestions expose GET and POST JSON</li></ul><a className="primary-button inline-button" href="/docs">Read deployment docs →</a></div></section><MovieBoxFooter /></main>
}
