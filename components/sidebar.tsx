"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { ThemeToggle } from "@/components/theme-toggle"
import { Badge } from "@/components/ui/badge"
import {
  Film,
  Download,
  LayoutDashboard,
  FileText,
  Menu,
  X,
  UserSearch,
  Sparkles,
  Wand2,
  Search,
  Wrench,
  Mail,
  Link2,
  CheckCircle,
  ImageIcon,
  Dice3,
  Camera,
  BookOpen,
  Zap,
  Home,
  ExternalLink,
  TrendingUp,
} from "lucide-react"

const menuGroups = [
  {
    title: "Overview",
    items: [
      { title: "Home", icon: Home, href: "/" },
      { title: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
      { title: "Documentation", icon: BookOpen, href: "/docs" },
    ],
  },
  {
    title: "API Categories",
    items: [
      { title: "Movie APIs", icon: Film, href: "/api-explorer", badge: "8" },
      { title: "Movies+ (fz, livescore)", icon: TrendingUp, href: "/movies-extra-apis", badge: "12" },
      { title: "Download APIs", icon: Download, href: "/download-apis", badge: "23" },
      { title: "AI APIs", icon: Wand2, href: "/ai-apis", badge: "15" },
      { title: "Search APIs", icon: Search, href: "/search-apis", badge: "12" },
      { title: "Ephoto360", icon: ImageIcon, href: "/ephoto-apis", badge: "18" },
      { title: "PhotoFunia", icon: Camera, href: "/photofunia-apis", badge: "10" },
      { title: "Tools APIs", icon: Wrench, href: "/tools-apis", badge: "20" },
    ],
  },
  {
    title: "More APIs",
    items: [
      { title: "Stalker APIs", icon: UserSearch, href: "/stalker-apis" },
      { title: "Fun APIs", icon: Sparkles, href: "/fun-apis" },
      { title: "Random APIs", icon: Dice3, href: "/random-apis" },
      { title: "TempMail", icon: Mail, href: "/tempmail-apis" },
      { title: "URL Shortener", icon: Link2, href: "/url-shortener-apis" },
      { title: "Checker APIs", icon: CheckCircle, href: "/checker-apis" },
    ],
  },
  {
    title: "Updates",
    items: [{ title: "Changelog", icon: FileText, href: "/changelog" }],
  },
]

export default function Sidebar() {
  const [isOpen, setIsOpen] = useState(false)
  const [totalRequests, setTotalRequests] = useState(0)
  const pathname = usePathname()

  useEffect(() => {
    fetch("/api/stats")
      .then((res) => res.json())
      .then((data) => setTotalRequests(data.totalRequests || 0))
      .catch(() => setTotalRequests(0))
  }, [])

  const SidebarContent = () => (
    <>
      {/* Logo */}
      <div className="p-5 border-b border-sidebar-border">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent group-hover:scale-105 transition-transform">
            <Zap className="h-5 w-5 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">GZMovie API</h2>
            <p className="text-xs text-muted-foreground">by Godszeal</p>
          </div>
        </Link>
      </div>

      {/* Stats Mini Card */}
      <div className="px-4 py-3 border-b border-sidebar-border">
        <div className="flex items-center justify-between p-3 rounded-lg bg-primary/10">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            <span className="text-xs font-medium">Total Requests</span>
          </div>
          <span className="text-sm font-bold text-primary">{totalRequests.toLocaleString()}</span>
        </div>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 px-3 py-4">
        <nav className="space-y-6">
          {menuGroups.map((group) => (
            <div key={group.title}>
              <p className="px-3 mb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {group.title}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon
                  const isActive = pathname === item.href

                  return (
                    <Link key={item.href} href={item.href}>
                      <Button
                        variant="ghost"
                        size="sm"
                        className={`w-full justify-start gap-3 h-10 transition-all ${
                          isActive
                            ? "bg-primary/10 text-primary font-medium border-l-2 border-primary rounded-l-none"
                            : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                        }`}
                        onClick={() => setIsOpen(false)}
                      >
                        <Icon className={`h-4 w-4 ${isActive ? "text-primary" : ""}`} />
                        <span className="flex-1 text-left">{item.title}</span>
                        {item.badge && (
                          <Badge variant="secondary" className="h-5 px-1.5 text-[10px] font-medium">
                            {item.badge}
                          </Badge>
                        )}
                      </Button>
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>
      </ScrollArea>

      {/* Footer */}
      <div className="p-4 border-t border-sidebar-border space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Theme</span>
          <ThemeToggle />
        </div>

        <div className="p-3 rounded-lg bg-secondary/50 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">API Key</span>
            <code className="text-xs font-mono text-primary font-semibold">Godszeal</code>
          </div>
          <a
            href="https://t.me/aitoolshub01"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-xs text-muted-foreground hover:text-primary transition-colors"
          >
            <ExternalLink className="h-3 w-3" />
            t.me/aitoolshub01
          </a>
        </div>
      </div>
    </>
  )

  return (
    <>
      {/* Mobile Menu Button */}
      <Button
        variant="ghost"
        size="icon"
        className="fixed top-4 left-4 z-50 lg:hidden bg-background/80 backdrop-blur-sm border border-border shadow-lg"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-40 h-screen w-72 bg-sidebar border-r border-sidebar-border transform transition-transform duration-300 ease-out lg:hidden ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full">
          <SidebarContent />
        </div>
      </aside>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex fixed top-0 left-0 z-30 h-screen w-72 flex-col bg-sidebar border-r border-sidebar-border">
        <SidebarContent />
      </aside>
    </>
  )
}
