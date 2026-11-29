import { useEffect, useState, type ReactNode } from "react";
import { motion, MotionConfig } from "motion/react";
import {
  Activity,
  ArrowDownToLine,
  ArrowRight,
  BookOpen,
  CalendarDays,
  ChartNoAxesColumn,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock3,
  Copy,
  Flag,
  History,
  Layers,
  LayoutDashboard,
  ListChecks,
  LockKeyhole,
  Menu,
  Pencil,
  Plus,
  RotateCcw,
  Settings2,
  Sparkles,
  Sun,
  Sunrise,
  Target,
  Trash2,
  Waves,
  X,
} from "lucide-react";
import {
  copyDay,
  dateOf,
  decode,
  defaults,
  id,
  key,
  offset,
  planned,
  stats,
  STORAGE,
  task,
  type Data,
  type Day,
  type Goal,
  type Section,
  type Task,
} from "./model";
import {
  Calendar,
  CategoryIcon,
  Dialog,
  Field,
  IconButton,
  Locale,
  makeSection,
  reorder,
  RoutineSection,
} from "./ui";
import { Generator, SectionForm, TaskForm, TextForm } from "./editors";
type Page =
  "Today" | "Planner" | "Goals" | "Templates" | "History" | "Settings";
const pages: Page[] = [
    "Today",
    "Planner",
    "Goals",
    "Templates",
    "History",
    "Settings",
  ],
  french = [
    "Aujourd’hui",
    "Planning",
    "Objectifs",
    "Modèles",
    "Historique",
    "Réglages",
  ],
  icons = [LayoutDashboard, CalendarDays, Target, Layers, History, Settings2];
const route = (): Page =>
  pages.find((p) => p.toLowerCase() === location.hash.slice(2)) ?? "Today";
