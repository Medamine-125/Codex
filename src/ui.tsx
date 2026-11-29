import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Activity,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Flower2,
  GraduationCap,
  GripVertical,
  HelpCircle,
  House,
  Layers,
  Leaf,
  Moon,
  MoreHorizontal,
  Plus,
  Sun,
  Target,
  X,
} from "lucide-react";
import {
  dateOf,
  id,
  key,
  offset,
  type Data,
  type Day,
  type Section,
  type Task,
  planned,
  stats,
} from "./model";
export const Locale = createContext(false);
export function useText() {
  const fr = useContext(Locale);
  return (en: string, french: string) => (fr ? french : en);
}
export function IconButton({
  label,
  children,
  onClick,
  disabled = false,
}: {
  label: string;
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="iconbtn"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const t = useText();
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <article>
        <header>
          <h2>{title}</h2>
          <IconButton label={t("Close", "Fermer")} onClick={close}>
            <X />
          </IconButton>
        </header>
        {children}
      </article>
    </dialog>
  );
}
export function Field({
  name,
  children,
}: {
  name: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span>{name}</span>
      {children}
    </label>
  );
}
export function CategoryIcon({ kind }: { kind: string }) {
  const Icon =
    (
      {
        morning: Sun,
        learn: BookOpen,
        prep: Layers,
        school: GraduationCap,
        home: House,
        fitness: Activity,
        evening: Moon,
        night: Moon,
        spiritual: Flower2,
        leisure: Leaf,
        review: HelpCircle,
      } as Record<string, typeof Sun>
    )[kind] ?? Target;
  return (
    <span className={"cat " + kind}>
      <Icon size={18} />
    </span>
  );
}
export function Calendar({
  date,
  data,
  select,
  large = false,
}: {
  date: string;
  data: Data;
  select: (date: string) => void;
  large?: boolean;
}) {
  const t = useText(),
    locale = t("en-GB", "fr-FR"),
    [cursor, setCursor] = useState(date),
    [week, setWeek] = useState(false);
  useEffect(() => setCursor(date), [date]);
  const month = dateOf(cursor);
  month.setDate(1);
  const first = week ? cursor : key(month),
    start = offset(first, -(dateOf(first).getDay() + 6) % 7);
  const move = (n: number) => {
    if (week) setCursor(offset(cursor, n * 7));
    else {
      month.setMonth(month.getMonth() + n);
      setCursor(key(month));
    }
  };
  return (
    <div className={"calendar " + (large ? "large" : "")}>
      <header>
        <b>
          {dateOf(cursor).toLocaleDateString(locale, {
            month: "long",
            year: "numeric",
          })}
        </b>
        <div className="row">
          <IconButton
            label={t("Previous", "Précédent")}
            onClick={() => move(-1)}
          >
            <ChevronLeft />
          </IconButton>
          <IconButton label={t("Next", "Suivant")} onClick={() => move(1)}>
            <ChevronRight />
          </IconButton>
        </div>
      </header>
      {large && (
        <div className="actions">
          <button onClick={() => setWeek(!week)}>
            {week
              ? t("Month view", "Vue mensuelle")
              : t("Week view", "Vue hebdomadaire")}
          </button>
          <button
            onClick={() => {
              const now = key(new Date());
              setCursor(now);
              select(now);
            }}
          >
            {t("Today", "Aujourd’hui")}
          </button>
        </div>
      )}
      <div className="grid7">
        {Array.from({ length: 7 }, (_, i) => (
          <small key={i}>
            {dateOf(offset("2024-01-01", i)).toLocaleDateString(locale, {
              weekday: "narrow",
            })}
          </small>
        ))}
        {Array.from(
          {
            length: week
              ? 7
              : Math.ceil(
                  (((month.getDay() + 6) % 7) +
                    new Date(
                      month.getFullYear(),
                      month.getMonth() + 1,
                      0,
                    ).getDate()) /
                    7,
                ) * 7,
          },
          (_, i) => {
            const d = offset(start, i),
              st = stats(planned(data, d));
            return (
              <button
                key={d}
                aria-label={d}
                aria-pressed={d === date}
                className={[
                  d === date ? "selected" : "",
                  d === key(new Date()) ? "current" : "",
                  dateOf(d).getMonth() !== month.getMonth() ? "outside" : "",
                ].join(" ")}
                onClick={() => select(d)}
              >
                {dateOf(d).getDate()}
                {st.total > 0 && (
                  <i className={st.done === st.total ? "finished" : ""} />
                )}
                {large && st.total > 0 && (
                  <small>
                    {st.done}/{st.total}
                  </small>
                )}
              </button>
            );
          },
        )}
      </div>
    </div>
  );
}
export type Drop = { section: string; task?: string };
export function reorder(day: Day, from: Drop, to: Drop) {
  const a = day.sections.find((s) => s.id === from.section),
    b = day.sections.find((s) => s.id === to.section);
  if (!a || !b) return;
  if (!from.task) {
    if (a === b) return;
    const i = day.sections.indexOf(b);
    day.sections.splice(day.sections.indexOf(a), 1);
    day.sections.splice(i, 0, a);
    return;
  }
  const i = a.tasks.findIndex((t) => t.id === from.task);
  if (i < 0 || from.task === to.task) return;
  const j = to.task
    ? b.tasks.findIndex((t) => t.id === to.task)
    : b.tasks.length;
  const [item] = a.tasks.splice(i, 1);
  b.tasks.splice(j < 0 ? b.tasks.length : j, 0, item);
}
export function RoutineSection({
  s,
  index,
  toggle,
  edit,
  sectionEdit,
  add,
  drop,
}: {
  s: Section;
  index: number;
  toggle: (id: string) => void;
  edit: (t: Task) => void;
  sectionEdit: () => void;
  add: () => void;
  drop: (a: Drop, b: Drop) => void;
}) {
  const [collapsed, setCollapsed] = useState(false),
    t = useText(),
    done = s.tasks.filter((x) => x.done).length;
  const drag = (e: React.DragEvent, task?: string) => {
    e.stopPropagation();
    e.dataTransfer.setData(
      "application/dayflow",
      JSON.stringify({ section: s.id, task }),
    );
  };
  const receive = (e: React.DragEvent, task?: string) => {
    e.preventDefault();
    e.stopPropagation();
    const raw = e.dataTransfer.getData("application/dayflow");
    if (raw) {
      try {
        drop(JSON.parse(raw), { section: s.id, task });
      } catch {
        /* Ignore unrelated drag data. */
      }
    }
  };
  return (
    <section
      className="routine box"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => receive(e)}
    >
      <header>
        <span draggable onDragStart={(e) => drag(e)} className="grip">
          <GripVertical size={15} />
        </span>
        <CategoryIcon kind={s.kind} />
        <div className="grow">
          <small>
            {t("Section", "Section")} {String(index + 1).padStart(2, "0")}
          </small>
          <h3>{s.title}</h3>
        </div>
        <span className="counter">
          {done}/{s.tasks.length}
        </span>
        <IconButton
          label={t("Edit section", "Modifier la section")}
          onClick={sectionEdit}
        >
          <MoreHorizontal />
        </IconButton>
        <button
          className="iconbtn"
          aria-label={t("Toggle section", "Afficher ou masquer la section")}
          aria-expanded={!collapsed}
          onClick={() => setCollapsed(!collapsed)}
        >
          <ChevronDown style={{ rotate: collapsed ? "-90deg" : "" }} />
        </button>
      </header>
      <p>{s.goal}</p>
      <div className="track">
        <i
          style={{
            width: (s.tasks.length ? (done / s.tasks.length) * 100 : 0) + "%",
          }}
        />
      </div>
      {!collapsed && (
        <>
          <div>
            {s.tasks.map((task) => (
              <div
                key={task.id}
                className={"task " + (task.done ? "done" : "")}
                draggable
                onDragStart={(e) => drag(e, task.id)}
                onDrop={(e) => receive(e, task.id)}
              >
                <button
                  className="check"
                  aria-label={t("Toggle ", "Cocher ") + task.title}
                  aria-pressed={task.done}
                  onClick={() => toggle(task.id)}
                >
                  {task.done && <Check size={14} />}
                </button>
                <button className="tasktitle" onClick={() => edit(task)}>
                  {task.title}
                </button>
                {(task.time || task.duration) && (
                  <small>
                    <Clock3 size={12} />
                    {task.time || task.duration}
                  </small>
                )}
                <IconButton
                  label={t("Edit task", "Modifier la tâche")}
                  onClick={() => edit(task)}
                >
                  <MoreHorizontal />
                </IconButton>
              </div>
            ))}
          </div>
          <button className="textbtn" onClick={add}>
            <Plus size={15} />
            {t("Add task", "Ajouter une tâche")}
          </button>
        </>
      )}
    </section>
  );
}
export function makeSection(title: string): Section {
  return { id: id(), title, kind: "custom", goal: "", tasks: [] };
}
