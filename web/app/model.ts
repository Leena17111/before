import { z } from "zod";
export const categories = [
  "Home",
  "Vehicle",
  "Electronics",
  "Documents",
  "Personal",
  "Purchases",
  "Subscriptions",
  "Travel",
];
export const templates = [
  "Clean air conditioner filter",
  "Check tyre pressure",
  "Back up laptop",
  "Check passport expiry",
  "Review emergency contacts",
  "Review return deadline",
  "Review subscription renewal",
  "Check travel documents",
];
export const periods = ["Once", "Daily", "Weekly", "Monthly", "Yearly"];
export const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kuala_Lumpur" });
export function shift(date: string, n: number) {
  return new Date(Date.parse(date) + 86400000 * n).toISOString().slice(0, 10);
}
export function next(date: string, p: string, n = 1) {
  if (p === "Once") return "";
  if (p === "Daily" || p === "Weekly")
    return shift(date, n * (p === "Daily" ? 1 : 7));
  const d = new Date(date),
    day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n * (p === "Monthly" ? 1 : 12));
  const end = new Date(d);
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  d.setUTCDate(Math.min(day, end.getUTCDate()));
  return d.toISOString().slice(0, 10);
}
export const days = (date: string) =>
  Math.round((Date.parse(date) - Date.parse(today())) / 86400000);
export const uid = () => crypto.randomUUID();
export type Asset = {
  id: string;
  name: string;
  cat: string;
  brand?: string;
  model?: string;
  purchased?: string;
  warranty?: string;
  renewal?: string;
  price?: number;
  usage: [string, number][];
};
export type Task = {
  id: string;
  name: string;
  asset: string;
  date: string;
  repeat: string;
  every: number;
  time?: number;
  cost?: number;
  safety?: boolean;
  must?: boolean;
  depends?: string;
  impact: number;
  limit?: number;
  interval?: number;
  snooze?: string;
};
export type Log = {
  id: string;
  name: string;
  date: string;
  asset: string;
  cost?: number;
  due?: string;
  doc?: string;
  path?: string;
  hash?: string;
  task?: string;
};
export const factors = [
  "Urgency",
  "Impact",
  "Safety",
  "Cost",
  "Dependencies",
  "Preference",
];
export type Data = {
  assets: Asset[];
  tasks: Task[];
  logs: Log[];
  name: string;
  preferred: string;
  weights: number[];
  plans: string[];
  lifestyle?: string;
};
export const empty = (): Data => ({
  name: "",
  preferred: "",
  assets: [],
  tasks: [],
  logs: [],
  weights: [40, 20, 20, 10, 5, 5],
  plans: [],
});
export function task(name = "", asset = "", date = ""): Task {
  return { id: uid(), name, asset, date, repeat: "Once", every: 1, impact: 2 };
}
export function demo() {
  const d = empty(),
    day = (n: number) => shift(today(), n);
  d.name = "Aina Rahman";
  d.assets = [
    "Perodua Myvi",
    "Air conditioner",
    "MacBook Air",
    "Malaysian passport",
    "Washing machine",
    "Water purifier",
  ].map((name, i) => ({
    id: String(i),
    name,
    cat: categories[[1, 0, 2, 3, 0, 0][i]],
    brand: ["Perodua", "Daikin", "Apple", "", "LG", "Coway"][i],
    model: ["Myvi", "FTKF", "M2", "", "", ""][i],
    purchased: day(-480 + i * 30),
    warranty: i === 2 ? day(70) : "",
    usage: i
      ? []
      : [
          [day(-90), 41300],
          [day(-60), 42200],
          [day(-30), 43150],
          [day(0), 44100],
        ],
  }));
  d.tasks = [
    "Renew road tax",
    "Clean AC filter",
    "Back up laptop",
    "Check passport validity",
    "Clean washing machine drum",
    "Replace water filter",
    "Service car",
    "Review laptop warranty",
  ].map((name, i) => ({
    ...task(
      name,
      String([0, 1, 2, 3, 4, 5, 0, 2][i]),
      day([-2, 0, 1, 3, 5, 7, 60, 45][i]),
    ),
    time: [15, 30, 15, 10, 45, 30, 90, 15][i],
    cost: [70, 0, 0, 0, 12, 85, 250, 0][i],
    impact: [3, 2, 2, 2, 1, 2, 3, 1][i],
    must: i === 0,
    safety: i === 6,
    limit: i === 6 ? 45000 : undefined,
    interval: i === 6 ? 5000 : undefined,
    repeat: [
      "Yearly",
      "Monthly",
      "Weekly",
      "Once",
      "Monthly",
      "Monthly",
      "Monthly",
      "Once",
    ][i],
    every: i === 6 ? 6 : 1,
  }));
  d.logs = [
    "Back up laptop",
    "Clean AC filter",
    "Clean washing machine drum",
    "Service car",
    "Replace water filter",
  ].map((name, i) => ({
    id: uid(),
    name,
    asset: String([2, 1, 4, 0, 5][i]),
    date: day([-6, -31, -32, -125, -84][i]),
    due: day([-6, -32, -31, -120, -83][i]),
    cost: [0, 0, 12, 210, 85][i],
  }));
  return d;
}
export function forecast(a?: Asset, limit?: number) {
  const u = a?.usage || [],
    last = u.at(-1);
  if (!limit || !last) return;
  if (last[1] >= limit) return { date: last[0], rate: 0 };
  if (u.length < 2) return;
  const start = u.slice(-5)[0],
    rate = (last[1] - start[1]) / (days(last[0]) - days(start[0]));
  if (rate > 0)
    return {
      rate,
      date: shift(
        last[0],
        Math.min(100000, Math.ceil((limit - last[1]) / rate)),
      ),
    };
}
export function rank(t: Task, d: Data) {
  const a = d.assets.find((x) => x.id === t.asset),
    f = forecast(a, t.limit);
  const date = [t.date, f?.date].filter(Boolean).sort()[0] || "",
    left = date ? days(date) : Infinity;
  const parts = [
    left <= 0 ? 1 : left <= 7 ? 0.8 : left <= 30 ? 0.4 : 0.1,
    t.impact / 3,
    +!!t.safety,
    Math.min(1, (t.cost || 0) / 300),
    +d.tasks.some((x) => x.depends === t.id),
    +(d.preferred === a?.cat),
  ].map((x, i) => Math.round(x * d.weights[i]));
  return {
    ...t,
    due: date,
    left,
    parts,
    score: parts.reduce((x, y) => x + y, 0),
    f,
  };
}
export const validTask = z.object({
  name: z.string().trim().min(1),
  date: z.string().date(),
  asset: z.string().min(1),
  every: z.number().int().min(1).max(120),
});
export function complete(d: Data, t: Task, cost?: number) {
  const a = d.assets.find((v) => v.id === t.asset);
  const log = {
    id: uid(),
    name: t.name,
    asset: t.asset,
    date: today(),
    due: rank(t, d).due,
    cost,
    task: t.id,
  };
  const date = next(today(), t.repeat, t.every);
  return {
    ...d,
    logs: [log, ...d.logs],
    tasks: d.tasks.flatMap((x) =>
      x.id === t.id
        ? date
          ? [
              {
                ...x,
                date,
                snooze: "",
                limit: x.interval
                  ? (a?.usage.at(-1)?.[1] || 0) + x.interval
                  : undefined,
              },
            ]
          : []
        : [x.depends === t.id ? { ...x, depends: "" } : x],
    ),
  };
}
