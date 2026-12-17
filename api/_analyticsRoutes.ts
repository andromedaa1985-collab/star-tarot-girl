import type express from "express";
import crypto from "crypto";
import { readStoreJson, updateStoreJson } from "./_jsonStore.js";
import { consumeRequestLimit, isLocalRequestHost, requestNetworkKey } from "./_requestLimits.js";

const ANALYTICS_STORE_NAME = "astro-analytics";
const LOCAL_ANALYTICS_DIR = ".data/analytics";
const MAX_EVENTS_PER_DAY = 2000;
const MAX_TRACKED_DAYS = 30;
const MAX_SUMMARY_EVENTS = 5000;
const ANALYTICS_TTL_SECONDS = 45 * 24 * 60 * 60;

const shanghaiDayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const ALLOWED_EVENTS = new Set([
  "session_start",
  "tarot_draw",
  "daily_fortune_draw",
  "daily_deep_impression",
  "daily_deep_paywall_open",
  "daily_deep_plan_click",
  "daily_deep_generate",
  "daily_check_in",
  "daily_reward",
  "return_reward",
  "trial_start",
  "upgrade_prompt",
  "diary_save",
  "diary_review",
  "guardian_letter",
  "guardian_chat",
  "simulation_run",
]);

type AnalyticsEvent = {
  id: string;
  event: string;
  timestamp: number;
  day: string;
  clientHash: string;
  meta?: Record<string, string | number | boolean | null>;
};

type AnalyticsDaysIndex = {
  days: string[];
};

function safeEqualStrings(actual: string, expected: string) {
  const a = Buffer.from(actual, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function extractAdminToken(req: express.Request) {
  const headerToken = req.get("x-analytics-token")?.trim();
  if (headerToken) return headerToken;
  const auth = req.get("authorization") || "";
  if (auth.startsWith("Bearer ")) return auth.slice("Bearer ".length).trim();
  return typeof req.query.token === "string" ? req.query.token.trim() : "";
}

export function registerAnalyticsRoutes(app: express.Express) {
  app.post("/api/analytics/event", async (req, res) => {
    try {
      const event = sanitizeAnalyticsEvent(req.body);
      if (!event) {
        return res.status(400).json({ error: { message: "无效的统计事件。" } });
      }
      try {
        await consumeRequestLimit(`analytics:${requestNetworkKey(req)}`, 120, 60_000);
      } catch (limitError: any) {
        if (limitError?.status === 429) {
          return res.status(429).json({ error: { message: limitError.message, code: limitError.code } });
        }
        // If no persistent store is configured in this runtime, fall through so
        // analytics write reports persisted: false cleanly without breaking UI.
      }
      const persisted = await writeAnalyticsEvent(event);
      res.setHeader("Cache-Control", "no-store");
      res.json({ ok: true, persisted });
    } catch (error: any) {
      res.status(500).json({ error: { message: error.message || "统计事件写入失败" } });
    }
  });

  app.get("/api/analytics/summary", async (req, res) => {
    try {
      const token = process.env.ANALYTICS_ADMIN_TOKEN?.trim();
      const providedToken = extractAdminToken(req);
      const isLocal = isLocalRequestHost(req.get("host"));
      if (token && !safeEqualStrings(providedToken, token)) {
        return res.status(401).json({ error: { message: "统计后台 token 不正确。" } });
      }
      if (!token && !isLocal) {
        return res.status(403).json({ error: { message: "请先配置 ANALYTICS_ADMIN_TOKEN 后再查看线上统计。" } });
      }

      const events = await readAnalyticsEvents();
      res.setHeader("Cache-Control", "no-store");
      res.json(buildAnalyticsSummary(events));
    } catch (error: any) {
      res.status(500).json({ error: { message: error.message || "统计汇总读取失败" } });
    }
  });
}

function sanitizeAnalyticsEvent(input: any): AnalyticsEvent | null {
  const event = typeof input?.event === "string" ? input.event : "";
  if (!ALLOWED_EVENTS.has(event)) return null;

  const rawTimestamp = Number(input?.timestamp);
  const now = Date.now();
  // Reject wildly out-of-range client clocks while keeping valid recent events.
  const timestamp = Number.isFinite(rawTimestamp) && Math.abs(now - rawTimestamp) < 365 * 86_400_000
    ? rawTimestamp
    : now;
  const rawId = typeof input?.id === "string" && input.id ? input.id : `${event}-${timestamp}`;
  const id = rawId.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 120) || `${event}-${timestamp}`;
  const clientId = typeof input?.clientId === "string" && input.clientId ? input.clientId.slice(0, 160) : "anonymous";
  const day = shanghaiDayFormatter.format(new Date(timestamp));
  const meta = sanitizeMeta(input?.meta);

  return {
    id,
    event,
    timestamp,
    day,
    clientHash: hashClientId(clientId),
    meta,
  };
}

function sanitizeMeta(input: any): AnalyticsEvent["meta"] {
  if (!input || typeof input !== "object") return {};
  const result: AnalyticsEvent["meta"] = {};
  for (const [key, rawValue] of Object.entries(input).slice(0, 12)) {
    const safeKey = key.slice(0, 40);
    if (typeof rawValue === "string") result[safeKey] = rawValue.slice(0, 80);
    else if (typeof rawValue === "number" && Number.isFinite(rawValue)) result[safeKey] = rawValue;
    else if (typeof rawValue === "boolean") result[safeKey] = rawValue;
    else if (rawValue === null) result[safeKey] = null;
  }
  return result;
}

function hashClientId(clientId: string) {
  const salt = process.env.ANALYTICS_HASH_SALT || "astro-rail-local";
  return crypto.createHash("sha256").update(`${salt}:${clientId}`).digest("hex").slice(0, 18);
}

async function writeAnalyticsEvent(event: AnalyticsEvent) {
  try {
    await updateStoreJson<AnalyticsEvent[]>(
      ANALYTICS_STORE_NAME,
      `daily/${event.day}`,
      LOCAL_ANALYTICS_DIR,
      (current) => {
        const list = Array.isArray(current) ? current.filter(isAnalyticsEvent) : [];
        if (list.some((item) => item.id === event.id && item.clientHash === event.clientHash)) {
          return list;
        }
        return [...list, event].slice(-MAX_EVENTS_PER_DAY);
      },
      { ttlSeconds: ANALYTICS_TTL_SECONDS },
    );
    await updateStoreJson<AnalyticsDaysIndex>(
      ANALYTICS_STORE_NAME,
      "meta/days",
      LOCAL_ANALYTICS_DIR,
      (current) => {
        const days = Array.isArray(current?.days) ? current.days.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)) : [];
        if (days.includes(event.day)) return { days };
        return { days: [...days, event.day].sort().slice(-MAX_TRACKED_DAYS) };
      },
    );
    return true;
  } catch (error: any) {
    console.warn("Analytics event skipped because no writable analytics store is available:", error?.message || error);
    return false;
  }
}

