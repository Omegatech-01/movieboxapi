async function fetchWithTimeout(url: string, options: RequestInit = {}, timeout = 30000) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeout)
  try {
    const response = await fetch(url, { ...options, signal: controller.signal })
    clearTimeout(timeoutId)
    return response
  } catch (error) {
    clearTimeout(timeoutId)
    throw error
  }
}

export async function tryPollinationsAI(
  message: string,
  model: string = "openai",
): Promise<{ response: string; model: string; source: string } | null> {
  try {
    const encoded = encodeURIComponent(message)
    const url = `https://text.pollinations.ai/${encoded}?model=openai&seed=${Math.floor(Math.random() * 9999)}`
    const response = await fetchWithTimeout(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Accept: "text/plain, */*",
      },
    }, 25000)
    if (response.ok) {
      const text = await response.text()
      if (text && text.length > 0 && !text.includes('"error"') && !text.includes("deprecated")) {
        return { response: text.trim(), model: model, source: "pollinations" }
      }
    }
  } catch {}
  return null
}

export async function trySciraAI(
  message: string,
  modelLabel: string = "gpt-4o-mini",
): Promise<{ response: string; model: string; source: string } | null> {
  try {
    const response = await fetchWithTimeout("https://scira.app/api/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Origin: "https://scira.app",
        Referer: "https://scira.app/",
      },
      body: JSON.stringify({
        query: message,
        model: "gpt-4o-mini",
        mode: "chat",
      }),
    }, 25000)
    if (response.ok) {
      const text = await response.text()
      if (text && text.length > 2) {
        const lines = text.split("\n").filter((l) => l.startsWith("0:"))
        if (lines.length > 0) {
          const parts = lines.map((l) => {
            try { return JSON.parse(l.slice(2)) } catch { return "" }
          }).join("")
          if (parts.length > 0) {
            return { response: parts.trim(), model: modelLabel, source: "scira" }
          }
        }
        if (text.length > 10 && !text.includes("<!DOCTYPE")) {
          return { response: text.trim(), model: modelLabel, source: "scira" }
        }
      }
    }
  } catch {}
  return null
}

export async function tryFreeAIHub(
  message: string,
  model: string = "gpt-4o-mini",
): Promise<{ response: string; model: string; source: string } | null> {
  const providers = [
    "https://api.freegpt4.ddns.net",
    "https://api.binjie.fun",
  ]
  for (const base of providers) {
    try {
      const response = await fetchWithTimeout(`${base}/v1/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "gpt-3.5-turbo",
          messages: [{ role: "user", content: message }],
        }),
      }, 12000)
      if (response.ok) {
        const data = await response.json()
        if (data?.choices?.[0]?.message?.content) {
          return {
            response: data.choices[0].message.content,
            model,
            source: "freehub",
          }
        }
      }
    } catch {}
  }
  return null
}

export async function tryTypegptAI(
  message: string,
  model: string = "gpt-4o-mini",
): Promise<{ response: string; model: string; source: string } | null> {
  try {
    const response = await fetchWithTimeout("https://api.typegpt.net/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer sk-typegpt",
        "User-Agent": "Mozilla/5.0",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: message }],
        max_tokens: 2000,
        temperature: 0.7,
      }),
    }, 20000)
    if (response.ok) {
      const data = await response.json()
      if (data?.choices?.[0]?.message?.content) {
        return { response: data.choices[0].message.content, model, source: "typegpt" }
      }
    }
  } catch {}
  return null
}

export async function tryElectronHubAI(
  message: string,
  model: string,
): Promise<{ response: string; model: string; source: string } | null> {
  const endpoints = [
    "https://api.electronhub.top/v1/chat/completions",
    "https://api.naga.ac/v1/chat/completions",
  ]
  for (const endpoint of endpoints) {
    try {
      const response = await fetchWithTimeout(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "Mozilla/5.0",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [{ role: "user", content: message }],
          max_tokens: 2000,
        }),
      }, 15000)
      if (response.ok) {
        const data = await response.json()
        if (data?.choices?.[0]?.message?.content) {
          return { response: data.choices[0].message.content, model, source: "electronhub" }
        }
      }
    } catch {}
  }
  return null
}

export async function getAIResponse(
  message: string,
  modelLabel: string,
): Promise<{ response: string; model: string; source: string } | null> {
  const results = await Promise.allSettled([
    tryPollinationsAI(message, modelLabel),
    tryTypegptAI(message, modelLabel),
    tryElectronHubAI(message, modelLabel),
  ])

  for (const result of results) {
    if (result.status === "fulfilled" && result.value) {
      return result.value
    }
  }

  const fallback = await tryFreeAIHub(message, modelLabel)
  return fallback
}