function download(raw: string, name: string) {
  const url = URL.createObjectURL(
    new Blob([raw], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
export default function App() {
  const [data, setData] = useState<Data>(() => {
    const raw = localStorage.getItem(STORAGE);
    return raw ? decode(raw) : defaults();
  });
  const [page, setPage] = useState<Page>(route),
    [now, clock] = useState(new Date()),
    [date, select] = useState(key(new Date())),
    [follow, setFollow] = useState(true),
    [mobile, menu] = useState(false);
  const [modal, setModal] = useState<{ title: string; body: ReactNode } | null>(
      null,
    ),
    [toast, notify] = useState(""),
    [undo, setUndo] = useState<null | (() => void)>(null),
    [quick, setQuick] = useState("");
  const fr = data.language === "fr",
    t = (en: string, frText: string) => (fr ? frText : en),
    locale = t("en-GB", "fr-FR"),
    today = key(now),
    day = planned(data, date),
    st = stats(day),
    label = (p: Page) => (fr ? french[pages.indexOf(p)] : p);
  const fullDate = (
    d: string,
    options: Intl.DateTimeFormatOptions = {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    },
  ) => dateOf(d).toLocaleDateString(locale, options);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE, JSON.stringify(data));
    } catch {
      notify(
        t(
          "Storage is full or unavailable. Export a backup.",
          "Stockage indisponible ou plein. Exportez une sauvegarde.",
        ),
      );
    }
    document.documentElement.dataset.theme = data.theme;
    document.documentElement.lang = data.language;
  }, [data]);
  useEffect(() => {
    const timer = setInterval(
        () =>
          clock((prev) => {
            const n = new Date();
            return n.getMinutes() === prev.getMinutes() && key(n) === key(prev)
              ? prev
              : n;
          }),
        1000,
      ),
      nav = () => {
        setPage(route());
        menu(false);
        setModal(null);
      };
    window.addEventListener("hashchange", nav);
    return () => {
      clearInterval(timer);
      window.removeEventListener("hashchange", nav);
    };
  }, []);
  useEffect(() => {
    if (follow) select(today);
  }, [follow, today]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => notify(""), 6500);
    return () => clearTimeout(timer);
  }, [toast]);
  const pick = (d: string) => {
    select(d);
    setFollow(d === today);
  };
  const go = (p: Page) => {
    location.hash = "/" + p.toLowerCase();
    setPage(p);
    menu(false);
  };
  const open = (title: string, body: ReactNode) => {
      menu(false);
      setModal({ title, body });
    },
    close = () => setModal(null);
  const update = (fn: (x: Data) => void) => {
    setUndo(null);
    setData((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
  };
  const changeDay = (fn: (d: Day) => void, when = date) =>
    update((x) => {
      const d = planned(x, when);
      fn(d);
      x.days[when] = d;
    });
  const confirmed = (title: string, message: string, action: () => void) =>
    open(
      title,
      <>
        <p>{message}</p>
        <div className="actions">
          <button onClick={close}>{t("Cancel", "Annuler")}</button>
          <button
            className="primary"
            onClick={() => {
              action();
              close();
            }}
          >
            {t("Confirm", "Confirmer")}
          </button>
        </div>
      </>,
    );
  const del = (name: string, action: () => void) =>
    confirmed(
      name,
      t(
        "Remove this item from your workspace?",
        "Supprimer cet élément de votre espace ?",
      ),
      () => {
        const before = data;
        action();
        setUndo(() => () => {
          setData(before);
          setUndo(null);
          notify("");
        });
        notify(t("Item removed.", "Élément supprimé."));
      },
    );
  const textEdit = (
    title: string,
    value: string,
    save: (v: string, c: string) => void,
    choices?: string[],
    cat?: string,
  ) =>
    open(
      title,
      <TextForm
        label={title}
        initial={value}
        choices={choices}
        category={cat}
        save={(v, c) => {
          save(v, c);
          close();
        }}
      />,
    );
  const generator = (sample = false) =>
    open(
      t("Routine studio", "Studio de routines"),
      <Generator
        date={date}
        fr={fr}
        categories={data.categories}
        initialSample={sample}
        save={(sections) => {
          changeDay((d) => d.sections.push(...sections));
          close();
          go("Today");
          notify(
            t("Routine added to your day.", "Routine ajoutée à votre journée."),
          );
        }}
      />,
    );
  const defaultName = t("My tasks", "Mes tâches");
  const addTo = (
    d: Day,
    v: Task,
    sid: string,
    title = defaultName,
    pos = Infinity,
  ) => {
    let s =
      d.sections.find((s) => s.id === sid) ??
      d.sections.find((s) => s.title === title);
    if (!s) {
      s = makeSection(title);
      d.sections.push(s);
    }
    s.tasks.splice(Math.min(pos, s.tasks.length), 0, v);
  };
  const editTask = (s?: Section, old?: Task) => {
    const v = old ?? task("", date, data.categories[0]),
      sid = s?.id ?? day.sections[0]?.id ?? "";
    const detach = (d: Day) => {
      if (!old) return;
      const src = d.sections.find((x) => x.id === sid);
      if (src) src.tasks = src.tasks.filter((a) => a.id !== old.id);
      if (old.series) d.skipped.push(old.series);
    };
    open(
      old
        ? t("Edit task", "Modifier la tâche")
        : t("New task", "Nouvelle tâche"),
      <TaskForm
        initial={v}
        section={sid}
        sections={day.sections}
        categories={data.categories}
        index={
          old
            ? s!.tasks.findIndex((x) => x.id === old.id)
            : (s?.tasks.length ?? 0)
        }
        remove={
          old
            ? () =>
                del(t("Delete task", "Supprimer la tâche"), () =>
                  changeDay(detach),
                )
            : undefined
        }
        duplicate={
          old
            ? () => {
                changeDay((d) => {
                  addTo(
                    d,
                    {
                      ...old,
                      id: id(),
                      series: undefined,
                      recurrence: "None",
                      done: false,
                    },
                    sid,
                    s!.title,
                  );
                });
                close();
              }
            : undefined
        }
        save={(item, dest, pos) => {
          update((x) => {
            const source = planned(x, date);
            detach(source);
            x.days[date] = source;
            const target = item.date === date ? source : planned(x, item.date);
            if (
              item.series &&
              (item.recurrence !== "None" || item.date !== date)
            )
              delete item.series;
            addTo(
              target,
              item,
              dest,
              day.sections.find((z) => z.id === dest)?.title,
              pos,
            );
            x.days[item.date] = target;
          });
          close();
        }}
      />,
    );
  };
  const editSection = (s: Section, i: number) =>
    open(
      t("Edit section", "Modifier la section"),
      <SectionForm
        s={s}
        index={i}
        count={day.sections.length}
        save={(val, pos) => {
          changeDay((d) => {
            d.sections.splice(i, 1);
            d.sections.splice(pos, 0, val);
          });
          close();
        }}
        remove={() =>
          del(
            t("Delete section and tasks", "Supprimer la section et ses tâches"),
            () =>
              changeDay((d) => {
                d.skipped.push(
                  ...s.tasks.flatMap((t) => (t.series ? [t.series] : [])),
                );
                d.sections.splice(i, 1);
              }),
          )
        }
      />,
    );
  const mainGoal = () =>
    textEdit(t("Main daily goal", "Objectif principal"), day.goal, (v) =>
      changeDay((d) => {
        d.goal = v;
      }),
    );
  const editGoal = (g?: Goal) =>
    textEdit(
      t("Daily goal", "Objectif du jour"),
      g?.title ?? "",
      (v, category) =>
        changeDay((d) => {
          const existing = d.goals.find((x) => x.id === g?.id);
          if (existing) Object.assign(existing, { title: v, category });
          else d.goals.push({ id: id(), title: v, category, done: false });
        }),
      data.categories,
      g?.category,
    );
  const saveTemplate = () =>
    textEdit(t("Template name", "Nom du modèle"), "", (name) => {
      update((x) =>
        x.templates.push({ id: id(), name, day: structuredClone(day) }),
      );
      notify(t("Template saved.", "Modèle enregistré."));
    });
  const apply = (source: Day, target: string) => {
    const run = () => {
      update((x) => {
        const copy = copyDay(source, target),
          old = planned(x, target);
        copy.skipped = [
          ...new Set([
            ...old.skipped,
            ...stats(old).tasks.flatMap((t) => (t.series ? [t.series] : [])),
          ]),
        ];
        x.days[target] = copy;
      });
      pick(target);
      go("Today");
    };
    if (stats(planned(data, target)).total || data.days[target])
      confirmed(
        t("Replace this day?", "Remplacer cette journée ?"),
        fullDate(target),
        run,
      );
    else run();
  };
  const sections = day.sections.map((s, index) => (
    <RoutineSection
      key={s.id}
      s={s}
      index={index}
      sectionEdit={() => editSection(s, index)}
      toggle={(tid) =>
        changeDay((d) => {
          const item = d.sections
            .find((x) => x.id === s.id)!
            .tasks.find((x) => x.id === tid)!;
          item.done = !item.done;
        })
      }
      edit={(v) => editTask(s, v)}
      add={() => editTask(s)}
      drop={(a, b) => changeDay((d) => reorder(d, a, b))}
    />
  ));
  const dateNav = (
    <div className="datenav">
      <IconButton
        label={t("Previous day", "Jour précédent")}
        onClick={() => pick(offset(date, -1))}
      >
        <ChevronLeft />
      </IconButton>
      <span>
        {date === today
          ? t("Today", "Aujourd’hui")
          : date === offset(today, 1)
            ? t("Tomorrow", "Demain")
            : fullDate(date, { day: "numeric", month: "short" })}
      </span>
      <IconButton
        label={t("Next day", "Jour suivant")}
        onClick={() => pick(offset(date, 1))}
      >
        <ChevronRight />
      </IconButton>
    </div>
  );
  const greeting =
    now.getHours() < 12
      ? t("Good morning", "Bonjour")
      : now.getHours() < 18
        ? t("Good afternoon", "Bon après-midi")
        : t("Good evening", "Bonsoir");
  const goalCard = (
    <div className="goalbody">
      <span className="goalicon">
        <Flag size={17} />
      </span>
      <div className="grow">
        <small>{t("MAIN GOAL", "OBJECTIF PRINCIPAL")}</small>
        <button className="plain" onClick={mainGoal}>
          {day.goal || t("Set your daily focus", "Définir votre priorité")}
        </button>
      </div>
      <IconButton
        label={t("Edit main goal", "Modifier la priorité")}
        onClick={mainGoal}
      >
        <Pencil />
      </IconButton>
    </div>
  );
  const empty = (
    <div className="welcome box">
      <span className="welcomeicon">
        <ListChecks size={24} />
      </span>
      <h3>{t("Your routine starts here", "Votre routine commence ici")}</h3>
      <p>
        {t(
          "Build a routine from your own words, or explore a sample day.",
          "Créez une routine avec vos mots ou explorez une journée type.",
        )}
      </p>
      <button onClick={() => generator(true)}>
        <BookOpen size={15} />
        {t("Explore sample routine", "Explorer un exemple")}
        <ArrowRight size={14} />
      </button>
    </div>
  );
  const goalsList = day.goals.map((g) => (
    <div className="listitem" key={g.id}>
      <button
        className={"check " + (g.done ? "on" : "")}
        aria-label={t("Toggle goal", "Cocher l’objectif") + " " + g.title}
        onClick={() =>
          changeDay((d) => {
            const it = d.goals.find((x) => x.id === g.id)!;
            it.done = !it.done;
          })
        }
      >
        {g.done && <Check size={14} />}
      </button>
      <button className="plain grow" onClick={() => editGoal(g)}>
        {g.title}
        <small>{g.category}</small>
      </button>
      <IconButton
        label={t("Delete goal", "Supprimer l’objectif")}
        onClick={() =>
          del(t("Delete goal", "Supprimer l’objectif"), () =>
            changeDay((d) => {
              d.goals = d.goals.filter((x) => x.id !== g.id);
            }),
          )
        }
      >
        <Trash2 />
      </IconButton>
    </div>
  ));
  const weekStart = offset(date, -(dateOf(date).getDay() + 6) % 7);
  const weekStrip = (
    <div className="weekstrip">
      {Array.from({ length: 7 }, (_, i) => {
        const d = offset(weekStart, i),
          v = stats(planned(data, d));
        return (
          <button
            key={d}
            className={d === date ? "active" : ""}
            title={fullDate(d) + " · " + v.done + "/" + v.total}
            onClick={() => pick(d)}
          >
            <small>{fullDate(d, { weekday: "narrow" })}</small>
            <b>{dateOf(d).getDate()}</b>
            <i className={v.total ? "has" : ""} />
          </button>
        );
      })}
    </div>
  );
  const nav = (p: Page) => {
    const I = icons[pages.indexOf(p)];
    return (
      <a
        key={p}
        href={"#/" + p.toLowerCase()}
        aria-current={p === page ? "page" : undefined}
        className={"navitem " + (page === p ? "active" : "")}
        onClick={() => {
          menu(false);
          if (p === "Today") pick(today);
        }}
      >
        <I size={18} />
        {label(p)}
        {page === p && <i />}
      </a>
    );
  };
  const newSection = () =>
    open(
      t("New section", "Nouvelle section"),
      <TextForm
        label={t("Section name", "Nom de section")}
        save={(name) => {
          changeDay((d) => {
            const s = makeSection(name);
            s.goal = t("Focus on this goal.", "Avancer sur cet objectif.");
            d.sections.push(s);
          });
          close();
        }}
      />,
    );
  const routineHead = (
    <header className="blockhead">
      <h2>
        {t("My routine", "Ma routine")}{" "}
        <span className="pill">{day.sections.length}</span>
      </h2>
      <div className="row">
        {day.sections.length > 0 && (
          <IconButton
            label={t("New section", "Nouvelle section")}
            onClick={newSection}
          >
            <Layers />
          </IconButton>
        )}
        <button className="subtle" onClick={() => editTask()}>
          <Plus size={14} />
          {t("Add task", "Ajouter une tâche")}
        </button>
      </div>
    </header>
  );
  const relabel = (old: string, to: string, remove = false) =>
    update((x) => {
      x.categories = remove
        ? x.categories.filter((c) => c !== old)
        : x.categories.map((c) => (c === old ? to : c));
      for (const d of [
        ...Object.values(x.days),
        ...x.templates.map((v) => v.day),
      ]) {
        for (const g of d.goals) if (g.category === old) g.category = to;
        for (const s of d.sections) {
          if (s.kind === "custom" && s.title === old) s.title = to;
          for (const v of s.tasks) if (v.category === old) v.category = to;
        }
      }
    });
  return (
    <Locale.Provider value={fr}>
      <MotionConfig reducedMotion="user">
        <div className="app">
          {mobile && (
            <button
              className="scrim"
              aria-label={t("Close navigation", "Fermer la navigation")}
              onClick={() => menu(false)}
            />
          )}
          <aside className={"sidebar " + (mobile ? "show" : "")}>
            <div className="brand">
              <span>
                <Waves size={23} />
              </span>
              DayFlow
            </div>
            <div className="navgroup">
              <small>{t("WORKSPACE", "ESPACE PERSONNEL")}</small>
              {pages.slice(0, 5).map(nav)}
            </div>
            <div className="navgroup shortcut">
              <small>{t("QUICK ACTIONS", "ACTIONS RAPIDES")}</small>
              <button onClick={() => editTask()}>
                <Plus />
                {t("New task", "Nouvelle tâche")}
              </button>
              <button onClick={() => generator()}>
                <Sparkles />
                {t("Routine studio", "Studio de routines")}
              </button>
            </div>
            <div className="sidefoot">
              {nav("Settings")}
              <div className="local">
                <span>
                  <LockKeyhole size={15} />
                </span>
                <div>
                  {t("Local workspace", "Espace local")}
                  <small>
                    <i />
                    {t("Private on this device", "Privé sur cet appareil")}
                  </small>
                </div>
              </div>
            </div>
          </aside>
          <main>
            <div className="topbar">
              <div className="crumb">
                <button
                  className="mobilebtn"
                  aria-label="Menu"
                  onClick={() => menu(!mobile)}
                >
                  <Menu size={18} />
                </button>
                <Layers size={15} />
                {t("Workspace", "Espace personnel")}
                <ChevronRight size={12} />
                <strong>{label(page)}</strong>
              </div>
              <span className="clock">
                <Clock3 size={14} />
                {now.toLocaleTimeString(locale, {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
            <motion.div
              className="content"
              key={page}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.18 }}
            >
              <header className="pagehead">
                <div>
                  <div className="dateline">
                    <span className="datebar" />
                    {fullDate(date)}
                  </div>
                  <h1>
                    {page === "Today"
                      ? date === today
                        ? greeting
                        : t("Daily workspace", "Ma journée")
                      : label(page)}
                    {page === "Today" && (
                      <Sunrise className="greeticon" size={29} />
                    )}
                  </h1>
                </div>
                {dateNav}
              </header>
              {page === "Today" ? (
                <div className="dashboard">
                  <div className="maincol">
                    <section className="studio">
                      <div className="land" />
                      <div className="studioinner">
                        <div className="eyebrow">
                          <Sparkles size={13} />
                          {t("ROUTINE STUDIO", "STUDIO DE ROUTINES")}
                        </div>
                        <h2>
                          {t("Shape your day.", "Dessinez votre journée.")}
                        </h2>
                        <p>
                          {t(
                            "Turn a few words into a purposeful daily routine.",
                            "Quelques mots suffisent pour organiser votre journée.",
                          )}
                        </p>
                        <button
                          className="lavender"
                          onClick={() => generator()}
                        >
                          <Sparkles size={15} />
                          {t("Generate routine", "Générer une routine")}
                          <ArrowRight size={15} />
                        </button>
                      </div>
                    </section>
                    <div className="metrics">
                      {[
                        [
                          Activity,
                          t("Daily progress", "Progression"),
                          st.percent + "%",
                          "lav",
                        ],
                        [
                          CircleCheck,
                          t("Completed", "Terminées"),
                          String(st.done),
                          "mint",
                        ],
                        [
                          Clock3,
                          t("Remaining", "Restantes"),
                          String(st.total - st.done),
                          "gold",
                        ],
                      ].map(([Icon, name, value, color]) => {
                        const I = Icon as typeof Sun;
                        return (
                          <div
                            className={"metric box " + color}
                            key={String(name)}
                          >
                            <div>
                              <span className="metricicon">
                                <I size={15} />
                              </span>
                              <small>{String(name)}</small>
                            </div>
                            <strong>{String(value)}</strong>
                            {color === "lav" && (
                              <div className="track">
                                <i style={{ width: st.percent + "%" }} />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    {routineHead}
                    {sections.length ? sections : empty}
                    <form
                      className="quick box"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (quick.trim()) {
                          changeDay((d) =>
                            addTo(
                              d,
                              task(quick.trim(), date, data.categories[0]),
                              d.sections[0]?.id ?? "",
                            ),
                          );
                          setQuick("");
                        }
                      }}
                    >
                      <Plus size={17} />
                      <input
                        aria-label={t("Quick task", "Tâche rapide")}
                        placeholder={t(
                          "Quick add a task…",
                          "Ajouter une tâche rapide…",
                        )}
                        value={quick}
                        onChange={(e) => setQuick(e.target.value)}
                      />
                      <button
                        type="submit"
                        disabled={!quick.trim()}
                        aria-label={t(
                          "Add quick task",
                          "Ajouter la tâche rapide",
                        )}
                      >
                        ↵
                      </button>
                    </form>
                  </div>
                  <aside className="rail">
                    <section className="box railcard">
                      <header>
                        <h3>
                          <CalendarDays />
                          {t("Calendar", "Calendrier")}
                        </h3>
                        <button
                          className="iconbtn"
                          aria-label={t("Open planner", "Ouvrir le planning")}
                          onClick={() => go("Planner")}
                        >
                          <ArrowRight />
                        </button>
                      </header>
                      <Calendar date={date} data={data} select={pick} />
                    </section>
                    <section className="box railcard">
                      <header>
                        <h3>
                          <Target />
                          {t("Daily focus", "Priorité du jour")}
                        </h3>
                      </header>
                      {goalCard}
                      {goalsList.length > 0 && (
                        <button className="textbtn" onClick={() => go("Goals")}>
                          {day.goals.filter((g) => g.done).length}/
                          {day.goals.length} {label("Goals")}{" "}
                          <ArrowRight size={13} />
                        </button>
                      )}
                    </section>
                    <section className="box railcard">
                      <header>
                        <h3>
                          <Clock3 />
                          {t("Up next", "À suivre")}
                        </h3>
                      </header>
                      {st.tasks
                        .filter((t) => !t.done)
                        .slice(0, 3)
                        .map((v) => (
                          <button
                            className="upnext"
                            key={v.id}
                            onClick={() =>
                              editTask(
                                day.sections.find((s) =>
                                  s.tasks.some((x) => x.id === v.id),
                                ),
                                v,
                              )
                            }
                          >
                            <i />
                            {v.title}
                          </button>
                        ))}
                      {!st.tasks.some((x) => !x.done) && (
                        <p>
                          {st.total
                            ? t(
                                "All tasks complete.",
                                "Toutes les tâches sont terminées.",
                              )
                            : t(
                                "Your upcoming tasks will appear here.",
                                "Vos prochaines tâches apparaîtront ici.",
                              )}
                        </p>
                      )}
                    </section>
                    <section className="box railcard">
                      <header>
                        <h3>
                          <ChartNoAxesColumn />
                          {t("This week", "Cette semaine")}
                        </h3>
                      </header>
                      {weekStrip}
                    </section>
                  </aside>
                </div>
              ) : page === "Planner" ? (
                <div className="stack">
                  <section className="box pad">
                    <Calendar large date={date} data={data} select={pick} />
                  </section>
                  <header className="blockhead">
                    <h2>{fullDate(date, { day: "numeric", month: "long" })}</h2>
                    <button onClick={() => generator()}>
                      <Sparkles size={15} />
                      {t("Generate routine", "Générer une routine")}
                    </button>
                  </header>
                  {sections.length ? sections : empty}
                  <div className="actions">
                    <button onClick={() => pick(today)}>
                      {t("Today", "Aujourd’hui")}
                    </button>
                    <button onClick={() => pick(offset(today, 1))}>
                      {t("Tomorrow", "Demain")}
                    </button>
                    <button onClick={() => editTask()}>
                      <Plus size={15} />
                      {t("Add task", "Ajouter une tâche")}
                    </button>
                  </div>
                </div>
              ) : page === "Goals" ? (
                <div className="stack">
                  <section className="box pad">{goalCard}</section>
                  <section className="box pad">
                    <header>
                      <h2>{t("Daily goals", "Objectifs du jour")}</h2>
                      <button onClick={() => editGoal()}>
                        <Plus size={15} />
                        {t("Add goal", "Ajouter un objectif")}
                      </button>
                    </header>
                    {goalsList.length ? (
                      goalsList
                    ) : (
                      <p>
                        {t(
                          "Choose something you want to work toward today.",
                          "Choisissez un objectif qui compte pour vous aujourd’hui.",
                        )}
                      </p>
                    )}
                  </section>
                  <section className="box pad">
                    <header>
                      <h2>{t("Categories", "Catégories")}</h2>
                      <button
                        onClick={() =>
                          textEdit(
                            t("New category", "Nouvelle catégorie"),
                            "",
                            (v) => {
                              if (!data.categories.includes(v))
                                update((x) => x.categories.push(v));
                            },
                          )
                        }
                      >
                        <Plus size={15} />
                        {t("Add", "Ajouter")}
                      </button>
                    </header>
                    {data.categories.map((c) => (
                      <div className="listitem" key={c}>
                        <span className="grow">{c}</span>
                        <IconButton
                          label={t("Rename ", "Renommer ") + c}
                          onClick={() =>
                            textEdit(
                              t("Rename category", "Renommer la catégorie"),
                              c,
                              (v) => {
                                if (!data.categories.includes(v)) relabel(c, v);
                              },
                            )
                          }
                        >
                          <Pencil />
                        </IconButton>
                        <IconButton
                          disabled={data.categories.length === 1}
                          label={t("Delete ", "Supprimer ") + c}
                          onClick={() =>
                            del(
                              t("Remove category", "Supprimer la catégorie"),
                              () =>
                                relabel(
                                  c,
                                  data.categories.find((z) => z !== c)!,
                                  true,
                                ),
                            )
                          }
                        >
                          <Trash2 />
                        </IconButton>
                      </div>
                    ))}
                  </section>
                </div>
              ) : page === "Templates" ? (
                <div className="stack">
                  <section className="box pad">
                    <header>
                      <h2>{t("Routine templates", "Modèles de routine")}</h2>
                      <button
                        onClick={saveTemplate}
                        disabled={
                          !day.sections.length && !day.goal && !day.goals.length
                        }
                      >
                        <Plus size={15} />
                        {t("Save selected day", "Enregistrer la journée")}
                      </button>
                    </header>
                    <p>
                      {t(
                        "Save a planned day to reuse its tasks and goals on another date.",
                        "Enregistrez une journée pour réutiliser ses tâches et objectifs à une autre date.",
                      )}
                    </p>
                    {data.templates.map((v) => (
                      <div className="listitem" key={v.id}>
                        <Layers size={18} />
                        <div className="grow">
                          {v.name}
                          <small>
                            {stats(v.day).total} {t("tasks", "tâches")}
                          </small>
                        </div>
                        <button onClick={() => apply(v.day, date)}>
                          {t("Apply", "Appliquer")}
                        </button>
                        <IconButton
                          label={t("Remove template", "Supprimer le modèle")}
                          onClick={() =>
                            del(
                              t("Delete template", "Supprimer le modèle"),
                              () =>
                                update((x) => {
                                  x.templates = x.templates.filter(
                                    (a) => a.id !== v.id,
                                  );
                                }),
                            )
                          }
                        >
                          <Trash2 />
                        </IconButton>
                      </div>
                    ))}
                  </section>
                  <section className="box pad">
                    <h2>{t("Copy a routine", "Copier une routine")}</h2>
                    <div className="actions">
                      <button
                        disabled={
                          !data.days[offset(date, -1)] &&
                          !stats(planned(data, offset(date, -1))).total
                        }
                        onClick={() =>
                          apply(planned(data, offset(date, -1)), date)
                        }
                      >
                        <Copy size={15} />
                        {t("Copy previous day", "Copier la veille")}
                      </button>
                      <button
                        disabled={!st.total && !day.goal && !day.goals.length}
                        onClick={() => apply(day, offset(date, 1))}
                      >
                        {t("Duplicate to next day", "Dupliquer au lendemain")}
                        <ArrowRight size={15} />
                      </button>
                    </div>
                  </section>
                </div>
              ) : page === "History" ? (
                <section className="box pad">
                  <h2>{t("Previous days", "Journées précédentes")}</h2>
                  {Object.keys(data.days).filter((d) => d < today).length ? (
                    Object.keys(data.days)
                      .filter((d) => d < today)
                      .sort()
                      .reverse()
                      .map((d) => {
                        const v = stats(planned(data, d));
                        return (
                          <button
                            className="historyrow"
                            key={d}
                            onClick={() => {
                              pick(d);
                              go("Today");
                            }}
                          >
                            <CalendarDays size={17} />
                            <span className="grow">{fullDate(d)}</span>
                            {v.done}/{v.total}
                            <ChevronRight size={15} />
                          </button>
                        );
                      })
                  ) : (
                    <p>
                      {t(
                        "Your saved days will appear here as they pass.",
                        "Vos journées enregistrées apparaîtront ici une fois passées.",
                      )}
                    </p>
                  )}
                </section>
              ) : (
                <div className="stack">
                  <section className="box pad">
                    <h2>{t("Preferences", "Préférences")}</h2>
                    <Field name={t("Appearance", "Apparence")}>
                      <select
                        value={data.theme}
                        onChange={(e) =>
                          update((x) => {
                            x.theme = e.target.value as Data["theme"];
                          })
                        }
                      >
                        {["dark", "light", "system"].map((v, i) => (
                          <option value={v} key={v}>
                            {
                              [
                                t("Dark", "Sombre"),
                                t("Light", "Clair"),
                                t("System", "Système"),
                              ][i]
                            }
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field name={t("Language", "Langue")}>
                      <select
                        value={data.language}
                        onChange={(e) =>
                          update((x) => {
                            x.language = e.target.value as Data["language"];
                          })
                        }
                      >
                        <option value="en">English</option>
                        <option value="fr">Français</option>
                      </select>
                    </Field>
                  </section>
                  <section className="box pad">
                    <h2>
                      {t(
                        "Local data & backups",
                        "Données locales et sauvegardes",
                      )}
                    </h2>
                    <p>
                      {t(
                        "Your routines stay in this browser. Export a backup to keep a copy or move to another device.",
                        "Vos routines restent dans ce navigateur. Exportez une sauvegarde pour en conserver une copie ou changer d’appareil.",
                      )}
                    </p>
                    <div className="actions">
                      <button
                        onClick={() =>
                          download(
                            JSON.stringify(data, null, 2),
                            "dayflow-" + today + ".json",
                          )
                        }
                      >
                        <ArrowDownToLine size={15} />
                        {t("Export backup", "Exporter")}
                      </button>
                      <label className="filebutton">
                        {t("Import backup", "Importer")}
                        <input
                          type="file"
                          accept=".json,application/json"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            e.target.value = "";
                            if (!f) return;
                            try {
                              const next = decode(await f.text());
                              confirmed(
                                t(
                                  "Restore backup?",
                                  "Restaurer la sauvegarde ?",
                                ),
                                t(
                                  "This replaces all data on this device.",
                                  "Cette action remplace vos données sur cet appareil.",
                                ),
                                () => {
                                  setData(next);
                                  setUndo(null);
                                },
                              );
                            } catch {
                              notify(
                                t(
                                  "Invalid DayFlow backup.",
                                  "Sauvegarde DayFlow invalide.",
                                ),
                              );
                            }
                          }}
                        />
                      </label>
                      <button
                        onClick={() =>
                          confirmed(
                            t("Clear workspace?", "Effacer votre espace ?"),
                            t(
                              "All local routines, templates and preferences will be erased.",
                              "Toutes les routines, modèles et préférences seront effacés.",
                            ),
                            () => {
                              setData(defaults());
                              setUndo(null);
                            },
                          )
                        }
                      >
                        <Trash2 size={14} />
                        {t("Clear data", "Effacer")}
                      </button>
                    </div>
                  </section>
                </div>
              )}
            </motion.div>
          </main>
          <nav className="bottom">
            {pages.slice(0, 3).map(nav)}
            <button onClick={() => menu(!mobile)}>
              <Menu size={18} />
              {t("More", "Plus")}
            </button>
          </nav>
        </div>
        {modal && (
          <Dialog title={modal.title} close={close}>
            {modal.body}
          </Dialog>
        )}
        {toast && (
          <div className="toast" role="status">
            {toast}
            {undo && (
              <button onClick={undo}>
                <RotateCcw size={14} />
                {t("Undo", "Annuler")}
              </button>
            )}
            <IconButton
              label={t("Dismiss", "Fermer")}
              onClick={() => notify("")}
            >
              <X />
            </IconButton>
          </div>
        )}
      </MotionConfig>
    </Locale.Provider>
  );
}
