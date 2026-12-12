"use client";
import Photo from "./photo";
import Reminders from "./reminders";
import { useState, useEffect, ReactNode } from "react";
import { createClient } from "@supabase/supabase-js";
import * as Dialog from "@radix-ui/react-dialog";
import { motion } from "motion/react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
  ResponsiveContainer,
} from "recharts";
import {
  Layers,
  LayoutDashboard,
  CalendarDays,
  Route,
  ScanLine,
  ChartNoAxesCombined,
  Sparkles,
  Settings,
  Bell,
  Plus,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Wind,
  CarFront,
  Laptop,
  BookOpen,
  Home,
  Clock3,
  CircleCheck,
  TriangleAlert,
  CalendarClock,
  Wallet,
  Mic,
  Leaf,
  Check,
  Send,
  Upload,
  ShieldCheck,
  WashingMachine,
  FlaskConical,
  Brain,
  FileText,
  MessageCircle,
  Sun,
  CloudSun,
  Moon,
  Package,
  Trash2,
} from "lucide-react";
import {
  today,
  next,
  days,
  shift,
  uid,
  Asset,
  Task,
  Data,
  Log,
  empty,
  demo,
  task,
  rank,
  complete,
  categories,
  templates,
  periods,
  factors,
  validTask,
} from "./model";
const nav = [
  "Overview",
  "My Life",
  "Timeline",
  "Smart Planner",
  "Scan",
  "Insights",
  "Ask Before",
  "Settings",
];
const icons = [
  LayoutDashboard,
  Layers,
  CalendarDays,
  Route,
  ScanLine,
  ChartNoAxesCombined,
  Sparkles,
  Settings,
];
const db = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    )
  : null;
const fmt = (s: string, long = false) =>
  s
    ? new Date(s).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: long ? "numeric" : undefined,
        timeZone: "UTC",
      })
    : "Unknown";
const due = (n: number, date: string) =>
  n < 0
    ? Math.abs(n) + "d overdue"
    : n === 0
      ? "Today"
      : n === 1
        ? "Tomorrow"
        : fmt(date);
const sum = (a: (number | undefined)[]) =>
  Math.round(a.reduce<number>((s, x) => s + (x || 0), 0) * 100) / 100;
const money = (x?: number) => (x == null ? "Unknown" : "RM " + x);
const blank = (): Asset => ({ id: uid(), name: "", cat: "Home", usage: [] });
const key = "before-demo-v1";
const sample =
  "I haven't serviced my car in months, my passport expires sometime next year, and I need to clean my AC.";
