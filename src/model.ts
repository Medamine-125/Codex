export type Lang = "en" | "fr";
export type Task = {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: "Normal" | "High" | "Low";
  done: boolean;
  duration: string;
  time: string;
  notes: string;
  recurrence: "None" | "Daily" | "Weekdays" | "Weekly";
  date: string;
  series?: string;
};
export type Section = {
  id: string;
  title: string;
  goal: string;
  kind: string;
  tasks: Task[];
};
export type Goal = {
  id: string;
  title: string;
  category: string;
  done: boolean;
};
export type Day = {
  goal: string;
  goals: Goal[];
  sections: Section[];
  skipped: string[];
};
export type Data = {
  version: 2;
  days: Record<string, Day>;
  templates: { id: string; name: string; day: Day }[];
  categories: string[];
  theme: "dark" | "light" | "system";
  language: Lang;
};
export const id = () => crypto.randomUUID();
export const key = (d: Date) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const dateOf = (s: string) => new Date(s + "T12:00:00");
export const offset = (s: string, n: number) => {
  const d = dateOf(s);
  d.setDate(d.getDate() + n);
  return key(d);
};
export const validDate = (s: unknown): s is string =>
  typeof s === "string" && /^\d{4}-\d\d-\d\d$/.test(s) && key(dateOf(s)) === s;
export const newDay = (): Day => ({
  goal: "",
  goals: [],
  sections: [],
  skipped: [],
});
export const defaults = (): Data => ({
  version: 2,
  days: {},
  templates: [],
  categories: [
    "Academic",
    "Physical activity",
    "Spiritual",
    "Personal projects",
    "Organisation",
    "Recovery",
    "Leisure",
  ],
  theme: "dark",
  language: "en",
});
export const task = (
  title: string,
  date: string,
  category = "Organisation",
): Task => ({
  id: id(),
  title,
  date,
  category,
  description: "",
  priority: "Normal",
  done: false,
  duration: "",
  time: "",
  notes: "",
  recurrence: "None",
});
export const stats = (day: Day) => {
  const tasks = day.sections.flatMap((s) => s.tasks),
    done = tasks.filter((t) => t.done).length;
  return {
    tasks,
    done,
    total: tasks.length,
    percent: tasks.length ? Math.round((done * 100) / tasks.length) : 0,
  };
};
export function copyDay(source: Day, date: string): Day {
  const day = structuredClone(source);
  day.skipped = [];
  day.goals.forEach((g) => {
    g.id = id();
    g.done = false;
  });
  day.sections.forEach((s) => {
    s.id = id();
    s.tasks.forEach((t) => {
      t.id = id();
      t.date = date;
      t.done = false;
      t.recurrence = "None";
      delete t.series;
    });
  });
  return day;
}
export function planned(data: Data, date: string): Day {
  const day = structuredClone(data.days[date] ?? newDay()),
    seen = new Set([
      ...day.skipped,
      ...stats(day).tasks.map((t) => t.series ?? t.id),
    ]);
  for (const [start, source] of Object.entries(data.days)) {
    if (start >= date) continue;
    for (const section of source.sections)
      for (const t of section.tasks) {
        if (t.series || t.recurrence === "None" || seen.has(t.id)) continue;
        const weekday = dateOf(date).getDay();
        if (
          (t.recurrence === "Weekdays" && (weekday === 0 || weekday === 6)) ||
          (t.recurrence === "Weekly" && dateOf(start).getDay() !== weekday)
        )
          continue;
        let target = day.sections.find((s) => s.title === section.title);
        if (!target) {
          target = { ...section, id: section.id + "-" + date, tasks: [] };
          day.sections.push(target);
        }
        target.tasks.push({
          ...t,
          id: t.id + "-" + date,
          series: t.id,
          date,
          recurrence: "None",
          done: false,
        });
        seen.add(t.id);
      }
  }
  return day;
}
export const STORAGE = "dayflow.workspace";
const obj = (x: unknown): x is Record<string, unknown> =>
  !!x && typeof x === "object" && !Array.isArray(x);
const strings = (x: unknown): x is string[] =>
  Array.isArray(x) && x.every((v) => typeof v === "string");
const fields = (x: Record<string, unknown>, names: string[]) =>
  names.every((k) => typeof x[k] === "string");
const list = (x: unknown, fn: (v: unknown) => boolean) =>
  Array.isArray(x) && x.every(fn);
const unique = (xs: { id: string }[]) =>
  new Set(xs.map((x) => x.id)).size === xs.length;
function validDay(x: unknown): x is Day {
  if (!obj(x) || typeof x.goal !== "string" || !strings(x.skipped))
    return false;
  if (
    !list(
      x.goals,
      (g) =>
        obj(g) &&
        fields(g, ["id", "title", "category"]) &&
        typeof g.done === "boolean",
    )
  )
    return false;
  if (
    !list(
      x.sections,
      (s) =>
        obj(s) &&
        fields(s, ["id", "title", "goal", "kind"]) &&
        list(
          s.tasks,
          (t) =>
            obj(t) &&
            fields(t, [
              "id",
              "title",
              "description",
              "category",
              "notes",
              "duration",
              "time",
            ]) &&
            typeof t.done === "boolean" &&
            validDate(t.date) &&
            ["Normal", "High", "Low"].includes(String(t.priority)) &&
            ["None", "Daily", "Weekdays", "Weekly"].includes(
              String(t.recurrence),
            ) &&
            (t.series === undefined || typeof t.series === "string"),
        ),
    )
  )
    return false;
  const d = x as unknown as Day;
  return unique(d.goals) && unique(d.sections) && unique(stats(d).tasks);
}
export function decode(raw: string): Data {
  const x = JSON.parse(raw);
  if (x?.version === 1 && obj(x.days)) {
    for (const day of [
      ...Object.values(x.days),
      ...(x.templates ?? []).map((t: { day: Day }) => t.day),
    ])
      if (obj(day)) day.skipped ??= [];
    x.version = 2;
  }
  if (
    x?.version !== 2 ||
    !obj(x.days) ||
    !Object.entries(x.days).every(
      ([k, v]) =>
        validDate(k) &&
        validDay(v) &&
        stats(v).tasks.every((t) => t.date === k),
    ) ||
    !strings(x.categories) ||
    !x.categories.length ||
    !["light", "dark", "system"].includes(x.theme) ||
    !["en", "fr"].includes(x.language) ||
    !list(
      x.templates,
      (t) => obj(t) && fields(t, ["id", "name"]) && validDay(t.day),
    ) ||
    !unique(x.templates)
  )
    throw Error("Invalid DayFlow backup.");
  return x as Data;
}
