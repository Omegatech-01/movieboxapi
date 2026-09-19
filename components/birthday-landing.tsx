"use client"

import { useEffect, useMemo, useState } from "react"
import { ArrowUpRight, Gift, Sparkles, X } from "lucide-react"

const birthdayMonth = 8
const birthdayDay = 25

function getNextBirthday() {
  const now = new Date()
  const birthday = new Date(now.getFullYear(), birthdayMonth, birthdayDay)
  if (birthday.getTime() <= now.getTime()) birthday.setFullYear(now.getFullYear() + 1)
  return birthday
}

function getTimeLeft(target: Date) {
  const distance = Math.max(0, target.getTime() - Date.now())
  return {
    days: Math.floor(distance / 86400000),
    hours: Math.floor((distance / 3600000) % 24),
    minutes: Math.floor((distance / 60000) % 60),
    seconds: Math.floor((distance / 1000) % 60),
  }
}

export function BirthdayLanding() {
  const [open, setOpen] = useState(true)
  const target = useMemo(getNextBirthday, [])
  const [timeLeft, setTimeLeft] = useState(() => getTimeLeft(target))

  useEffect(() => {
    const timer = window.setInterval(() => setTimeLeft(getTimeLeft(target)), 1000)
    return () => window.clearInterval(timer)
  }, [target])

  if (!open) return null

  return (
    <div className="birthday-modal" role="dialog" aria-modal="true" aria-labelledby="birthday-title">
      <button className="birthday-close" onClick={() => setOpen(false)} aria-label="Close birthday surprise"><X /></button>
      <div className="birthday-shell">
      <div className="birthday-orb birthday-orb-one" aria-hidden="true" />
      <div className="birthday-orb birthday-orb-two" aria-hidden="true" />
      <header className="birthday-nav">
        <a className="birthday-brand" href="/" aria-label="God's Zeal home">
          <span className="birthday-brand-mark"><Sparkles size={18} /></span>
          <span>God&apos;s Zeal <small>/ Godszealtech</small></span>
        </a>
        <span className="birthday-nav-note">A little something is on its way</span>
      </header>

      <section className="birthday-hero" aria-labelledby="birthday-title">
        <div className="birthday-kicker"><span /> BIRTHDAY COUNTDOWN <span /></div>
        <p className="birthday-overline">For Godwin Hephzibah</p>
        <h1 id="birthday-title">A new chapter<br /><em>deserves a celebration.</em></h1>
        <p className="birthday-intro">The best gifts are the ones that feel like a moment. Your surprise is ready whenever you are.</p>
        <div className="birthday-actions">
          <a className="birthday-primary" href="https://gift.gzhub.web.id" target="_blank" rel="noreferrer"><Gift size={17} /> Open your gift <ArrowUpRight size={16} /></a>
          <a className="birthday-secondary" href="https://gzportfolio.vercel.app" target="_blank" rel="noreferrer">Visit the portfolio <ArrowUpRight size={15} /></a>
        </div>
      </section>

      <section className="countdown-card" aria-label="Countdown to the next birthday">
        <div className="countdown-heading"><span>THE WAIT IS ALMOST OVER</span><span>SEPTEMBER 25</span></div>
        <div className="countdown-grid">
          {Object.entries(timeLeft).map(([label, value]) => <div className="countdown-unit" key={label}><strong>{String(value).padStart(2, "0")}</strong><span>{label}</span></div>)}
        </div>
      </section>

      <footer className="birthday-footer"><span>Made with intention by God&apos;s Zeal</span><span>25 · 09</span></footer>
      </div>
    </div>
  )
}