function badge(a?: Asset) {
  const i = /washing/i.test(a?.name || "")
    ? 4
    : /air conditioner/i.test(a?.name || "")
      ? 5
      : categories.indexOf(a?.cat || "");
  const Icon =
    [Home, CarFront, Laptop, BookOpen, WashingMachine, Wind][i] || Package;
  return (
    <span className={"badge c" + i}>
      <Icon size={22} />
    </span>
  );
}
function field(
  label: string,
  v: any,
  set: (v: any) => void,
  type = "text",
  options?: string[],
) {
  return (
    <label>
      {label}
      {options ? (
        <select value={v || ""} onChange={(e) => set(e.target.value)}>
          {options.map((x) => (
            <option key={x} value={x}>
              {x || "None"}
            </option>
          ))}
        </select>
      ) : (
        <input
          type={type}
          min={type === "number" ? 0 : undefined}
          step="any"
          value={v ?? ""}
          onChange={(e) =>
            set(
              type === "number"
                ? e.target.value === ""
                  ? undefined
                  : Number(e.target.value)
                : e.target.value,
            )
          }
        />
      )}
    </label>
  );
}
export default function Page() {
  const [linked, LinkTask] = useState(""),
    [answer, Answer] = useState<{ answer: string; sources: string[] }>();
  const [available, setAvailable] = useState(false),
    [gemini, setGemini] = useState(false);
  const [data, D] = useState<Data>(),
    [user, U] = useState(""),
    [page, P] = useState(0),
    [modal, M] = useState(""),
    [menu, N] = useState(false),
    [toast, T] = useState(""),
    [busy, B] = useState(false);
  const [asset, A] = useState<Asset>(),
    [edit, E] = useState<Task>(),
    [rows, R] = useState<Task[]>([]),
    [text, S] = useState(""),
    [mode, H] = useState(""),
    [amount, C] = useState<number>(),
    [km, K] = useState<number>(),
    [warranty, W] = useState(""),
    [file, F] = useState<File>(),
    [hash, G] = useState(""),
    [ocr, O] = useState("");
  const [filter, L] = useState("All"),
    [week, V] = useState(0),
    [date, Y] = useState(""),
    [time, I] = useState(60),
    [budget, J] = useState(100),
    [cat, Q] = useState(""),
    [plan, Z] = useState<{ ids: string[]; status: string }>(),
    [ask, Ask] = useState(""),
    [query, Search] = useState(""),
    [email, Email] = useState(""),
    [name, Name] = useState(""),
    [life, Life] = useState(""),
    [checks, Checks] = useState<string[]>([]);
  useEffect(() => {
    navigator.serviceWorker?.register("/sw.js").catch(() => {});
    (async () => {
      let d: Data;
      const u = (await db?.auth.getUser())?.data.user;
      if (u && db) {
        U(u.id);
        fetch("/api/ai")
          .then((r) => r.json())
          .then((x) => setAvailable(x.enabled === true))
          .catch(() => {});
        const res = await db
          .from("workspaces")
          .select("body")
          .eq("owner", u.id)
          .maybeSingle();
        if (res.error) {
          T(res.error.message);
          return;
        }
        d = res.data?.body || empty();
        if (!res.data) M("Get started");
      } else {
        d = JSON.parse(localStorage.getItem(key) || "null") || demo();
        localStorage.setItem(key, JSON.stringify(d));
      }
      D(d);
      Name(d.name);
      Life(d.lifestyle || "");
    })();
  }, []);
  useEffect(() => {
    if (toast) {
      const id = setTimeout(() => T(""), 4000);
      return () => clearTimeout(id);
    }
  }, [toast]);
  if (!data) return <main>{toast || "Opening Before…"}</main>;
  const useGemini = !!user && available && gemini;
  const cloud =
    useGemini || (!!user && !available && process.env.NEXT_PUBLIC_AI === "on");
  const provider = useGemini ? "Google Gemini" : "OpenAI";
  const d = data,
    find = (id: string) => d.assets.find((a) => a.id === id),
    all = d.tasks
      .map((t) => rank(t, d))
      .sort((a, b) => a.left - b.left || b.score - a.score);
  const active = all.filter((t) => !t.snooze || days(t.snooze) <= 0),
    late = active.filter((t) => t.left < 0),
    soon = active.filter((t) => t.left >= 0 && t.left <= 7),
    done = d.logs.filter((l) => l.date.slice(0, 7) === today().slice(0, 7)),
    month = all.filter((t) => t.left <= 30);
  const go = (p: number) => {
    P(p);
    N(false);
    M("");
    L("All");
    Y("");
    window.scrollTo(0, 0);
  };
  async function save(x: Data, msg = "Saved") {
    try {
      if (user && db) {
        const { error } = await db
          .from("workspaces")
          .upsert({ owner: user, body: x });
        if (error) throw error;
      } else localStorage.setItem(key, JSON.stringify(x));
      D(x);
      Z(undefined);
      M("");
      T(msg);
      return true;
    } catch {
      T("Save failed. Check storage or your connection.");
      return false;
    }
  }
  const open = (a: Asset) => {
    A(a);
    K(undefined);
    M("Asset passport");
  };
  const newTask = (id = "") => {
    E(task("", id));
    M("Add responsibility");
  };
  const capture = () => {
    S("");
    F(undefined);
    M("Brain Dump");
  };
  const finish = (t: Task) => {
    E(t);
    C(undefined);
    M("Complete responsibility");
  };
  const detail = (t: Task) => {
    E(d.tasks.find((x) => x.id === t.id));
    M("Responsibility");
  };
  const history = (logs: Log[]) =>
    logs.length ? (
      logs
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((l) => (
          <div className="row" key={l.id}>
            <CircleCheck />
            <div className="grow">
              <b>{l.name}</b>
              <small>
                {find(l.asset)?.name} · {fmt(l.date, true)}
              </small>
              {l.doc && (
                <details>
                  <summary>Document</summary>
                  <p>{l.doc}</p>
                  {l.path && (
                    <button
                      className="link"
                      onClick={async () => {
                        const result = await db?.storage
                          .from("before")
                          .createSignedUrl(l.path!, 60);
                        if (result?.data)
                          window.open(
                            result.data.signedUrl,
                            "_blank",
                            "noopener",
                          );
                        else T("Access unavailable");
                      }}
                    >
                      Open original
                    </button>
                  )}
                </details>
              )}
            </div>
            {money(l.cost)}
          </div>
        ))
    ) : (
      <p>No activity recorded yet.</p>
    );
  const list = (tasks: typeof all) =>
    tasks.length ? (
      tasks.map((t) => (
        <div className="row" key={t.id}>
          <button
            className="tick"
            aria-label={"Complete " + t.name}
            onClick={() => finish(t)}
          >
            <Check size={14} />
          </button>
          <button className="record" onClick={() => detail(t)}>
            {badge(find(t.asset))}
            <span className="grow">
              <b>{t.name}</b>
              <small>
                {find(t.asset)?.name} <em>·</em> {t.time ?? "?"} min
              </small>
            </span>
            <span
              className={
                "pill " +
                (t.must || t.safety || t.score >= 55
                  ? "red"
                  : t.score >= 35
                    ? "gold"
                    : "green")
              }
            >
              {t.must || t.safety || t.score >= 55
                ? "High"
                : t.score >= 35
                  ? "Medium"
                  : "Low"}
            </span>
            <span className={"deadline " + (t.left < 0 ? "danger" : "")}>
              {t.snooze && days(t.snooze) > 0
                ? "Until " + fmt(t.snooze)
                : due(t.left, t.due)}
            </span>
            <ChevronRight size={16} />
          </button>
        </div>
      ))
    ) : (
      <p>No responsibilities here.</p>
    );
  const assetList = (assets: Asset[]) =>
    assets.map((a) => (
      <button className="row full" key={a.id} onClick={() => open(a)}>
        {badge(a)}
        <span className="grow">
          <b>{a.name}</b>
          <small>
            {a.cat} · {all.filter((t) => t.asset === a.id).length}{" "}
            responsibilities
          </small>
        </span>
        <ChevronRight />
      </button>
    ));
  const hour = Number(
    new Date().toLocaleString("en-GB", {
      hour: "2-digit",
      timeZone: "Asia/Kuala_Lumpur",
    }),
  );
  const weekStart = shift(
    today(),
    week * 7 - ((new Date(today()).getUTCDay() + 6) % 7),
  );
  const weekView = (
    <section>
      <div className="spread">
        <h2>
          {week === 0
            ? "This week"
            : fmt(weekStart) + " – " + fmt(shift(weekStart, 6))}
        </h2>
        <div className="flex">
          <button aria-label="Previous week" onClick={() => V(week - 1)}>
            <ChevronLeft />
          </button>
          <button aria-label="Next week" onClick={() => V(week + 1)}>
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="week">
        {Array.from({ length: 7 }, (_, i) => {
          const day = shift(weekStart, i);
          return (
            <button
              key={day}
              className={day === (date || today()) ? "chosen" : ""}
              onClick={() => {
                Y(day);
                P(2);
              }}
            >
              {"MTWTFSS"[i]}
              <b>{Number(day.slice(-2))}</b>
              {all.some((t) => t.due === day) && <i />}
            </button>
          );
        })}
      </div>
      {page === 0 && (
        <button className="link full center" onClick={() => go(2)}>
          View timeline <ArrowRight />
        </button>
      )}
    </section>
  );
  const metrics = [
    ["Overdue", late.length, TriangleAlert, "red", 2, "Overdue"],
    [
      "Due this week",
      active.filter(
        (t) =>
          t.left >= 0 && t.due <= shift(weekStart, 6) && t.due >= weekStart,
      ).length,
      CalendarClock,
      "gold",
      2,
      "This week",
    ],
    ["Completed this month", done.length, CircleCheck, "green", 2, "History"],
    [
      "Upcoming costs",
      money(sum(month.map((t) => t.cost))),
      Wallet,
      "blue",
      5,
      "All",
    ],
  ] as const;
  const tabs = (opts: string[]) => (
    <div className="tabs">
      {opts.map((x) => (
        <button
          key={x}
          className={x === filter ? "selected" : ""}
          onClick={() => {
            L(x);
            Y("");
          }}
        >
          {x}
        </button>
      ))}
    </div>
  );
  const filtered =
    filter === "Overdue"
      ? late
      : filter === "Next 7 days"
        ? soon
        : filter === "This week"
          ? active.filter(
              (t) =>
                t.left >= 0 &&
                t.due >= weekStart &&
                t.due <= shift(weekStart, 6),
            )
          : page === 0
            ? active
            : all;
  const overview = (
    <>
      <div className="hero">
        <div>
          <h1>
            Good {hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening"},{" "}
            {d.name.split(" ")[0] || "there"}.
          </h1>
          <p>
            You have <strong>{late.length} overdue</strong> and{" "}
            <strong>{soon.length} upcoming</strong> responsibilities in the next
            7 days.
          </p>
          <div className="actions">
            <button className="primary" onClick={() => go(3)}>
              <Route />
              Plan my day
            </button>
            <button className="light" onClick={() => go(6)}>
              <Sparkles />
              Ask Before
            </button>
          </div>
        </div>
      </div>
      <div className="metrics">
        {metrics.map(([label, value, Icon, color, p, f]) => (
          <button
            key={label}
            onClick={() => {
              go(p);
              L(f);
            }}
          >
            <span className={"badge " + color}>
              <Icon />
            </span>
            <span>
              <small>{label}</small>
              <strong>{value}</strong>
            </span>
          </button>
        ))}
      </div>
      <div className="columns">
        <section>
          <div className="spread">
            <h2>Up next</h2>
            <button className="link" onClick={() => go(2)}>
              View all <ArrowRight />
            </button>
          </div>
          {tabs(["All", "Overdue", "Next 7 days"])}
          {list(filtered.slice(0, 5))}
        </section>
        <div className="stack">
          {weekView}
          <section className="tip">
            <div className="actions">
              <Sparkles />
              <h2>Before suggests</h2>
            </div>
            {all.some((t) => t.f) ? (
              all
                .filter((t) => t.f)
                .slice(0, 1)
                .map((t) => (
                  <div key={t.id}>
                    <p>
                      Your {find(t.asset)?.name} could reach{" "}
                      {t.limit?.toLocaleString()} km by {fmt(t.f!.date)} based
                      on recorded usage.
                    </p>
                    <button className="link" onClick={() => detail(t)}>
                      See forecast <ArrowUpRight />
                    </button>
                  </div>
                ))
            ) : (
              <>
                <p>Find maintenance tasks for the things you own.</p>
                <button className="link" onClick={() => M("Get started")}>
                  Discover tasks <ArrowRight />
                </button>
              </>
            )}
          </section>
        </div>
      </div>
    </>
  );
  async function call(path: string, body: FormData | object) {
    const form = body instanceof FormData;
    if (useGemini && form && Number((body.get("file") as File)?.size) > 4000000)
      throw Error("Choose an image up to 4 MB.");
    const res = await fetch(
      useGemini && path !== "plan" ? "/api/ai" : "/service/" + path,
      {
        method: "POST",
        headers: {
          ...(form ? {} : { "Content-Type": "application/json" }),
          ...(path !== "plan" && cloud && db
            ? {
                Authorization:
                  "Bearer " +
                  (await db.auth.getSession()).data.session?.access_token,
              }
            : {}),
        },
        body: form ? body : JSON.stringify(body),
      },
    );
    if (!res.ok) {
      if (res.status === 404)
        throw Error(
          "Backend setup is still in progress. Please try again later.",
        );
      const detail = (await res.json().catch(() => ({}))).detail;
      throw Error(
        typeof detail === "string"
          ? detail
          : "Check your inputs and try again.",
      );
    }
    return res.json();
  }
  async function run(fn: () => Promise<void>) {
    B(true);
    try {
      await fn();
    } catch (e: any) {
      T(e.message || "Something went wrong");
    } finally {
      B(false);
    }
  }
  const chosen = (plan?.ids || [])
    .map((id) => all.find((t) => t.id === id)!)
    .filter(Boolean);
  const planner = (
    <section>
      <h2>Make a plan</h2>
      <p>
        Maximize priority points within your limits. Preferred tasks get 10
        extra points. Mandatory tasks must fit.
      </p>
      <div className="grid3">
        {field(
          "Available minutes",
          time,
          (v) => {
            I(v);
            Z(undefined);
          },
          "number",
        )}
        {field(
          "Budget (RM)",
          budget,
          (v) => {
            J(v);
            Z(undefined);
          },
          "number",
        )}
        {field(
          "Preferred category",
          cat,
          (v) => {
            Q(v);
            Z(undefined);
          },
          "",
          ["", ...categories],
        )}
      </div>
      <button
        className="primary"
        disabled={busy}
        onClick={() =>
          run(async () =>
            Z(
              await call("plan", {
                budget,
                time,
                tasks: all.map((t) => ({
                  ...t,
                  score: t.score + (cat && find(t.asset)?.cat === cat ? 10 : 0),
                })),
              }),
            ),
          )
        }
      >
        <Route />
        {busy ? "Optimizing…" : "Generate plan"}
      </button>
      {plan && (
        <>
          <h3>
            {plan.status === "INFEASIBLE"
              ? "Mandatory tasks cannot fit. Check limits, estimates and dependencies."
              : plan.status === "OPTIMAL"
                ? "Optimal plan"
                : "Solver status • " + plan.status}
          </h3>
          <p>
            {sum(chosen.map((t) => t.time))} min ·{" "}
            {money(sum(chosen.map((t) => t.cost)))} · {chosen.length} selected
          </p>
          {list(chosen)}
          {chosen.length > 0 && (
            <button
              className="light"
              onClick={() =>
                save({
                  ...d,
                  plans: [
                    today() + " • " + chosen.map((t) => t.name).join(" → "),
                    ...d.plans,
                  ],
                })
              }
            >
              Save plan
            </button>
          )}
          <h3>Deferred</h3>
          {all
            .filter((t) => !plan.ids.includes(t.id))
            .map((t) => (
              <div key={t.id}>
                <small
                  className={t.left <= 0 || t.must || t.safety ? "danger" : ""}
                >
                  {t.must || t.safety || t.left <= 0
                    ? "Needs attention • "
                    : ""}
                  {t.cost == null || t.time == null
                    ? "Missing estimates"
                    : t.depends
                      ? "Requires " + all.find((x) => x.id === t.depends)?.name
                      : "Outside selected combination under current limits"}
                </small>
                {list([t])}
              </div>
            ))}
        </>
      )}
      {!!d.plans.length && (
        <>
          <h3>Saved plans</h3>
          {d.plans.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </>
      )}
    </section>
  );
  async function extract(f?: File) {
    const form = new FormData();
    LinkTask("");
    if (cloud) form.append("cloud", "true");
    if (f) {
      if (f.size > 5000000) throw Error("Choose an image under 5 MB.");
      const hash = Array.from(
        new Uint8Array(
          await crypto.subtle.digest("SHA-256", await f.arrayBuffer()),
        ),
      ).join("-");
      if (d.logs.some((l) => l.hash === hash))
        throw Error("This document is already recorded.");
      G(hash);
      form.append("file", f);
    } else form.append("text", text);
    const r = await call("extract", form);
    H(r.mode);
    O(r.text || "");
    const drafts = r.items.map((x: any) => {
      const v = (x.asset + " " + x.name + " " + (r.text || "")).toLowerCase();
      const a =
        d.assets.find((a) => v.includes(a.name.toLowerCase())) ||
        d.assets.find(
          (a) =>
            (a.cat === "Vehicle" && /car|myvi/.test(v)) ||
            (/air conditioner/i.test(a.name) &&
              /\bac\b|air conditioner/i.test(v)) ||
            (a.cat === "Electronics" && v.includes("laptop")) ||
            (a.cat === "Documents" && v.includes("passport")),
        );
      return {
        ...task(x.name, a?.id || "", x.date || ""),
        repeat: x.repeat || "Once",
        cost: x.cost != null ? Number(x.cost) : undefined,
        suggestion: x.asset,
      };
    });
    if (!drafts.length) throw Error("No items found. Try a clearer input.");
    R(drafts);
    F(f);
    K(r.items[0]?.mileage ? Number(r.items[0].mileage) : undefined);
    W(r.items[0]?.warranty || "");
    M(f ? "Review scan" : "Review responsibilities");
  }
  function selectAsset(t: Task, set: (v: Task) => void) {
    return (
      <label>
        Belonging
        <select
          value={t.asset}
          onChange={(e) => set({ ...t, asset: e.target.value })}
        >
          <option value="">Choose one</option>
          {d.assets.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </label>
    );
  }
  function fields(t: Task, set: (v: Task) => void, log = false) {
    const change = (key: keyof Task) => (v: any) => set({ ...t, [key]: v });
    return (
      <>
        {field(
          log ? "Service or purchase" : "Responsibility",
          t.name,
          change("name"),
        )}
        <div className="grid2">
          {selectAsset(t, set)}
          {field(
            log ? "Record date" : "Due date",
            t.date,
            change("date"),
            "date",
          )}
          {field(
            log ? "Actual cost (RM)" : "Estimated cost (RM)",
            t.cost,
            change("cost"),
            "number",
          )}
          {!log && (
            <>
              {field("Minutes", t.time, change("time"), "number")}
              {field(
                "Repeat after completion",
                t.repeat,
                change("repeat"),
                "",
                periods,
              )}
              {t.repeat !== "Once" &&
                field(
                  "Every (interval count)",
                  t.every,
                  change("every"),
                  "number",
                )}
            </>
          )}
        </div>
      </>
    );
  }
  async function commitRows(log = false) {
    if (
      rows.some(
        (t) =>
          !validTask.safeParse(t).success ||
          !find(t.asset) ||
          (t.cost ?? 0) < 0 ||
          (t.time ?? 0) < 0 ||
          (log && days(t.date) > 0),
      )
    )
      return T("Check names, belongings, dates and estimates.");
    if (!log) {
      const tasks = [...d.tasks];
      for (const t of rows) {
        if (
          tasks.some(
            (x) =>
              x.asset === t.asset &&
              x.name.toLowerCase() === t.name.toLowerCase() &&
              x.date === t.date,
          )
        )
          return T("Duplicate responsibility on this date.");
        tasks.push(t);
      }
      return save({ ...d, tasks }, "Responsibilities added");
    }
    const first = rows[0];
    const related = all.find((t) => t.id === linked && t.asset === first.asset);
    if (km != null && km < 0) return T("Enter valid mileage.");
    const path = user && file ? user + "/" + first.id : undefined;
    if (path && file && db) {
      const { error } = await db.storage
        .from("before")
        .upload(path, file, { upsert: true });
      if (error) return T(error.message);
    }
    const logs = rows.map((t) => ({
      id: t.id,
      asset: t.asset,
      name: t.name,
      date: t.date,
      cost: t.cost,
      doc: [file?.name, ocr, t.name, t.date, money(t.cost)].join(" • "),
      path,
      task: t === first ? related?.id : undefined,
      due: t === first ? related?.due : undefined,
      hash,
    }));
    const assets = d.assets.map((a) =>
      a.id !== first.asset
        ? a
        : {
            ...a,
            warranty: warranty || a.warranty,
            usage:
              km != null
                ? [
                    ...a.usage.filter(([s]) => s !== first.date),
                    [first.date, km] as [string, number],
                  ].sort()
                : a.usage,
          },
    );
    const tasks = related
      ? d.tasks.flatMap((t) =>
          t.id !== related.id
            ? [t.depends === related.id ? { ...t, depends: "" } : t]
            : t.repeat === "Once"
              ? []
              : [
                  {
                    ...t,
                    date: next(first.date, t.repeat, t.every),
                    snooze: "",
                    limit: km != null && t.interval ? km + t.interval : t.limit,
                  },
                ],
        )
      : d.tasks;
    const saved = await save(
      { ...d, tasks, assets, logs: [...logs, ...d.logs] },
      "History updated",
    );
    if (!saved && path && db) await db.storage.from("before").remove([path]);
  }
  const scan = (
    <section>
      <h2>Scan a receipt or belonging</h2>
      <p>
        Upload a clear photo. Review every detail before saving.{" "}
        {user
          ? "Confirmed scans are stored privately."
          : "Demo images are processed transiently. Only details and extracted text are saved."}
      </p>
      <label className="drop">
        <ScanLine size={42} />
        {busy ? "Reading image…" : "Select or capture an image"}
        <small>JPEG, WebP or PNG · 5 MB maximum</small>
        <input
          type="file"
          disabled={busy}
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) run(() => extract(f));
            e.target.value = "";
          }}
        />
      </label>
      <p>
        {cloud
          ? "Uploads up to 4 MB are sent to " + provider + "."
          : "Local OCR reads printed receipts. Use Add belonging for object recognition."}
      </p>
      <a className="link" href="/receipt.png" download>
        Download sample receipt <ArrowRight />
      </a>
      <h3>Scanned records</h3>
      {history(d.logs.filter((x) => x.doc))}
    </section>
  );
  const spent = sum(d.logs.map((l) => l.cost)),
    tracked = d.logs.filter((l) => l.due);
  const chart = categories
    .map((name) => ({
      name,
      RM: sum(
        d.logs.filter((l) => find(l.asset)?.cat === name).map((l) => l.cost),
      ),
    }))
    .filter((x) => x.RM);
  const insights = (
    <div className="stack">
      <section>
        <h2>Maintenance summary</h2>
        <div className="grid3">
          <p>
            Recorded spending
            <br />
            <strong>{money(spent)}</strong>
          </p>
          <p>
            On-time completion
            <br />
            <strong>
              {tracked.length
                ? Math.round(
                    (tracked.filter((l) => l.date <= l.due!).length /
                      tracked.length) *
                      100,
                  ) + "%"
                : "No data"}
            </strong>
          </p>
          <p>
            Overdue
            <br />
            <strong>{late.length}</strong>
          </p>
        </div>
        <h3>Actual spending by category</h3>
        {chart.length ? (
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={chart}>
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="RM" fill="#347460" radius={6} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p>No spending recorded.</p>
        )}
        <h3>Completion history by month</h3>
        {[...new Set(tracked.map((l) => l.date.slice(0, 7)))]
          .sort()
          .map((m) => (
            <p key={m}>
              {m} · {tracked.filter((l) => l.date.startsWith(m)).length}{" "}
              completed ·{" "}
              {
                tracked.filter((l) => l.date.startsWith(m) && l.date > l.due!)
                  .length
              }{" "}
              late
            </p>
          ))}
        <h3>
          Estimated costs through the next 30 days ·{" "}
          {money(sum(month.map((t) => t.cost)))}
        </h3>
        <p>Includes overdue tasks. Unknown amounts are excluded from totals.</p>
        {list(month)}
      </section>
      <section>
        <h2>Usage forecasts</h2>
        {all
          .filter((t) => t.limit)
          .map((t) => (
            <div key={t.id}>
              <h3>{t.name}</h3>
              <p>
                {t.f
                  ? fmt(t.f.date, true) +
                    " at " +
                    t.f.rate.toFixed(1) +
                    " km/day based on up to five recent readings. Assumes steady usage."
                  : "Add at least two increasing readings."}
              </p>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart
                  data={find(t.asset)?.usage.map(([date, km]) => ({
                    date,
                    km,
                  }))}
                >
                  <XAxis dataKey="date" />
                  <YAxis domain={["auto", "auto"]} />
                  <Tooltip />
                  <Line dataKey="km" stroke="#286452" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ))}
      </section>
    </div>
  );
  const q = query.toLowerCase(),
    matched = d.assets.filter(
      (a) =>
        q.includes(a.name.toLowerCase()) ||
        (a.cat === "Vehicle" && q.includes("car")) ||
        (a.cat === "Electronics" && q.includes("laptop")) ||
        (a.cat === "Documents" && /passport|travel/.test(q)),
    );
  const assistant = (
    <section>
      <h2>Ask Before</h2>
      <p>Local record search · Answers come from saved entries.</p>
      {user && available && !gemini && (
        <button className="link" onClick={() => go(7)}>
          Enable optional Gemini in Settings
        </button>
      )}
      {cloud && (
        <>
          <button
            className="link"
            disabled={!ask || busy}
            onClick={() =>
              run(async () => Answer(await call("ask", { question: ask })))
            }
          >
            {busy
              ? "Searching…"
              : "Ask " + provider + " using saved records and documents"}
          </button>
          {answer && (
            <>
              <p>{answer.answer}</p>
              {answer.sources.length > 0 &&
                history(d.logs.filter((l) => answer.sources.includes(l.id)))}
            </>
          )}
        </>
      )}
      <form
        className="actions"
        onSubmit={(e) => {
          e.preventDefault();
          Search(ask);
        }}
      >
        <input
          aria-label="Question"
          placeholder="Ask about your belongings…"
          value={ask}
          onChange={(e) => {
            Ask(e.target.value);
            Answer(undefined);
          }}
        />
        <button className="primary" aria-label="Send">
          <Send />
        </button>
      </form>
      {[
        "When did I last service my car?",
        "Is my laptop still under warranty?",
        "What is overdue?",
        "How much have I spent?",
        "What should I prepare before travelling?",
      ].map((x) => (
        <button
          className="row full"
          key={x}
          onClick={() => {
            Ask(x);
            Answer(undefined);
            Search(x);
          }}
        >
          {x}
          <ArrowUpRight />
        </button>
      ))}
      {query && (
        <>
          <h3>{query}</h3>
          {/overdue/.test(q) ? (
            list(late)
          ) : /spent|spending/.test(q) ? (
            <>
              <p>Recorded expenses total {money(spent)}.</p>
              {history(d.logs)}
            </>
          ) : /warrant/.test(q) && matched.length ? (
            matched.map((a) => (
              <button className="row" key={a.id} onClick={() => open(a)}>
                {a.name} ·{" "}
                {a.warranty
                  ? (days(a.warranty) >= 0 ? "Covered until " : "Expired ") +
                    fmt(a.warranty, true)
                  : "Expiry unknown"}
              </button>
            ))
          ) : /travel/.test(q) ? (
            list(
              all.filter(
                (t) =>
                  matched.includes(find(t.asset)!) ||
                  find(t.asset)?.cat === "Travel",
              ),
            )
          ) : (
            <>
              {assetList(matched)}
              {history(
                d.logs.filter(
                  (l) =>
                    (matched.includes(find(l.asset)!) ||
                      l.name.toLowerCase().includes(q) ||
                      l.doc?.toLowerCase().includes(q)) &&
                    (!q.includes("service") || /service/i.test(l.name)),
                ),
              )}
            </>
          )}
        </>
      )}
    </section>
  );
  const settings = (
    <section>
      <h2>Profile & preferences</h2>
      {user && available && (
        <>
          <h3>Optional AI</h3>
          <p>
            With Gemini on, captures and photos go to Google. Asking Gemini also
            sends saved belongings, tasks and up to 50 recent activities with
            document excerpts. Google may use free-tier inputs for product
            improvement. Use sample data only. Avoid sensitive information.
            Limit of 10 requests per day.
          </p>
          <label>
            <input
              type="checkbox"
              checked={gemini}
              onChange={(e) => {
                setGemini(e.target.checked);
                Answer(undefined);
              }}
            />{" "}
            Enable Google Gemini for this session
          </label>
        </>
      )}
      <p>
        {user
          ? "Signed in · Supabase"
          : "Demo mode · Synthetic student records saved in this browser"}{" "}
        · Malaysia (MYT)
      </p>
      {field("Name", name, Name)}
      {field("Living situation", life, Life)}
      <button
        className="primary"
        onClick={() => save({ ...d, name, lifestyle: life })}
      >
        Save profile
      </button>
      <h3>Priority weights</h3>
      <p>
        Points are heuristic, not failure probabilities. Changes save
        immediately.
      </p>
      {field(
        "Preferred category",
        d.preferred,
        (v) => save({ ...d, preferred: v }),
        "",
        ["", ...categories],
      )}
      {factors.map((v, i) => (
        <label key={v}>
          {v} · {d.weights[i]}
          <input
            type="range"
            value={d.weights[i]}
            onChange={(e) => {
              const weights = d.weights.slice();
              weights[i] = Number(e.target.value);
              save({ ...d, weights });
            }}
          />
        </label>
      ))}
      {user && db && <Reminders db={db} user={user} />}
      <h3>Account</h3>
      {db ? (
        user ? (
          <button
            className="light"
            onClick={async () => {
              await db!.auth.signOut();
              location.reload();
            }}
          >
            Sign out
          </button>
        ) : (
          <>
            {field("Email", email, Email, "email")}
            <button
              className="light"
              onClick={async () => {
                const { error } = await db!.auth.signInWithOtp({
                  email,
                  options: { emailRedirectTo: location.origin },
                });
                T(error?.message || "Check your inbox for a sign-in link.");
              }}
            >
              Email sign-in link
            </button>
          </>
        )
      ) : (
        <p>Cloud sign-in requires Supabase configuration.</p>
      )}
      <button
        className="light danger"
        onClick={async () => {
          if (
            !confirm(
              user
                ? "Permanently delete your account and all records?"
                : "Reset all local demo changes?",
            )
          )
            return;
          if (user && db) {
            const paths = [
              ...new Set(d.logs.flatMap((l) => (l.path ? [l.path] : []))),
            ];
            if (paths.length) {
              const removed = await db.storage.from("before").remove(paths);
              if (removed.error) return T(removed.error.message);
            }
            const { error } = await db.rpc("delete_self");
            if (error) return T(error.message);
            await db.auth.signOut();
          } else localStorage.removeItem(key);
          location.reload();
        }}
      >
        {user ? "Delete account" : "Reset demo"}
      </button>
    </section>
  );
  const lifePage = (
    <section>
      <div className="spread">
        <h2>Belongings</h2>
        <button
          className="primary"
          onClick={() => {
            A(blank());
            M("Add belonging");
          }}
        >
          <Plus />
          Add belonging
        </button>
      </div>
      <button className="link" onClick={() => M("Get started")}>
        <Sparkles />
        Discover responsibilities
      </button>
      {assetList(d.assets)}
      <h3>Documents</h3>
      {history(d.logs.filter((l) => l.doc))}
    </section>
  );
  const timeline = (
    <div className="stack">
      {weekView}
      <section>
        <div className="spread">
          <h2>{date ? fmt(date, true) : "Responsibilities"}</h2>
          <button className="primary" onClick={() => newTask()}>
            <Plus />
            Add task
          </button>
        </div>
        {tabs(["All", "Overdue", "This week", "History"])}
        {date ? (
          <>
            {list(all.filter((t) => t.due === date))}
            {history(d.logs.filter((l) => l.date === date))}
          </>
        ) : filter === "History" ? (
          history(d.logs)
        ) : (
          list(filtered)
        )}
      </section>
    </div>
  );
  const ranked = edit && rank(edit, d);
  const content = (
    <>
      {modal === "Brain Dump" && (
        <>
          <p>What’s on your mind? Include dates if you know them.</p>
          <textarea
            autoFocus
            value={text}
            onChange={(e) => S(e.target.value)}
            placeholder="I need to service my car tomorrow…"
          />
          <div className="spread">
            <button className="link" onClick={() => S(sample)}>
              Try an example
            </button>
            <button
              className="light"
              onClick={() => {
                const Speech =
                  (window as any).SpeechRecognition ||
                  (window as any).webkitSpeechRecognition;
                if (!Speech) return T("Dictation unavailable in this browser.");
                const s = new Speech();
                s.onresult = (e: any) =>
                  S(text + " " + e.results[0][0].transcript);
                s.onerror = () => T("Microphone unavailable");
                s.start();
                T("Listening…");
              }}
            >
              <Mic />
              Dictate
            </button>
          </div>
          <p>
            {cloud
              ? "Sent to " + provider + " for review."
              : "Local rules · No live AI"}
          </p>
          <button
            className="primary"
            disabled={!text.trim() || busy}
            onClick={() => run(() => extract())}
          >
            {busy ? "Reading…" : "Extract responsibilities"}
            <ArrowRight />
          </button>
        </>
      )}
      {modal.startsWith("Review") && (
        <>
          <p>{mode} · Confirm details and supply missing dates.</p>
          {ocr && <pre>{ocr}</pre>}
          {rows.map((t, i) => (
            <article key={t.id}>
              <div className="spread">
                <b>Item {i + 1}</b>
                <button
                  aria-label="Discard item"
                  onClick={() => R(rows.filter((x) => x !== t))}
                >
                  <Trash2 />
                </button>
              </div>
              {fields(
                t,
                (v) => R(rows.map((x) => (x === t ? v : x))),
                modal === "Review scan",
              )}
              {!t.asset && (
                <button
                  className="link"
                  onClick={() => {
                    const n = prompt(
                      "Belonging name",
                      (t as any).suggestion || "",
                    );
                    if (n) {
                      const a = { ...blank(), name: n };
                      D({ ...d, assets: [...d.assets, a] });
                      R(rows.map((x) => (x === t ? { ...t, asset: a.id } : x)));
                    }
                  }}
                >
                  + New belonging
                </button>
              )}
            </article>
          ))}
          {modal === "Review scan" && (
            <>
              <label>
                Mark related responsibility completed on the first record date
                <select
                  value={linked}
                  onChange={(e) => LinkTask(e.target.value)}
                >
                  <option value="">History only</option>
                  {all
                    .filter((t) => t.asset === rows[0]?.asset)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                </select>
              </label>
              {field("First item mileage (km)", km, K, "number")}
              {field("Warranty expiry", warranty, W, "date")}
              <button
                className="link"
                onClick={() => M("Review responsibilities")}
              >
                Use as upcoming tasks instead
              </button>
            </>
          )}
          <button
            disabled={!rows.length || busy}
            className="primary"
            onClick={() =>
              run(async () => {
                await commitRows(modal === "Review scan");
              })
            }
          >
            Confirm and save
          </button>
        </>
      )}
      {modal === "Get started" && (
        <>
          {field("Name", name, Name)}
          {field("Living situation and routines", life, Life)}
          <p>Select the things you manage for suggested tasks.</p>
          {categories.map((c, i) => (
            <label key={c}>
              <input
                type="checkbox"
                checked={checks.includes(c)}
                onChange={() =>
                  Checks(
                    checks.includes(c)
                      ? checks.filter((x) => x !== c)
                      : [...checks, c],
                  )
                }
              />
              {c} · {templates[i]}
            </label>
          ))}
          <button
            className="primary"
            onClick={async () => {
              const assets = d.assets.slice();
              const drafts = checks.map((c) => {
                const i = categories.indexOf(c);
                let a = assets.find((v) => v.cat === c);
                if (!a) {
                  a = {
                    ...blank(),
                    cat: c,
                    name:
                      ["Air conditioner", "Car", "Laptop", "Passport"][i] || c,
                  };
                  assets.push(a);
                }
                return task(templates[i], a.id);
              });
              await save({ ...d, name, lifestyle: life, assets });
              if (drafts.length) {
                R(drafts);
                H("General suggestions");
                O("");
                M("Review responsibilities");
              }
            }}
          >
            Continue
          </button>
        </>
      )}
      {asset && modal === "Asset passport" && (
        <>
          <h3>{asset.name}</h3>
          <p>
            {asset.cat} · {asset.brand} {asset.model}
          </p>
          <p>
            Purchase · {fmt(asset.purchased || "", true)} · {money(asset.price)}
            <br />
            {asset.cat === "Subscriptions"
              ? "Next renewal"
              : "Warranty expiry"}{" "}
            ·{" "}
            {fmt(
              (asset.cat === "Subscriptions"
                ? asset.renewal
                : asset.warranty) || "",
              true,
            )}
            <br />
            Recorded expenses ·{" "}
            {money(
              sum(
                d.logs.filter((l) => l.asset === asset.id).map((l) => l.cost),
              ),
            )}
          </p>
          <button className="light" onClick={() => M("Edit belonging")}>
            Edit details
          </button>
          <h3>Responsibilities</h3>
          {list(all.filter((t) => t.asset === asset.id))}
          <button className="link" onClick={() => newTask(asset.id)}>
            <Plus />
            Add task
          </button>
          {asset.cat === "Vehicle" && (
            <>
              <h3>Usage</h3>
              {asset.usage.map(([s, n]) => (
                <small key={s}>
                  {fmt(s, true)} · {n} km
                </small>
              ))}
              {field("Today’s reading (km)", km, K, "number")}
              <button
                className="light"
                onClick={() => {
                  if (km == null || km < (asset.usage.at(-1)?.[1] || 0))
                    return T("Enter an increasing reading");
                  save({
                    ...d,
                    assets: d.assets.map((a) =>
                      a.id === asset.id
                        ? {
                            ...a,
                            usage: [
                              ...a.usage.filter(([s]) => s !== today()),
                              [today(), km],
                            ],
                          }
                        : a,
                    ),
                  });
                }}
              >
                Save reading
              </button>
            </>
          )}
          <h3>History</h3>
          {history(d.logs.filter((l) => l.asset === asset.id))}
        </>
      )}
      {asset && modal.endsWith("belonging") && (
        <>
          {modal === "Add belonging" && (
            <Photo
              provider={provider}
              cloud={cloud}
              call={call}
              apply={(fields, previous) =>
                A((current) => {
                  if (!current || current.id !== asset.id) return current;
                  const draft = { ...current };
                  for (const key of [
                    "name",
                    "cat",
                    "price",
                    "renewal",
                    "purchased",
                    "warranty",
                    "brand",
                    "model",
                  ] as const) {
                    const fallback =
                      key === "cat" ? "Home" : key === "name" ? "" : undefined;
                    if (
                      current[key] === (previous[key] ?? fallback) ||
                      current[key] === undefined ||
                      current[key] === ""
                    ) {
                      Object.assign(draft, { [key]: fields[key] ?? fallback });
                    }
                  }
                  return draft;
                })
              }
            />
          )}
          {field("Name", asset.name, (v) => A({ ...asset, name: v }))}
          {field(
            "Category",
            asset.cat,
            (v) => A({ ...asset, cat: v }),
            "",
            categories,
          )}
          {asset.cat !== "Subscriptions" && (
            <>
              {field("Brand", asset.brand, (v) => A({ ...asset, brand: v }))}
              {field("Model", asset.model, (v) => A({ ...asset, model: v }))}
            </>
          )}
          {field(
            asset.cat === "Subscriptions" ? "Start date" : "Purchased",
            asset.purchased,
            (v) => A({ ...asset, purchased: v }),
            "date",
          )}
          {field(
            asset.cat === "Subscriptions"
              ? "Subscription price (RM)"
              : "Price (RM)",
            asset.price,
            (v) => A({ ...asset, price: v }),
            "number",
          )}
          {asset.cat === "Subscriptions"
            ? field(
                "Next renewal",
                asset.renewal,
                (v) => A({ ...asset, renewal: v }),
                "date",
              )
            : field(
                "Warranty expiry",
                asset.warranty,
                (v) => A({ ...asset, warranty: v }),
                "date",
              )}
          <button
            className="primary"
            disabled={!asset.name.trim()}
            onClick={() =>
              save({
                ...d,
                assets: [...d.assets.filter((a) => a.id !== asset.id), asset],
              })
            }
          >
            Save belonging
          </button>
        </>
      )}
      {edit && ranked && modal === "Responsibility" && (
        <>
          <h3>{edit.name}</h3>
          <p>
            {find(edit.asset)?.name} · {fmt(ranked.due, true)} ·{" "}
            {money(edit.cost)} · {edit.time ?? "?"} min
          </p>
          <p>
            {edit.must ? "Mandatory · " : ""}
            {edit.safety ? "Safety-critical · " : ""}
            {edit.repeat} {edit.repeat !== "Once" ? "× " + edit.every : ""}
          </p>
          <h3>Priority · {ranked.score} points</h3>
          <p>{ranked.parts.map((x, i) => factors[i] + " " + x).join(" · ")}</p>
          {edit.limit && (
            <p>
              Target {edit.limit} km ·{" "}
              {ranked.f
                ? fmt(ranked.f.date, true) +
                  " assuming " +
                  ranked.f.rate.toFixed(1) +
                  " km/day from recent readings."
                : "Insufficient data. Using calendar date."}
            </p>
          )}
          <div className="actions">
            <button className="primary" onClick={() => finish(edit)}>
              Complete
            </button>
            <button className="light" onClick={() => M("Edit responsibility")}>
              Edit
            </button>
            <button
              disabled={edit.must || edit.safety}
              onClick={() =>
                save(
                  {
                    ...d,
                    tasks: d.tasks.map((t) =>
                      t.id === edit.id
                        ? { ...t, snooze: shift(today(), 1) }
                        : t,
                    ),
                  },
                  "Snoozed until tomorrow",
                )
              }
            >
              Snooze 1 day
            </button>
          </div>
        </>
      )}
      {edit && modal === "Complete responsibility" && (
        <>
          <h3>{edit.name}</h3>
          <p>Completed today · {fmt(today(), true)}</p>
          {field("Actual cost (RM, optional)", amount, C, "number")}
          <button
            className="primary"
            disabled={(amount ?? 0) < 0}
            onClick={() =>
              save(complete(d, edit, amount), "Completed • History updated")
            }
          >
            Confirm completion
          </button>
        </>
      )}
      {edit &&
        ["Add responsibility", "Edit responsibility"].includes(modal) && (
          <>
            {fields(edit, E)}
            <p>
              Intervals are general suggestions. Check the manufacturer’s
              guidance.
            </p>
            <div className="grid2">
              {field(
                "Target km",
                edit.limit,
                (v) => E({ ...edit, limit: v }),
                "number",
              )}
              {field(
                "Repeat every (km)",
                edit.interval,
                (v) => E({ ...edit, interval: v }),
                "number",
              )}
            </div>
            <label>
              Impact
              <select
                value={edit.impact}
                onChange={(e) => E({ ...edit, impact: Number(e.target.value) })}
              >
                <option value={1}>Low</option>
                <option value={2}>Medium</option>
                <option value={3}>High</option>
              </select>
            </label>
            <label>
              Requires
              <select
                value={edit.depends || ""}
                onChange={(e) => E({ ...edit, depends: e.target.value })}
              >
                <option value="">None</option>
                {all
                  .filter((x) => x.id !== edit.id)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={!!edit.must}
                onChange={() => E({ ...edit, must: !edit.must })}
              />
              Mandatory
            </label>
            <label>
              <input
                type="checkbox"
                checked={!!edit.safety}
                onChange={() => E({ ...edit, safety: !edit.safety })}
              />
              Safety-critical
            </label>
            <button
              className="primary"
              onClick={() => {
                if (
                  !validTask.safeParse(edit).success ||
                  [edit.time, edit.cost, edit.limit, edit.interval].some(
                    (x) => x != null && x < 0,
                  ) ||
                  (edit.time != null && !Number.isInteger(edit.time))
                )
                  return T("Check name, belonging, deadline and estimates");
                const rest = d.tasks.filter((t) => t.id !== edit.id);
                if (
                  rest.some(
                    (t) =>
                      t.asset === edit.asset &&
                      t.name === edit.name &&
                      t.date === edit.date,
                  )
                )
                  return T("Already scheduled");
                save({ ...d, tasks: [...rest, edit] });
              }}
            >
              Save responsibility
            </button>
          </>
        )}
      {modal === "Notifications" && (
        <>
          <p>Overdue, due today, mandatory and safety-critical</p>
          {list(all.filter((t) => t.left <= 0 || t.must || t.safety))}
        </>
      )}
    </>
  );
  return (
    <>
      <aside className={menu ? "show" : ""}>
        <button className="brand" onClick={() => go(0)}>
          <svg width="36" height="36" viewBox="0 0 36 36" fill="currentColor">
            <path d="M16 33C2 31 1 18 2 11c11 2 14 9 14 22M18 32C17 17 22 11 35 9c0 13-5 22-17 23M16 17C9 10 14 4 20 1c3 7 1 12-4 16" />
          </svg>
          Before
        </button>
        <nav>
          {nav.map((v, i) => {
            const Icon = icons[i];
            return (
              <button
                key={v}
                className={page === i ? "active" : ""}
                onClick={() => go(i)}
              >
                <Icon />
                {v}
              </button>
            );
          })}
        </nav>
        <div className="bottom">
          {!user && (
            <button className="demo" onClick={() => go(7)}>
              <FlaskConical /> Demo mode
            </button>
          )}
          <button className="profile" onClick={() => go(7)}>
            <span>
              {d.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2) || "B"}
            </span>
            <span className="grow">
              <b>{d.name || "Profile"}</b>
              <small>{user ? "Personal" : "Student"} · Malaysia</small>
            </span>
            <ChevronRight />
          </button>
        </div>
      </aside>
      {menu && (
        <button
          className="overlay"
          aria-label="Close navigation"
          onClick={() => N(false)}
        />
      )}
      <main>
        <header>
          <button className="mobile" aria-label="Menu" onClick={() => N(true)}>
            <Menu />
          </button>
          <b className="grow">{nav[page]}</b>
          <span className="date">
            <CalendarDays />
            {new Date(today()).toLocaleDateString("en-US", {
              weekday: "short",
              month: "short",
              day: "numeric",
              year: "numeric",
              timeZone: "UTC",
            })}
          </span>
          <button
            aria-label="Notifications"
            className="bell"
            onClick={() => M("Notifications")}
          >
            <Bell />
            {!!late.length && <i />}
          </button>
          <button className="primary" onClick={capture}>
            <Plus />
            Brain Dump
          </button>
        </header>
        <motion.div
          key={page}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="wrap"
        >
          {
            [
              overview,
              lifePage,
              timeline,
              planner,
              scan,
              insights,
              assistant,
              settings,
            ][page]
          }
        </motion.div>
      </main>
      <Dialog.Root
        open={!!modal}
        onOpenChange={(o) => {
          if (!o) M("");
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="overlay" />
          <Dialog.Content className="dialog" aria-describedby={undefined}>
            <div className="spread">
              <Dialog.Title>{modal}</Dialog.Title>
              <Dialog.Close aria-label="Close">
                <X />
              </Dialog.Close>
            </div>
            {content}
            {toast && (
              <div role="status" className="notice">
                {toast}
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      {toast && !modal && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
