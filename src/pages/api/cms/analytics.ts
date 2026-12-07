import type { APIRoute } from "astro";

type Metric = { x: string; y: number };
type EventPoint = Metric & { t: string };
type VisitorSession = { id: string; visits: number };
type SessionsPage = { data: VisitorSession[]; count: number };
type PropertyValue = { value: string; total: number };
type Stats = { visitors: number; visits: number; pageviews: number };

const timeZone = "America/Sao_Paulo";
const dayLength = 24 * 60 * 60 * 1000;
const thirtyDays = 30 * dayLength;
const localDate = new Intl.DateTimeFormat("en-CA", { timeZone, dateStyle: "short" });
const localOffset = new Intl.DateTimeFormat("en", { timeZone, timeZoneName: "longOffset" });

function midnight(now: Date) {
  const day = localDate.format(now);
  const offset = localOffset.formatToParts(new Date(`${day}T12:00:00Z`))
    .find(part => part.type === "timeZoneName")?.value.slice(3) || "+00:00";
  return Date.parse(`${day}T00:00:00${offset}`);
}

const range = (startAt: number, endAt: number) => ({ startAt, endAt });
const response = (data: object, status = 200) => Response.json(data, {
  status,
  headers: { "Cache-Control": "private, no-store", "Vary": "Authorization" },
});

function dailySeries(current: Metric[], previous: Metric[], start: number) {
  const byDay = (rows: Metric[]) => new Map(rows.map(({ x, y }) => [x.slice(0, 10), Number(y)]));
  const now = byDay(current);
  const before = byDay(previous);
  const points = Array.from({ length: 30 }, (_, index) => {
    const date = localDate.format(new Date(start + index * dayLength + dayLength / 2));
    const comparisonDate = localDate.format(new Date(start + index * dayLength + dayLength / 2 - thirtyDays));
    return { date, current: now.get(date) ?? 0, previous: before.get(comparisonDate) ?? 0 };
  });
  return { points, total: points.reduce((sum, point) => sum + point.current, 0) };
}

const channels: Record<string, string> = {
  direct: "Direto ou sem origem", organicsearch: "Busca orgânica",
  organicsocial: "Redes sociais", referral: "Links de outros sites",
  paidsearch: "Busca paga", paidsocial: "Redes sociais pagas", email: "E-mail",
};
const deviceTypes: Record<string, string> = {
  desktop: "Computador", laptop: "Computador", mobile: "Celular", tablet: "Tablet",
};
const operatingSystemNames: Record<string, string> = {
  macos: "macOS", macosx: "macOS", ios: "iOS", ipados: "iPadOS",
  android: "Android", windows: "Windows", linux: "Linux", chromeos: "ChromeOS",
  unknown: "Não identificado",
};
const contacts: Record<string, string> = {
  whatsapp: "WhatsApp", email: "E-mail", linkedin: "LinkedIn", behance: "Behance",
};

