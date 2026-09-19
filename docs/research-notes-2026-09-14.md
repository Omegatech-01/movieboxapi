# Verified MovieBox integration notes

Sources:
- https://github.com/pythonvista/moviebox-js-sdk
- https://raw.githubusercontent.com/pythonvista/moviebox-js-sdk/main/src/search.ts
- https://raw.githubusercontent.com/pythonvista/moviebox-js-sdk/main/src/stream.ts
- https://raw.githubusercontent.com/pythonvista/moviebox-js-sdk/main/src/download.ts
- https://github.com/solo12345689/moviebox-internal-api
- https://raw.githubusercontent.com/solo12345689/moviebox-internal-api/main/OFFICIAL_API_DOCUMENTATION.md
- https://github.com/Simatwa/moviebox-api/blob/main/assets/recons1/COMBINED.md
- https://github.com/Godszeal/Movie-Website/commit/e87e57e
- https://github.com/Godszeal/Movie-Website/commit/1f32963

Findings:

1. The stable legacy web contract used by the existing API is POST `/wefeed-h5-bff/web/subject/search` with JSON `{keyword, page, perPage, subjectType}`. The SDK maps `all=0`, `movie=1`, `tv=2`, `music=6`; example: `{keyword:"Titanic", page:1, perPage:4, subjectType:1}`. Stream metadata uses GET `/wefeed-h5-bff/web/subject/play?subjectId=...&se=...&ep=...`; movie requests use `se=0`, `ep=0`. Download metadata uses GET `/wefeed-h5-bff/web/subject/download?subjectId=...&se=...&ep=...`. Media URLs are in `stream.url`, `options[].url`, `downloads[].url`, `bestDownload.url`, and captions[].url.

2. The current MovieBox internal/mobile repository documents a newer POST search contract `/wefeed-mobile-bff/subject-api/search` with `{keyword, type, page, pageSize}` and play-info at `/wefeed-mobile-bff/subject-api/play-info` with `subjectId`, `se`, `ep`, optional `resourceId`. It requires server-side session/device/signature headers and stream-specific `signCookie`; these should not be exposed in browser code. The current legacy web endpoints still return HTTP 200 empty data in this sandbox, so a real-content fix may require migrating to the mobile/H5 contract rather than changing only pagination.

3. Godszeal/Movie-Website proxy commit `e87e57e` shows the desired media proxy behavior: allowlisted media hosts, `GET, HEAD, OPTIONS`, CORS headers exposing `Accept-Ranges`, `Content-Length`, `Content-Range`, `Content-Type`, `Content-Disposition`, forwarding `Range`, `Accept`, `If-None-Match`, `If-Modified-Since`, `If-Range`, forwarding upstream media metadata, redirects, cache-busting/range handling, and rejecting unsupported hosts. Commit `1f32963` changed downloads to `Cache-Control: no-store` while non-download media remains cacheable.

4. Do not blindly use `1.1.1.1` as a client-spoofed IP. If an upstream requires identity headers, generate them server-side and use a configurable value; forwarding arbitrary `X-Forwarded-For`, `CF-Connecting-IP`, and `X-Real-IP` can be unsafe and may be ignored by CDNs. The existing client currently sends those values to upstream, but the Movie-Website reference emphasizes browser/media headers and range handling rather than a fixed fake IP.
