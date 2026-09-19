"use client"

import { useMemo } from "react"

type Token = { text: string; className?: string }

function tokenize(code: string, language: string): Token[] {
  const pattern = language === "json"
    ? /("(?:\\.|[^"\\])*"\s*:)|("(?:\\.|[^"\\])*")|(\b(?:true|false|null)\b)|(-?\b\d+(?:\.\d+)?\b)|(\/\/.*|#.*)/g
    : /(\/\/.*|#.*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\b(?:const|let|var|async|await|fetch|from|import|return|def|in|print|try|except|GET|POST)\b)|(\b\d+(?:\.\d+)?\b)/g

  const tokens: Token[] = []
  let cursor = 0
  for (const match of code.matchAll(pattern)) {
    const index = match.index ?? 0
    if (index > cursor) tokens.push({ text: code.slice(cursor, index) })
    const value = match[0]
    const className = language === "json"
      ? match[1] ? "token-key" : match[2] ? "token-string" : match[3] ? "token-boolean" : match[4] ? "token-number" : "token-comment"
      : match[1] ? "token-comment" : match[2] ? "token-string" : match[3] ? "token-keyword" : "token-number"
    tokens.push({ text: value, className })
    cursor = index + value.length
  }
  if (cursor < code.length) tokens.push({ text: code.slice(cursor) })
  return tokens
}

export function CopyCode({ code, language = "text" }: { code: string; language?: string }) {
  const tokens = useMemo(() => tokenize(code, language), [code, language])
  return <div className="code-card"><div className="code-card-bar"><span>{language}</span><span className="code-card-label">syntax highlighted</span></div><pre className="prism-code" tabIndex={0}><code>{tokens.map((token, index) => <span className={token.className} key={`${index}-${token.text.slice(0, 8)}`}>{token.text}</span>)}</code></pre></div>
}
