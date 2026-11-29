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

interface CommunityEntry {
  title: string;
  publishedAt: number;
  body: string;
  sourceUrl: string;
}

function decodeEntities(value: string): string {
  return value
    .replace(/&#(x[\da-f]+|\d+);/gi, (_match, code: string) =>
      String.fromCodePoint(code.toLowerCase().startsWith("x")
        ? Number.parseInt(code.slice(1), 16)
        : Number.parseInt(code, 10)))
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&amp;/gi, "&");
}

function textFromContents(contents: string): string {
  return decodeEntities(contents)
    .replace(/<br\s*\/?\s*>/gi, "\n")
    .replace(/<\/(?:p|div|li|h[1-6])\s*>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/[\t ]+\n/g, "\n")
    .trim();
}

function entryKey(title: string, timestamp: number): string {
  const day = new Date(timestamp * 1000).toISOString().slice(0, 10);
  const normalizedTitle = title.replace(/\s+/g, " ").trim().toLocaleLowerCase("en");
  return `${normalizedTitle}|${day}`;
}

function readXmlTag(xml: string, tag: string): string {
  const match = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i"));
  if (!match) return "";
  return decodeEntities(match[1].trim().replace(/^<!\[CDATA\[/, "").replace(/\]\]>$/, ""));
}

async function fetchWinterRss(appId: number): Promise<Map<string, CommunityEntry>> {
  const response = await fetch(`https://steamcommunity.com/games/${appId}/rss/`, {
    headers: { "User-Agent": "AmistechLog/0.1" },
  });
  if (!response.ok || !response.headers.get("content-type")?.includes("xml")) return new Map();

  const xml = await response.text();
  const entries = new Map<string, CommunityEntry>();
  for (const match of xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)) {
    const item = match[1];
    const title = readXmlTag(item, "title");
    const publishedAt = Math.floor(Date.parse(readXmlTag(item, "pubDate")) / 1000);
    const sourceUrl = readXmlTag(item, "link") || readXmlTag(item, "guid");
    if (!title || !Number.isFinite(publishedAt)) continue;
    entries.set(entryKey(title, publishedAt), {
      title,
      publishedAt,
      body: textFromContents(readXmlTag(item, "description")),
      sourceUrl,
    });
  }
  return entries;
}

async function fetchSummerAnnouncements(appId: number): Promise<Map<string, CommunityEntry>> {
  const response = await fetch(`https://steamcommunity.com/app/${appId}/announcements/`, {
    headers: { "User-Agent": "AmistechLog/0.1" },
  });
  if (!response.ok) return new Map();

  const html = await response.text();
  const cards = /data-modal-content-url="([^"]+)"[\s\S]*?class="apphub_CardContentNewsTitle">([\s\S]*?)<\/div>[\s\S]*?class="apphub_CardContentNewsDate">([\s\S]*?)<\/div>[\s\S]*?class="apphub_CardTextContent">([\s\S]*?)<\/div>/gi;
  const entries = new Map<string, CommunityEntry>();

  for (const match of html.matchAll(cards)) {
    const sourceUrl = decodeEntities(match[1]);
    const title = textFromContents(match[2]);
    const publishedAt = Math.floor(Date.parse(textFromContents(match[3])) / 1000);
    if (!title || !Number.isFinite(publishedAt)) continue;
    entries.set(entryKey(title, publishedAt), {
      title,
      publishedAt,
      body: textFromContents(match[4]),
      sourceUrl,
    });
  }
  return entries;
}

async function fetchCommunityEntries(game: GameKey): Promise<Map<string, CommunityEntry>> {
  const { appId } = GAMES[game];
  try {
    return game === "mwc"
      ? await fetchWinterRss(appId)
      : await fetchSummerAnnouncements(appId);
  } catch (error) {
    console.error(JSON.stringify({ event: "community_source_unavailable", game, error: String(error) }));
    return new Map();
  }
}

async function syncGame(env: Env, game: GameKey): Promise<void> {
  const { appId } = GAMES[game];
  const endpoint = new URL("https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/");
  endpoint.searchParams.set("appid", String(appId));
  endpoint.searchParams.set("count", "100");
  endpoint.searchParams.set("maxlength", "0");

  const response = await fetch(endpoint, {
    headers: { "User-Agent": "AmistechLog/0.1 (+https://github.com/Spagy69/AmistechLog)" },
  });
  if (!response.ok) throw new Error(`Steam API returned ${response.status} for ${game}`);

  const data = (await response.json()) as SteamNewsResponse;
  const items = (data.appnews?.newsitems ?? []).filter((item) => item.tags?.includes("patchnotes"));
  const communityEntries = await fetchCommunityEntries(game);
  const syncedAt = Math.floor(Date.now() / 1000);
  const statements = items.map((item) => {
    const fullEntry = communityEntries.get(entryKey(item.title, item.date));
    const body = fullEntry?.body || textFromContents(item.contents ?? "");
    const sourceUrl = fullEntry?.sourceUrl || item.url;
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
    ).bind(item.gid, game, item.title, body, Number(Boolean(fullEntry?.body)), item.date, sourceUrl, syncedAt);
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
    `SELECT gid, game, title, body, body_is_full AS bodyIsFull,
            published_at AS publishedAt, source_url AS sourceUrl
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
