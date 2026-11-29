const GAMES = {
  msc: { appId: 516750, name: "My Summer Car" },
  mwc: { appId: 4164420, name: "My Winter Car" },
} as const;

type GameKey = keyof typeof GAMES;

interface SteamNewsItem {
  gid: string;
  title: string;
  url: string;
  date: number;
  contents: string;
  tags?: string[];
}

interface SteamNewsResponse {
  appnews?: { newsitems?: SteamNewsItem[] };
}

function isGameKey(value: string | null): value is GameKey {
  return value === "msc" || value === "mwc";
}

function textFromContents(contents: string): string {
  return contents
    .replace(/<br\s*\/?\s*>/gi, "\n")
    .replace(/<\/(?:p|div|li|h[1-6])\s*>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/[\t ]+\n/g, "\n")
    .trim();
}

async function fetchFullAnnouncement(appId: number, gid: string): Promise<string | null> {
  const url = `https://steamcommunity.com/games/${appId}/announcements/detail/${encodeURIComponent(gid)}`;
  const response = await fetch(url, { headers: { "User-Agent": "AmistechLog/0.1" } });
  if (!response.ok) return null;

  const html = await response.text();
  const marker = "&quot;announcement_body&quot;:{";
  const start = html.indexOf(marker);
  if (start < 0) return null;
  const bodyStart = start + marker.length;
  const remainder = html.slice(bodyStart);
  const bodyEnd = remainder.indexOf("&quot;,&quot;commentcount&quot;");
  if (bodyEnd < 0) return null;
  const bodyMatch = remainder.slice(0, bodyEnd).match(/&quot;body&quot;:&quot;([\s\S]*)$/);
  if (!bodyMatch) return null;

  try {
    const encodedBody = JSON.parse(`"${bodyMatch[1]}"`) as string;
    return textFromContents(encodedBody.replace(/&quot;/g, '"'));
  } catch {
    return null;
  }
}

async function syncGame(env: Env, game: GameKey): Promise<void> {
  const { appId } = GAMES[game];
  const endpoint = new URL("https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/");
  endpoint.searchParams.set("appid", String(appId));
  endpoint.searchParams.set("count", "100");
  endpoint.searchParams.set("maxlength", "1000");

  const response = await fetch(endpoint, {
    headers: { "User-Agent": "AmistechLog/0.1 (+https://github.com/Spagy69/AmistechLog)" },
  });
  if (!response.ok) throw new Error(`Steam API returned ${response.status} for ${game}`);

  const data = (await response.json()) as SteamNewsResponse;
  const items = (data.appnews?.newsitems ?? []).filter((item) => item.tags?.includes("patchnotes"));
  const syncedAt = Math.floor(Date.now() / 1000);
  const { results: existingRows } = await env.DB.prepare(
    "SELECT gid, body FROM updates WHERE game = ? AND body_is_full = 1",
  ).bind(game).all<{ gid: string; body: string }>();
  const fullBodies = new Map(existingRows.map((row) => [row.gid, row.body]));
  const preparedItems: Array<{ item: SteamNewsItem; body: string; full: boolean }> = [];

  for (let start = 0; start < items.length; start += 10) {
    const batch = items.slice(start, start + 10);
    const resolved = await Promise.all(batch.map(async (item) => {
      const existingBody = fullBodies.get(item.gid);
      if (existingBody) return { item, body: existingBody, full: true };
      const fullBody = await fetchFullAnnouncement(appId, item.gid).catch(() => null);
      return { item, body: fullBody || textFromContents(item.contents ?? ""), full: Boolean(fullBody) };
    }));
    preparedItems.push(...resolved);
  }

  const statements = preparedItems.map(({ item, body, full }) => {
    const sourceUrl = `https://steamcommunity.com/games/${appId}/announcements/detail/${encodeURIComponent(item.gid)}`;
    return env.DB.prepare(
      `INSERT INTO updates (gid, game, title, body, body_is_full, published_at, source_url, synced_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(gid) DO UPDATE SET
         title = excluded.title,
         body = excluded.body,
         body_is_full = excluded.body_is_full,
         published_at = excluded.published_at,
         source_url = excluded.source_url,
         synced_at = excluded.synced_at`,
    ).bind(item.gid, game, item.title, body, Number(full), item.date, sourceUrl, syncedAt);
  });

  for (let start = 0; start < statements.length; start += 50) {
    await env.DB.batch(statements.slice(start, start + 50));
  }
}

async function handleApi(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const game = url.pathname === "/api/msc" ? "msc" : url.pathname === "/api/mwc" ? "mwc" : null;
  if (!game) return Response.json({ error: "Not found" }, { status: 404 });

  const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 100, 1), 200);
  const { results } = await env.DB.prepare(
    `SELECT gid, game, title, body, published_at AS publishedAt, source_url AS sourceUrl
     FROM updates WHERE game = ? ORDER BY published_at DESC LIMIT ?`,
  ).bind(game, limit).all();

  return Response.json({ game, updates: results }, {
    headers: { "Cache-Control": "public, max-age=300, s-maxage=300" },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) return handleApi(request, env);
    return env.ASSETS.fetch(request);
  },

  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(Promise.all((Object.keys(GAMES) as GameKey[]).map((game) => syncGame(env, game))));
  },
};
