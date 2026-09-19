import { MovieBoxFooter, MovieBoxNav, PageIntro } from "@/components/moviebox-chrome"

const changes = [
  ["14 Sep 2026", "MovieBox-only release", "Removed unrelated utility routes and focused the deployment repository on discovery, metadata, playback, subtitles, and proxies."],
  ["14 Sep 2026", "Neumorphic console", "Added a soft-shadow responsive landing page with live GET search testing and JSON inspection."],
  ["14 Sep 2026", "Reliable media URLs", "Normalized upstream media fields and added range-aware stream and download proxy responses."],
  ["14 Sep 2026", "Suggestions compatibility", "Added plural search suggestions plus the singular backward-compatible alias with GET and POST support."],
]

export default function ChangelogPage() {
  return <main className="console-shell"><MovieBoxNav active="Changelog" /><PageIntro eyebrow="RELEASE NOTES" title="Small changes, smoother streams." description="A clear record of the decisions that shape this compact MovieBox gateway." /><section className="timeline">{changes.map(([date, title, body]) => <article className="neumorph timeline-item" key={title}><span className="timeline-date">{date}</span><div><h2>{title}</h2><p>{body}</p></div></article>)}</section><MovieBoxFooter /></main>
}
