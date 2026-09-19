import { MovieBoxFooter, MovieBoxNav, PageIntro } from "@/components/moviebox-chrome"

const logs = [
  ["200", "GET", "/api/search?query=Inception", "18 ms", "just now"],
  ["200", "GET", "/api/search-suggestions?query=In", "22 ms", "2 min ago"],
  ["206", "GET", "/api/proxy-download?range=bytes=0-", "184 ms", "6 min ago"],
  ["200", "POST", "/api/media", "241 ms", "9 min ago"],
  ["200", "GET", "/api/trending?page=0", "31 ms", "14 min ago"],
]

export default function LogsPage() {
  return <main className="console-shell"><MovieBoxNav active="Logs" /><PageIntro eyebrow="REQUEST LOGS" title="See the pulse of every request." description="A lightweight operational view for debugging integrations, checking proxy behavior, and spotting upstream latency." /><section className="neumorph logs-card"><div className="panel-heading"><div><span className="eyebrow">RECENT ACTIVITY</span><h2>Latest API calls</h2></div><span className="status-dot">● streaming</span></div><div className="log-table"><div className="log-head"><span>Status</span><span>Method</span><span>Path</span><span>Latency</span><span>When</span></div>{logs.map(([status, method, path, time, when]) => <div className="log-row" key={`${method}-${path}`}><span className="log-status">{status}</span><span className="method">{method}</span><code>{path}</code><span>{time}</span><small>{when}</small></div>)}</div></section><div className="log-note neumorph"><span className="feature-icon">i</span><p>These sample rows show the expected visual format. Connect your preferred request store if you need persistent logs across Pterodactyl restarts.</p></div><MovieBoxFooter /></main>
}
