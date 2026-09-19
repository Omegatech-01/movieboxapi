import { neon } from "@neondatabase/serverless"

export async function trackApiRequest() {
  try {
    if (process.env.DATABASE_URL) {
      const sql = neon(process.env.DATABASE_URL)
      await sql`
        INSERT INTO api_stats (endpoint, total_requests, last_updated)
        VALUES ('global', 1, CURRENT_TIMESTAMP)
        ON CONFLICT (endpoint)
        DO UPDATE SET
          total_requests = api_stats.total_requests + 1,
          last_updated = CURRENT_TIMESTAMP
      `
    }
  } catch (error) {
    // Silently fail - don't break API functionality for stats
    console.error("[v0] Stats tracking error:", error)
  }
}
