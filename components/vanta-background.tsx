"use client"

import { useEffect, useRef } from "react"

declare global {
  interface Window {
    VANTA: any
    THREE: any
  }
}

export default function VantaBackground() {
  const vantaRef = useRef<HTMLDivElement>(null)
  const vantaEffect = useRef<any>(null)

  useEffect(() => {
    if (!vantaRef.current) return

    // Load Three.js
    const threeScript = document.createElement("script")
    threeScript.src = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r134/three.min.js"
    threeScript.async = true

    // Load Vanta.js NET effect
    const vantaScript = document.createElement("script")
    vantaScript.src = "https://cdn.jsdelivr.net/npm/vanta@latest/dist/vanta.net.min.js"
    vantaScript.async = true

    threeScript.onload = () => {
      vantaScript.onload = () => {
        if (window.VANTA && !vantaEffect.current) {
          vantaEffect.current = window.VANTA.NET({
            el: vantaRef.current,
            mouseControls: true,
            touchControls: true,
            gyroControls: false,
            minHeight: 200.0,
            minWidth: 200.0,
            scale: 1.0,
            scaleMobile: 1.0,
            color: 0x3b82f6,
            backgroundColor: 0x0a0a0f,
            points: 10.0,
            maxDistance: 20.0,
            spacing: 15.0,
          })
        }
      }
      document.head.appendChild(vantaScript)
    }

    document.head.appendChild(threeScript)

    return () => {
      if (vantaEffect.current) {
        vantaEffect.current.destroy()
      }
    }
  }, [])

  return <div ref={vantaRef} className="fixed inset-0 z-0" />
}
