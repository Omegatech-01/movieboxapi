-- Create api_stats table for tracking API requests
CREATE TABLE IF NOT EXISTS api_stats (
    endpoint TEXT PRIMARY KEY,
    total_requests INTEGER DEFAULT 0,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Initialize global counter
INSERT INTO api_stats (endpoint, total_requests, last_updated)
VALUES ('global', 0, CURRENT_TIMESTAMP)
ON CONFLICT (endpoint) DO NOTHING;
