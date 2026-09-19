"use client"

import { useState } from "react"
import { MovieBoxFooter, MovieBoxNav, PageIntro } from "@/components/moviebox-chrome"
import { CopyCode } from "@/components/copy-code"

const routes = [
  ["Search", "GET", "/api/search?query=Titanic&subjectType=MOVIES&page=1&perPage=4", "Search with verified parameters"],
  ["Suggestions", "GET", "/api/search-suggestions?query=tit&perPage=10", "Autocomplete suggestions"],
  ["Homepage", "GET", "/api/homepage", "Featured content"],
  ["Trending", "GET", "/api/trending?page=0&perPage=18", "Trending titles"],
  ["Popular searches", "GET", "/api/popular-searches", "Search trends"],
  ["Item details", "GET", "/api/item-details?subjectId=5390197429792821032", "Titanic metadata example"],
  ["Media", "GET", "/api/media?subjectId=5390197429792821032&detailPath=titanic-m7a9yt0abq6&season=0&episode=0", "Stream/download/subtitle URLs"],
  ["Stream", "GET", "/api/stream?subjectId=5390197429792821032&detailPath=titanic-m7a9yt0abq6&season=0&episode=0&quality=720", "Movie playback metadata"],
  ["Subtitles", "GET", "/api/subtitles?subjectId=5390197429792821032&detailPath=titanic-m7a9yt0abq6&season=0&episode=0", "Subtitle tracks"],
]

type Route = typeof routes[number]

type Alert = { title: string; message: string } | null

export default function PlaygroundPage() {
  const [selected, setSelected] = useState<Route>(routes[0])
  const [method, setMethod] = useState("GET")
  const [path, setPath] = useState(routes[0][2])
  const [body, setBody] = useState('{\n  "subjectId": "5390197429792821032",\n  "detailPath": "titanic-m7a9yt0abq6",\n  "season": 0,\n  "episode": 0,\n  "quality": 720\n}')
  const [response, setResponse] = useState("Choose an endpoint, edit the request, and press Send request.")
  const [busy, setBusy] = useState(false)
  const [alert, setAlert] = useState<Alert>(null)
  const [copied, setCopied] = useState(false)

  function choose(route: Route) {
    setSelected(route)
    setMethod(route[1])
    setPath(route[2])
    setResponse(`Ready to test ${route[0]}. You can edit the request URL below.`)
  }

  async function send() {
    setAlert(null)
    setBusy(true)
    setResponse("Waiting for the API response…")
    try {
      const requestPath = path.trim()
      if (!requestPath.startsWith("/")) throw new Error("Request URL must start with /api or /")
      const options: RequestInit = {
        method,
        headers: { Accept: "application/json", ...(method === "POST" ? { "Content-Type": "application/json" } : {}) },
      }
      if (method === "POST") {
        JSON.parse(body)
        options.body = body
      }
      const result = await fetch(requestPath, options)
      const text = await result.text()
      let parsed: unknown
      try { parsed = JSON.parse(text) } catch { parsed = text }
      setResponse(JSON.stringify({ http: result.status, response: parsed }, null, 2))
      if (!result.ok) setAlert({ title: `Request returned HTTP ${result.status}`, message: typeof parsed === "object" && parsed && "error" in parsed ? String(parsed.error) : "Inspect the JSON response for details." })
    } catch (error) {
      const message = error instanceof Error ? error.message : "Request failed"
      setResponse(JSON.stringify({ error: message }, null, 2))
      setAlert({ title: "Request could not be sent", message })
    } finally {
      setBusy(false)
    }
  }

  async function copyUrl() {
    await navigator.clipboard.writeText(`${window.location.origin}${path}`)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
  }

  return (
    <main className="console-shell">
      <MovieBoxNav active="Playground" />
      <PageIntro eyebrow="FRONT-END PLAYGROUND" title="Test the whole MovieBox surface." description="Choose an endpoint, edit the complete request URL or JSON body, and inspect a styled JSON response. The editor is designed for phone screens too." />
      <section className="playground-grid">
        <aside className="neumorph playground-sidebar">
          <div className="panel-heading"><div><span className="eyebrow">ENDPOINTS</span><h2>Route tester</h2></div><span className="status-dot">● ready</span></div>
          {routes.map((route) => <button className={`playground-route ${selected[2] === route[2] ? "selected" : ""}`} key={route[2]} onClick={() => choose(route)}><span className="method">{route[1]}</span><span><b>{route[0]}</b><small>{route[3]}</small></span><span>→</span></button>)}
        </aside>
        <section className="neumorph playground-main">
          <div className="request-editor-heading"><div><span className="eyebrow">CUSTOM REQUEST</span><h2>Edit your parameters</h2></div><span className="response-code">{busy ? "sending" : "ready"}</span></div>
          <label className="editor-label" htmlFor="request-method">Method</label>
          <select id="request-method" className="method-select" value={method} onChange={(event) => setMethod(event.target.value)}><option>GET</option><option>POST</option></select>
          <label className="editor-label" htmlFor="request-path">Request URL and query parameters</label>
          <div className="request-path-row"><input id="request-path" className="request-path-input" value={path} onChange={(event) => setPath(event.target.value)} placeholder="/api/search?query=Titanic&perPage=10" spellCheck={false} /><button type="button" className="copy-url-button" onClick={copyUrl}>{copied ? "Copied" : "Copy GET URL"}</button></div>
          <p className="editor-hint">Edit anything after <code>/api</code>, including <code>subjectId</code>, <code>detailPath</code>, <code>season</code>, <code>episode</code>, <code>quality</code>, and pagination values.</p>
          <label className="editor-label" htmlFor="request-body">JSON body for POST requests</label>
          <textarea id="request-body" className="request-body" value={body} onChange={(event) => setBody(event.target.value)} spellCheck={false} />
          <button className="primary-button send-request-button" onClick={send} disabled={busy}>{busy ? <><span className="button-spinner" /> Sending…</> : "Send request"}</button>
          <div className="panel-heading response-heading"><div><span className="eyebrow">RESPONSE</span><h2>JSON inspector</h2></div></div>
          <div className={`response-container ${busy ? "is-loading" : ""}`}><div className="response-glow" /><CopyCode code={response} language="json" /></div>
        </section>
      </section>
      <MovieBoxFooter />
      {alert && <div className="modal-backdrop" role="presentation" onClick={() => setAlert(null)}><section className="alert-modal neumorph" role="alertdialog" aria-modal="true" onClick={(event) => event.stopPropagation()}><span className="alert-icon">!</span><span className="eyebrow">PLAYGROUND ALERT</span><h2>{alert.title}</h2><p>{alert.message}</p><button className="primary-button" onClick={() => setAlert(null)}>Close</button></section></div>}
    </main>
  )
}