async function readAnalyticsEvents(): Promise<AnalyticsEvent[]> {
  try {
    const index = await readStoreJson<AnalyticsDaysIndex>(ANALYTICS_STORE_NAME, "meta/days", LOCAL_ANALYTICS_DIR);
    const days = Array.isArray(index?.days)
      ? index.days.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().slice(-14)
      : [];
    if (days.length === 0) return [];
    const buckets = await Promise.all(
      days.map((day) => readStoreJson<AnalyticsEvent[]>(ANALYTICS_STORE_NAME, `daily/${day}`, LOCAL_ANALYTICS_DIR).catch(() => null)),
    );
    const events: AnalyticsEvent[] = [];
    for (const bucket of buckets) {
      if (Array.isArray(bucket)) {
        for (const item of bucket) {
          if (isAnalyticsEvent(item)) events.push(item);
        }
      }
    }
    return events.slice(-MAX_SUMMARY_EVENTS);
  } catch {
    return [];
  }
}

function isAnalyticsEvent(value: any): value is AnalyticsEvent {
  return Boolean(
    value &&
      typeof value.id === "string" &&
      typeof value.event === "string" &&
      typeof value.timestamp === "number" &&
      typeof value.day === "string" &&
      typeof value.clientHash === "string",
  );
}

function buildAnalyticsSummary(events: AnalyticsEvent[]) {
  const sorted = [...events].sort((a, b) => a.timestamp - b.timestamp);
  const uniqueUsers = new Set(sorted.map((event) => event.clientHash));
  const countsByEvent = countBy(sorted, (event) => event.event);
  const planClicks = countBy(
    sorted.filter((event) => event.event === "daily_deep_plan_click"),
    (event) => String(event.meta?.planId || "unknown"),
  );
  const dailyRows = buildDailyRows(sorted);
  const dailyFortuneDraws = countsByEvent.daily_fortune_draw || 0;
  const deepImpressions = countsByEvent.daily_deep_impression || 0;
  const deepPaywallOpens = countsByEvent.daily_deep_paywall_open || 0;
  const deepPlanClicks = countsByEvent.daily_deep_plan_click || 0;
  const deepGenerates = countsByEvent.daily_deep_generate || 0;

  return {
    updatedAt: new Date().toISOString(),
    totalEvents: sorted.length,
    uniqueUsers: uniqueUsers.size,
    countsByEvent,
    funnel: {
      dailyFortuneDraws,
      deepImpressions,
      deepPaywallOpens,
      deepPlanClicks,
      deepGenerates,
      impressionRate: rate(deepImpressions, dailyFortuneDraws),
      paywallOpenRate: rate(deepPaywallOpens, deepImpressions),
      planClickRate: rate(deepPlanClicks, deepPaywallOpens || deepImpressions),
      deepGenerateRate: rate(deepGenerates, deepImpressions),
    },
    planClicks,
    dailyRows,
  };
}

function buildDailyRows(events: AnalyticsEvent[]) {
  const byDay = new Map<string, AnalyticsEvent[]>();
  events.forEach((event) => {
    byDay.set(event.day, [...(byDay.get(event.day) || []), event]);
  });

  return [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-14)
    .map(([day, dayEvents]) => ({
      day,
      users: new Set(dayEvents.map((event) => event.clientHash)).size,
      sessions: dayEvents.filter((event) => event.event === "session_start").length,
      dailyFortuneDraws: dayEvents.filter((event) => event.event === "daily_fortune_draw").length,
      deepImpressions: dayEvents.filter((event) => event.event === "daily_deep_impression").length,
      deepPaywallOpens: dayEvents.filter((event) => event.event === "daily_deep_paywall_open").length,
      deepPlanClicks: dayEvents.filter((event) => event.event === "daily_deep_plan_click").length,
      deepGenerates: dayEvents.filter((event) => event.event === "daily_deep_generate").length,
    }));
}

function countBy<T>(items: T[], getKey: (item: T) => string) {
  return items.reduce<Record<string, number>>((acc, item) => {
    const key = getKey(item);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
}

function rate(value: number, base: number) {
  if (!base) return 0;
  return Number(((value / base) * 100).toFixed(1));
}
