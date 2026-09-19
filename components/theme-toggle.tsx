"use client"

import { useEffect, useState } from "react"

export function ThemeToggle() {
  const [dark, setDark] = useState(false)

  useEffect(() => {
    const enabled = window.localStorage.getItem("gz-theme") === "dark"
    setDark(enabled)
    document.documentElement.classList.toggle("dark-theme", enabled)
  }, [])

  function toggle() {
    const next = !dark
    setDark(next)
    document.documentElement.classList.toggle("dark-theme", next)
    window.localStorage.setItem("gz-theme", next ? "dark" : "light")
  }

  return <button className="theme-toggle" type="button" onClick={toggle} aria-label={dark ? "Use light theme" : "Use dark theme"}>{dark ? "☼ Light" : "◐ Dark"}</button>
}
