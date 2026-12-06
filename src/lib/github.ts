export interface ContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface GithubContributionSummary {
  username: string;
  total: number;
  source: "live" | "fallback";
  days: ContributionDay[];
}

const cache = new Map<string, { data: GithubContributionSummary; expiresAt: number }>();

function buildFallback(username: string): GithubContributionSummary {
  const days: ContributionDay[] = [];
  const today = new Date();
  const totalDays = 210; // 30 weeks compact view
  let total = 0;

  for (let i = totalDays - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const seed = (i * 19 + d.getDay() * 31 + username.length * 7) % 23;
    const level = (seed < 7 ? 0 : seed < 13 ? 1 : seed < 17 ? 2 : seed < 21 ? 3 : 4) as
      | 0
      | 1
      | 2
      | 3
      | 4;
    const count = level === 0 ? 0 : level * 2 + (seed % 3);
    total += count;
    days.push({
      date: d.toISOString().slice(0, 10),
      count,
      level,
    });
  }

  return { username, total, source: "fallback", days };
}

export async function getGithubContributions(
  username: string
): Promise<GithubContributionSummary> {
  const cleanUser = (username || "AiT0T").replace(/[^a-zA-Z0-9-]/g, "");
  const cached = cache.get(cleanUser);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  try {
    const res = await fetch(
      `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(cleanUser)}?y=last`,
      {
        signal: AbortSignal.timeout(3500),
        headers: { Accept: "application/json" },
        next: { revalidate: 3600 },
      }
    );

    if (res.ok) {
      const json = (await res.json()) as {
        total?: Record<string, number>;
        contributions?: ContributionDay[];
      };
      if (Array.isArray(json.contributions) && json.contributions.length > 0) {
        const recent = json.contributions.slice(-210);
        const total = recent.reduce((acc, d) => acc + (d.count || 0), 0);
        const summary: GithubContributionSummary = {
          username: cleanUser,
          total,
          source: "live",
          days: recent,
        };
        cache.set(cleanUser, { data: summary, expiresAt: Date.now() + 60 * 60 * 1000 });
        return summary;
      }
    }
  } catch {
    // Graceful fallback when network or GitHub API is unreachable on CN VPS
  }

  const fallback = buildFallback(cleanUser);
  cache.set(cleanUser, { data: fallback, expiresAt: Date.now() + 10 * 60 * 1000 });
  return fallback;
}
