import Link from "next/link"
import { ThemeToggle } from "@/components/theme-toggle"

export function MovieBoxNav({ active }: { active?: string }) {
  const links = [
    ["Home", "/"],
    ["Dashboard", "/dashboard"],
    ["Playground", "/playground"],
    ["Logs", "/logs"],
    ["Changelog", "/changelog"],
    ["Docs", "/docs"],
  ]
  return <nav className="topbar">
    <Link href="/" className="brand"><span className="brand-mark">GZ</span><span>MovieBox API</span><small>v3 · REST console</small></Link>
    <div className="nav-links">{links.map(([label, href]) => <Link key={href} href={href} className={active === label ? "active" : ""}>{label}</Link>)}</div>
    <div className="nav-actions"><ThemeToggle /><a className="soft-button" href="https://github.com/Godszeal/gzmovieboxapi-deploy" target="_blank" rel="noreferrer">GitHub ↗</a></div>
  </nav>
}

export function MovieBoxFooter() {
  return <footer><span>GZMovieBox API · MovieBox endpoints only</span><a href="https://wa.me/2349162864241" target="_blank" rel="noreferrer">Powered By God&apos;s Zeal †</a></footer>
}

export function PageIntro({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <header className="page-intro"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></header>
}
