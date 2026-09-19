import { MovieBoxFooter, MovieBoxNav, PageIntro } from "@/components/moviebox-chrome"
import { CopyCode } from "@/components/copy-code"

const examples = [
  ["Search", "GET /api/search?query=Titanic&subjectType=MOVIES&page=1&perPage=4", "Returns real matching MovieBox titles. The server bootstraps the H5 token before searching."],
  ["Suggestions", "GET /api/search-suggestions?query=tit&perPage=10", "Returns autocomplete words while the user types."],
  ["Homepage", "GET /api/homepage", "Returns featured MovieBox content."],
  ["Trending", "GET /api/trending?page=0&perPage=18", "Returns trending titles."],
  ["Popular searches", "GET /api/popular-searches", "Returns popular search terms."],
  ["Item details", "GET /api/item-details?subjectId=5390197429792821032", "Returns metadata for the documented Titanic fixture."],
  ["Media", "GET /api/media?subjectId=5390197429792821032&detailPath=titanic-m7a9yt0abq6&season=0&episode=0", "Returns normalized stream, download, and subtitle URLs."],
  ["Stream", "GET /api/stream?subjectId=5390197429792821032&detailPath=titanic-m7a9yt0abq6&season=0&episode=0&quality=720", "Returns playback metadata and proxied MP4 URLs."],
  ["Subtitles", "GET /api/subtitles?subjectId=5390197429792821032&detailPath=titanic-m7a9yt0abq6&season=0&episode=0", "Returns caption tracks and proxied subtitle URLs."],
  ["Stream proxy", "GET /api/proxy?url=ENCODED_MEDIA_URL", "Forwards range requests and media response headers."],
  ["Download proxy", "GET /api/proxy-download?url=ENCODED_MEDIA_URL&name=Titanic&quality=720p", "Forwards a ranged download with Content-Disposition."],
]

const jsSample = `const base = "https://movieboxapigz.vercel.app";
const proxy = "https://proxy.cinemind.name.ng";
const search = await fetch(
  base + "/api/search?query=Titanic&subjectType=MOVIES&page=1&perPage=4"
).then((r) => r.json());

const media = await fetch(
  base + "/api/media?subjectId=5390197429792821032" +
  "&detailPath=titanic-m7a9yt0abq6&season=0&episode=0"
).then((r) => r.json());

const streamUrl = media.data.stream.data.streams[0].url;
const downloadUrl = media.data.downloads.data.downloads[0].downloadUrl;
console.log({ search, streamUrl, downloadUrl, proxy });`

const pythonSample = `import requests

BASE = "https://movieboxapigz.vercel.app"
PROXY = "https://proxy.cinemind.name.ng"
params = {
    "query": "Titanic",
    "subjectType": "MOVIES",
    "page": 1,
    "perPage": 4,
}
search = requests.get(BASE + "/api/search", params=params, timeout=60).json()

media = requests.get(BASE + "/api/media", params={
    "subjectId": "5390197429792821032",
    "detailPath": "titanic-m7a9yt0abq6",
    "season": 0,
    "episode": 0,
}, timeout=60).json()
print(search["data"]["items"])
print(media["data"]["downloads"]["data"]["downloads"][0]["downloadUrl"])
print(PROXY)`

export default function DocsPage() {
  return <main className="console-shell"><MovieBoxNav active="Docs" /><PageIntro eyebrow="DEVELOPER DOCS" title="Real MovieBox integration recipes." description="The API is JSON-first, server-backed, and ready for browser, Vercel, or Pterodactyl clients. Use the real Titanic fixture below to verify your integration before switching to your own subject IDs." /><section className="docs-grid"><div className="neumorph docs-card"><span className="eyebrow">QUICK START</span><h2>Search and inspect media</h2><CopyCode language="curl" code={`curl "https://movieboxapigz.vercel.app/api/search?query=Titanic&subjectType=MOVIES&page=1&perPage=4"\n\ncurl "https://movieboxapigz.vercel.app/api/media?subjectId=5390197429792821032&detailPath=titanic-m7a9yt0abq6&season=0&episode=0"`} /><p>All JSON routes include CORS headers. Stream and download URLs returned by <code>/api/media</code> already point to the same-origin proxy, so browsers do not need direct CDN access.</p></div><div className="neumorph docs-card"><span className="eyebrow">ENDPOINT RECIPES</span>{examples.map(([name, command, description]) => <div className="doc-recipe" key={name}><b>{name}</b><code>{command}</code><small>{description}</small></div>)}</div></section><section className="docs-code-grid"><div className="neumorph docs-card"><span className="eyebrow">JAVASCRIPT</span><h2>Browser or Node.js</h2><CopyCode language="javascript" code={jsSample} /></div><div className="neumorph docs-card"><span className="eyebrow">PYTHON</span><h2>Requests client</h2><CopyCode language="python" code={pythonSample} /></div></section><section className="neumorph docs-card implementation-card"><span className="eyebrow">IMPLEMENTATION NOTES</span><h2>How the proxy works</h2><p>The server obtains the MovieBox H5 token cookie and bearer token through the search-suggestion bootstrap. It then calls search, detail, stream, and download routes server-side. Media proxy requests preserve Range, Content-Range, Content-Length, Accept-Ranges, ETag, and Last-Modified headers. If a CDN returns 403, 426, or 429, the proxy retries with MovieBox-compatible Referer and Origin values and hosted relay fallbacks.</p><p>For a series, replace the fixture values with the selected title&apos;s <code>subjectId</code> and <code>detailPath</code>, then pass the desired <code>season</code> and <code>episode</code>. Keep signed URLs intact and never expose upstream bearer tokens in frontend code.</p></section><MovieBoxFooter /></main>
}