function groupMetrics(rows: Metric[], labels: Record<string, string>, emptyLabel = "Direto ou sem origem") {
  const totals = new Map<string, number>();
  for (const { x, y } of rows) {
    const key = x?.toLowerCase().replace(/[_\s-]/g, "");
    const name = (key && Object.hasOwn(labels, key) ? labels[key] : x) || emptyLabel;
    totals.set(name, (totals.get(name) ?? 0) + Number(y));
  }
  return Array.from(totals, ([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

export const GET: APIRoute = async ({ request }) => {
  const token = request.headers.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return response({ error: "Entre no CMS para acessar os relatórios." }, 401);
  const { supabase } = await import("@lib/supabase");
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) return response({ error: "Entre no CMS para acessar os relatórios." }, 401);

  const { UMAMI_ORIGIN, UMAMI_WEBSITE_ID, UMAMI_API_KEY, UMAMI_CMS_USER_ID } = process.env;
  if (!UMAMI_ORIGIN || !UMAMI_WEBSITE_ID || !UMAMI_API_KEY || !UMAMI_CMS_USER_ID) {
    return response({ configured: false });
  }
  if (user.id !== UMAMI_CMS_USER_ID) {
    return response({ error: "Esta conta não tem acesso aos relatórios." }, 403);
  }

  const base = new URL(`/api/websites/${encodeURIComponent(UMAMI_WEBSITE_ID)}/`, UMAMI_ORIGIN);
  async function get<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
    const url = new URL(path, base);
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));
    const result = await fetch(url, {
      headers: { Authorization: `Bearer ${UMAMI_API_KEY}` },
      signal: AbortSignal.timeout(10_000),
      redirect: "error",
    });
    if (!result.ok) throw new Error(`Umami ${path}: ${result.status}`);
    return result.json() as Promise<T>;
  }

  async function sessions(period: ReturnType<typeof range>) {
    const pageSize = 1000;
    const data: VisitorSession[] = [];
    for (let page = 1; ; page += 1) {
      const result = await get<SessionsPage>("sessions", { ...period, page, pageSize });
      data.push(...result.data);
      if (!result.data.length || data.length >= result.count) return data;
    }
  }

  const now = new Date();
  const today = midnight(now);
  const start = today - 29 * dayLength;
  const current = range(start, now.getTime());
  const previous = range(start - thirtyDays, start - 1);
  const daily = { unit: "day", timezone: timeZone };
  const breakdown = (type: string) => get<Metric[]>("metrics", { ...current, type, limit: 30 });
  const properties = (eventName: string, propertyName: string) =>
    get<PropertyValue[]>("event-data/values", { ...current, eventName, propertyName });
  const named = (rows: Metric[], labels: Record<string, string> = {}) =>
    rows.map(({ x, y }) => ({
      name: Object.hasOwn(labels, x) ? labels[x] : x || "Direto ou sem origem",
      value: Number(y),
    }));
  const sum = (events: EventPoint[], name: string) =>
    events.reduce((total, row) => total + (row.x === name ? Number(row.y) : 0), 0);
  const points = (events: EventPoint[], name: string) =>
    events.filter(row => row.x === name).map(({ t, y }) => ({ x: t, y }));

  try {
    const [active, todayStats, stats, currentViews, previousViews, currentEvents, previousEvents,
      currentSessions, previousSessions, channelStats, referrers, utmSources, projects, contactStats, pages, devices,
      operatingSystems, projectCatalog] = await Promise.all([
      get<{ visitors: number }>("active"),
      get<Stats>("stats", range(today, now.getTime())),
      get<Stats>("stats", current),
      get<{ sessions: Metric[] }>("pageviews", { ...current, ...daily }),
      get<{ sessions: Metric[] }>("pageviews", { ...previous, ...daily }),
      get<EventPoint[]>("events/series", { ...current, ...daily }),
      get<EventPoint[]>("events/series", { ...previous, ...daily, event: "eq.project_open" }),
      sessions(current), sessions(previous),
      breakdown("channel"), breakdown("referrer"), breakdown("utmSource"),
      properties("project_open", "project"), properties("contact_click", "channel"),
      breakdown("path"), breakdown("device"), breakdown("os"),
      supabase.from("projects").select("id, slug, title"),
    ]);
    const priorIds = new Set(previousSessions.map(session => session.id));
    const catalog = new Map<string, { key: string; title: string }>();
    for (const { id, slug, title } of projectCatalog.data ?? []) {
      const project = { key: slug || id, title };
      catalog.set(id, project);
      if (slug) catalog.set(slug, project);
    }
    const projectTotals = new Map<string, { name: string; value: number }>();
    for (const { value, total } of projects) {
      const project = catalog.get(value);
      const key = project?.key ?? value;
      const count = projectTotals.get(key) ?? { name: project?.title ?? value, value: 0 };
      count.value += Number(total);
      projectTotals.set(key, count);
    }
    return response({
      configured: true,
      updatedAt: now.toISOString(),
      activeNow: Number(active?.visitors ?? 0),
      visitorsToday: Number(todayStats.visitors),
      visitors30Days: Number(stats.visitors),
      pageViews: Number(stats.pageviews),
      sessions: Number(stats.visits),
      newUsers: currentSessions.filter(session => !priorIds.has(session.id)).length,
      returningUsers: currentSessions.filter(session => priorIds.has(session.id) || Number(session.visits) > 1).length,
      clickEvents: sum(currentEvents, "contact_click"),
      scrollEvents: sum(currentEvents, "scroll_90"),
      visitsDaily: dailySeries(currentViews.sessions, previousViews.sessions, start),
      projectViewsDaily: dailySeries(points(currentEvents, "project_open"), points(previousEvents, "project_open"), start),
      channels: groupMetrics(channelStats, channels),
      sources: named(referrers),
      campaigns: named(utmSources, { email: "E-mail", instagram: "Instagram", behance: "Behance", linkedin: "LinkedIn" }),
      projects: Array.from(projectTotals.values()).sort((a, b) => b.value - a.value).slice(0, 15),
      contacts: contactStats.map(({ value, total }) => ({ name: contacts[value] ?? value, value: Number(total) })),
      pages: named(pages),
      devices: groupMetrics(devices, deviceTypes),
      operatingSystems: groupMetrics(operatingSystems, operatingSystemNames, "Não identificado"),
    });
  } catch (err) {
    console.error("CMS analytics:", err instanceof Error ? err.message : "falha de comunicação");
    return response({ error: "Não foi possível consultar o Umami agora." }, 502);
  }
};
