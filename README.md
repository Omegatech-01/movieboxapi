# GZMovieBox API

> A focused MovieBox API and responsive neumorphic playground. The project separates JSON discovery from media delivery so the API can run on Vercel while a dedicated proxy runs on a persistent Node host.

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Proxy repository](https://img.shields.io/badge/media%20proxy-view%20repository-526dff)](https://github.com/Godszeal/gzmoviebox-media-proxy)

## Project links

| Resource | Link |
|---|---|
| Live API playground | [movieboxapigz.vercel.app](https://movieboxapigz.vercel.app/) |
| API repository | [github.com/Godszeal/gzmovieboxapi-deploy](https://github.com/Godszeal/gzmovieboxapi-deploy) |
| Dedicated proxy repository | [github.com/Godszeal/gzmoviebox-media-proxy](https://github.com/Godszeal/gzmoviebox-media-proxy) |
| Media proxy hostname | [proxy.cinemind.name.ng](https://proxy.cinemind.name.ng/) |

## What this repository contains

This deployment repository contains only MovieBox-oriented routes, the responsive API playground, documentation pages, authenticated upstream access, and URL shaping for the dedicated media proxy. It does not advertise unrelated social, AI, utility, or profile APIs.

The API returns search, suggestions, catalogue, details, stream, download, and subtitle data. When `MEDIA_PROXY_BASE_URL` is configured, media URLs are rewritten to the dedicated proxy so browser playback and ranged downloads do not depend on Vercel's outbound network.

## Endpoint reference

| Route | Methods | Purpose |
|---|---|---|
| `/api/homepage` | GET | Featured MovieBox homepage data |
| `/api/hot-movies-series` | GET | Hot movies and series |
| `/api/search` | GET, POST | Search movies and TV series |
| `/api/search-suggestions` | GET, POST | Autocomplete suggestions |
| `/api/search-suggestion` | GET, POST | Backward-compatible suggestion alias |
| `/api/trending` | GET | Trending titles |
| `/api/popular-searches` | GET | Popular search terms |
| `/api/recommendations` | GET | Recommendations for a subject |
| `/api/item-details` | GET, POST | Movie or series details |
| `/api/media` | GET, POST | Stream, download, and subtitle variants |
| `/api/stream` | GET, POST | Stream metadata |
| `/api/subtitles` | GET, POST | Subtitle metadata |
| `/api/proxy` | GET | API-side proxy compatibility route |
| `/api/proxy-download` | GET, HEAD | API-side download compatibility route |

All JSON routes return CORS headers. Search accepts `query`, `q`, or `keyword`. Suggestions also accept `per_page` and `perPage`.

## API examples

```bash
API="https://******.vercel.app"

curl "$API/api/search?query=Inception&perPage=10"
curl "$API/api/search-suggestions?query=In&per_page=8"
curl "$API/api/item-details?subjectId=SUBJECT_ID"
curl "$API/api/media?subjectId=SUBJECT_ID&detailPath=inception-example"
```

The `/api/media` response preserves upstream metadata and adds stable `streamUrl` and `downloadUrl` values. The media proxy preserves `Range`, `Content-Range`, `Accept-Ranges`, content length, and content type for HTML5 playback and resumable downloads.

## Architecture

```mermaid
flowchart LR
  U[Browser or mobile client] --> V[Vercel Next.js API and playground]
  V --> M[MovieBox upstream with server authentication]
  V --> P[MEDIA_PROXY_BASE_URL]
  P --> K[Katabump or Pterodactyl Node media proxy]
  K --> C[MovieBox CDN with browser-style headers]
  CF[Cloudflare Tunnel] -. public HTTPS .-> K
```

The recommended production split is simple: deploy this repository to Vercel, deploy [the media proxy](https://github.com/Godszeal/gzmoviebox-media-proxy) to a persistent Node host, and point `MEDIA_PROXY_BASE_URL` at the proxy's HTTPS hostname.

## Deploy to Vercel

### Dashboard deployment

1. Import `Godszeal/gzmovieboxapi-deploy` into Vercel.
2. Select the Next.js framework preset.
3. Use Node.js 20 or newer.
4. Install with `npm install --legacy-peer-deps` if the project settings require an explicit install command.
5. Use `npm run build` as the build command.
6. Add the environment variables below.
7. Deploy and open the root page to test the playground.

```env
MEDIA_PROXY_BASE_URL=https://proxy.cinemind.name.ng
NEXT_PUBLIC_HOST_URL=https://your-api-domain.example
MOVIEBOX_API_HOST=https://your-approved-moviebox-host.example
MOVIEBOX_API_HOST_V2=https://your-approved-moviebox-host-v2.example
CDN_USER_AGENT=okhttp/4.12.0
FORCE_REFERER_DOMAIN=https://fmoviesunblocked.net/
```

Only add upstream credentials or private tokens when your upstream provider requires them. Keep secrets in Vercel environment variables, not in browser code, README files, or Git history.

### Vercel CLI

```bash
npm install -g vercel
vercel login
vercel link
vercel env add MEDIA_PROXY_BASE_URL production
vercel --prod
```

## Deploy to Render

Render can host this Next.js application as a web service. It is suitable for the API/UI layer; keep the media proxy on a persistent service if the upstream CDN requires a stable outbound identity.

Use these settings:

```text
Runtime: Node
Build command: npm install --legacy-peer-deps && npm run build
Start command: npm start
Health check path: /
```

Set `PORT` from Render's assigned environment when needed. Configure `MEDIA_PROXY_BASE_URL` to the proxy hostname. Do not commit a `.env` file.

## Deploy to Railway

1. Create a Railway project from the GitHub repository.
2. Select the repository and deploy the detected Node service.
3. Set the build command to `npm install --legacy-peer-deps && npm run build`.
4. Set the start command to `npm start`.
5. Add `MEDIA_PROXY_BASE_URL` and the required upstream variables in Railway Variables.
6. Generate a Railway domain or attach a custom domain.

Railway is also suitable for the proxy repository if the service has a persistent process and the required outbound network access.

## Deploy to Pterodactyl or Katabump

For the API/UI layer, upload the repository to a Node.js egg and use:

```bash
npm install --legacy-peer-deps
npm run build
npm start
```

Bind the process to `0.0.0.0`. If the panel exposes `SERVER_PORT`, use:

```bash
npx next start -p ${SERVER_PORT:-5000} -H 0.0.0.0
```

For media delivery, use the dedicated [proxy repository](https://github.com/Godszeal/gzmoviebox-media-proxy), not this Next.js app. The proxy uses port `20019` in the current Katabump deployment and starts its Cloudflare connector through `npm start` when `CLOUDFLARE_TUNNEL_TOKEN` is present.

## Environment variables

| Variable | Required | Description |
|---|---:|---|
| `MEDIA_PROXY_BASE_URL` | Recommended | HTTPS base URL of the dedicated media proxy |
| `NEXT_PUBLIC_HOST_URL` | Optional | Public API URL shown in generated examples |
| `MOVIEBOX_API_HOST` | Optional | Upstream MovieBox host override |
| `MOVIEBOX_API_HOST_V2` | Optional | Secondary upstream host override |
| `CDN_USER_AGENT` | Optional | Upstream media request user agent |
| `FORCE_REFERER_DOMAIN` | Optional | Upstream media referer override |
| `PROXY_CLIENT_IP` | Proxy only | Stable outbound identity for the proxy service |

## Local development

```bash
git clone https://github.com/Godszeal/gzmovieboxapi-deploy.git
cd gzmovieboxapi-deploy
npm install --legacy-peer-deps
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. Run the production check with:

```bash
npm run lint
npx tsc --noEmit
npm run build
```

## Responsive UI screenshots

![GZMovieBox API responsive console](docs/screenshots/api-console.png)

The playground is designed for desktop and mobile widths. It includes editable request parameters, styled JSON responses, Prism-style code blocks, loading states, and a neumorphic visual system.

### GitHub actions and live metrics

[![Star repository](https://img.shields.io/badge/Star%20this%20repository-★★★★★-f6c343?logo=github&logoColor=white)](https://github.com/Godszeal/gzmovieboxapi-deploy/stargazers)
[![Fork repository](https://img.shields.io/badge/Fork%20this%20repository-available-526dff?logo=github&logoColor=white)](https://github.com/Godszeal/gzmovieboxapi-deploy/fork)
[![Total stars](https://img.shields.io/github/stars/Godszeal/gzmovieboxapi-deploy?style=for-the-badge&label=Total%20stars)](https://github.com/Godszeal/gzmovieboxapi-deploy/stargazers)
[![Total forks](https://img.shields.io/github/forks/Godszeal/gzmovieboxapi-deploy?style=for-the-badge&label=Total%20forks)](https://github.com/Godszeal/gzmovieboxapi-deploy/network/members)
[![Release downloads](https://img.shields.io/github/downloads/Godszeal/gzmovieboxapi-deploy/total?style=for-the-badge&label=Release%20downloads)](https://github.com/Godszeal/gzmovieboxapi-deploy/releases)
[![Live metrics](https://img.shields.io/badge/Live%20metrics-view%20traffic-20b486?style=for-the-badge&logo=github)](https://github.com/Godszeal/gzmovieboxapi-deploy/graphs/traffic)

The **Star** and **Fork** buttons open GitHub actions. Star, fork, and release-download badges are fetched dynamically from Shields/GitHub. The animated metrics image is refreshed daily by GitHub Actions; open **Insights → Traffic** for live traffic details.

## GitHub metrics

GitHub Actions refreshes `docs/metrics.json` and `docs/metrics.svg` daily from the authorized GitHub API. Stars, forks, and release downloads are dynamic Shields badges; views and clones are rolling traffic-window values because GitHub does not expose a lifetime view counter.

| Metric | Current value |
|---|---:|
| Stars | 0 |
| Forks | 0 |
| Watchers | 0 |
| Views, latest available 14-day window | 15 |
| Unique viewers, latest available window | 1 |
| Clones, latest available window | 15 |
| Unique cloners, latest available window | 2 |
| Release downloads | 0 |

![Live GitHub metrics](docs/metrics.svg)


For the latest live traffic details, open the repository's [Insights traffic page](https://github.com/Godszeal/gzmovieboxapi-deploy/graphs/traffic). 

## Security and operations

Never commit `.env`, Cloudflare tokens, upstream credentials, or private API keys. The media proxy repository ignores `.env` and prints a connection alert only after `cloudflared` registers the tunnel. Rotate any token that has appeared in shell history, logs, screenshots, or Git history.

## License

This project is distributed under the MIT License. See [LICENSE](LICENSE).

## References

[1]: https://vercel.com/docs "Vercel documentation"
[2]: https://render.com/docs "Render documentation"
[3]: https://docs.railway.com/ "Railway documentation"
[4]: https://pterodactyl.io/project/introduction.html "Pterodactyl documentation"
[5]: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/ "Cloudflare Tunnel documentation"
[6]: https://docs.github.com/en/repositories/viewing-activity-and-data-for-your-repository/seeing-repository-traffic "GitHub repository traffic documentation"
