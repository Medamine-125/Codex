import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, Plus, Sparkles, Trash2 } from "lucide-react";
import { type Task, type Section, validDate } from "./model";
import { parse, sample } from "./parser";
import { CategoryIcon, Field, IconButton, makeSection, useText } from "./ui";
export function Generator({
  date,
  fr,
  categories,
  initialSample,
  save,
}: {
  date: string;
  fr: boolean;
  categories: string[];
  initialSample: boolean;
  save: (s: Section[]) => void;
}) {
  const t = useText(),
    lang = fr ? "fr" : "en",
    [input, setInput] = useState(initialSample ? sample[lang] : ""),
    [sections, setSections] = useState<Section[] | null>(null),
    [error, setError] = useState("");
  const change = (fn: (s: Section[]) => void) =>
    setSections((prev) => {
      const next = structuredClone(prev!);
      fn(next);
      return next;
    });
  if (!sections)
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const result = parse(input, date, lang, categories);
          if (result.length) setSections(result);
          else
            setError(
              t("Enter at least one task.", "Saisissez au moins une tâche."),
            );
        }}
      >
        <p>
          {t(
            "Describe your day in English or French. Include times only where they matter to you.",
            "Décrivez votre journée en français ou en anglais. Indiquez les horaires qui vous importent.",
          )}
        </p>
        <Field name={t("Your routine", "Votre routine")}>
          <textarea
            autoFocus
            required
            rows={7}
            value={input}
            maxLength={18000}
            onChange={(e) => setInput(e.target.value)}
            placeholder={sample[lang]}
          />
        </Field>
        <div className="actions">
          <button type="button" onClick={() => setInput(sample[lang])}>
            {t("Use sample", "Utiliser un exemple")}
          </button>
          <button className="primary" type="submit">
            <Sparkles size={16} />
            {t("Preview routine", "Aperçu de la routine")}
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
      </form>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const kept = sections.filter((s) => s.tasks.length);
        if (kept.length) save(kept);
      }}
    >
      <p>
        {t(
          "Review the sections and move tasks before adding them to your day.",
          "Vérifiez les sections et déplacez les tâches avant de les ajouter à votre journée.",
        )}
      </p>
      {sections.map((s, i) => (
        <fieldset key={s.id}>
          <legend>
            <CategoryIcon kind={s.kind} />
            {i + 1}
          </legend>
          <Field name={t("Section name", "Nom de section")}>
            <input
              required
              value={s.title}
              onChange={(e) =>
                change((all) => {
                  all[i].title = e.target.value;
                })
              }
            />
          </Field>
          <Field name={t("Objective", "Objectif")}>
            <input
              required
              value={s.goal}
              onChange={(e) =>
                change((all) => {
                  all[i].goal = e.target.value;
                })
              }
            />
          </Field>
          {s.tasks.map((item, j) => (
            <div className="previewtask" key={item.id}>
              <input
                required
                aria-label={t("Task title", "Titre de tâche")}
                value={item.title}
                onChange={(e) =>
                  change((all) => {
                    all[i].tasks[j].title = e.target.value;
                  })
                }
              />
              <select
                aria-label={t("Move to section", "Déplacer vers la section")}
                value={s.id}
                onChange={(e) =>
                  change((all) => {
                    const moved = all[i].tasks.splice(j, 1)[0];
                    const dest = all.find((x) => x.id === e.target.value)!;
                    moved.category = dest.tasks[0]?.category ?? dest.title;
                    dest.tasks.push(moved);
                  })
                }
              >
                {sections.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.title}
                  </option>
                ))}
              </select>
              <IconButton
                label={t("Remove from preview", "Retirer de l’aperçu")}
                onClick={() =>
                  change((all) => {
                    all[i].tasks.splice(j, 1);
                  })
                }
              >
                <Trash2 />
              </IconButton>
            </div>
          ))}
        </fieldset>
      ))}
      <button
        type="button"
        onClick={() =>
          change((all) =>
            all.push({
              ...makeSection(t("New section", "Nouvelle section")),
              goal: t("Focus on this goal.", "Avancer sur cet objectif."),
            }),
          )
        }
      >
        <Plus size={14} />
        {t("New section", "Nouvelle section")}
      </button>
      <div className="actions">
        <button type="button" onClick={() => setSections(null)}>
          {t("Back to text", "Revenir au texte")}
        </button>
        <button
          className="primary"
          disabled={!sections.some((s) => s.tasks.length)}
        >
          {t("Add to my day", "Ajouter à ma journée")}
        </button>
      </div>
    </form>
  );
}
export function TaskForm({
  initial,
  section,
  sections,
  categories,
  save,
  remove,
  duplicate,
  index,
}: {
  initial: Task;
  section: string;
  sections: Section[];
  categories: string[];
  save: (v: Task, s: string, position: number) => void;
  remove?: () => void;
  duplicate?: () => void;
  index: number;
}) {
  const [v, set] = useState(initial),
    [sid, select] = useState(section),
    [pos, position] = useState(index + 1),
    t = useText();
  const field = (k: keyof Task, label: string, required = false) => (
    <Field name={label}>
      <input
        value={String(v[k] ?? "")}
        required={required}
        type={k === "date" ? "date" : "text"}
        onChange={(e) => set({ ...v, [k]: e.target.value })}
      />
    </Field>
  );
  const choice = (k: keyof Task, label: string, options: string[]) => (
    <Field name={label}>
      <select
        value={String(v[k])}
        onChange={(e) => set({ ...v, [k]: e.target.value })}
      >
        {[...new Set([...options, String(v[k])])].map((x) => (
          <option value={x} key={x}>
            {(
              {
                Low: t("Low", "Basse"),
                Normal: t("Normal", "Normale"),
                High: t("High", "Haute"),
                None: t("None", "Aucune"),
                Daily: t("Daily", "Chaque jour"),
                Weekdays: t("Weekdays", "En semaine"),
                Weekly: t("Weekly", "Chaque semaine"),
              } as Record<string, string>
            )[x] ?? x}
          </option>
        ))}
      </select>
    </Field>
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (validDate(v.date) && v.title.trim())
          save({ ...v, title: v.title.trim() }, sid, pos - 1);
      }}
    >
      {field("title", t("Title", "Titre"), true)}
      {field("description", "Description")}
      <div className="formgrid">
        {choice("category", t("Category", "Catégorie"), categories)}
        <Field name="Section">
          <select
            value={sid}
            onChange={(e) => {
              select(e.target.value);
              position(1);
            }}
          >
            {sections.length ? (
              sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))
            ) : (
              <option value="">{t("My tasks", "Mes tâches")}</option>
            )}
          </select>
        </Field>
        {choice("priority", t("Priority", "Priorité"), [
          "Low",
          "Normal",
          "High",
        ])}
        {field("date", "Date", true)}
        {field("duration", t("Duration", "Durée"))}
        {field("time", t("Scheduled time", "Horaire"))}
        {choice(
          "recurrence",
          t("Repeat from this date", "Répéter dès cette date"),
          ["None", "Daily", "Weekdays", "Weekly"],
        )}
        <Field name="Position">
          <input
            type="number"
            min="1"
            required
            value={pos}
            onChange={(e) => position(Number(e.target.value))}
          />
        </Field>
      </div>
      {field("notes", "Notes")}
      <label className="inline">
        <input
          type="checkbox"
          checked={v.done}
          onChange={(e) => set({ ...v, done: e.target.checked })}
        />
        {t("Completed", "Terminée")}
      </label>
      <div className="actions">
        {remove && (
          <IconButton
            label={t("Delete task", "Supprimer la tâche")}
            onClick={remove}
          >
            <Trash2 />
          </IconButton>
        )}
        {duplicate && (
          <IconButton
            label={t("Duplicate task", "Dupliquer la tâche")}
            onClick={duplicate}
          >
            <Copy />
          </IconButton>
        )}
        <button className="primary">
          {t("Save task", "Enregistrer la tâche")}
        </button>
      </div>
    </form>
  );
}
export function SectionForm({
  s,
  save,
  remove,
  index,
  count,
}: {
  s: Section;
  save: (s: Section, i: number) => void;
  remove: () => void;
  index: number;
  count: number;
}) {
  const [v, set] = useState(s),
    [pos, position] = useState(index),
    t = useText();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (v.title.trim()) save(v, pos);
      }}
    >
      <Field name={t("Section name", "Nom de section")}>
        <input
          required
          value={v.title}
          onChange={(e) => set({ ...v, title: e.target.value })}
        />
      </Field>
      <Field name={t("Objective", "Objectif")}>
        <input
          value={v.goal}
          onChange={(e) => set({ ...v, goal: e.target.value })}
        />
      </Field>
      <div className="row">
        Position {pos + 1}
        <IconButton
          label={t("Move up", "Monter")}
          disabled={pos === 0}
          onClick={() => position(pos - 1)}
        >
          <ArrowUp />
        </IconButton>
        <IconButton
          label={t("Move down", "Descendre")}
          disabled={pos >= count - 1}
          onClick={() => position(pos + 1)}
        >
          <ArrowDown />
        </IconButton>
      </div>
      <div className="actions">
        <button type="button" onClick={remove}>
          <Trash2 size={14} />
          {t("Delete", "Supprimer")}
        </button>
        <button className="primary">{t("Save section", "Enregistrer")}</button>
      </div>
    </form>
  );
}
export function TextForm({
  label,
  initial = "",
  save,
  choices,
  category,
}: {
  label: string;
  initial?: string;
  save: (text: string, category: string) => void;
  choices?: string[];
  category?: string;
}) {
  const [text, set] = useState(initial),
    [cat, setCat] = useState(category ?? choices?.[0] ?? ""),
    t = useText();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) save(text.trim(), cat);
      }}
    >
      <Field name={label}>
        <input
          autoFocus
          required
          value={text}
          onChange={(e) => set(e.target.value)}
        />
      </Field>
      {choices && (
        <Field name={t("Category", "Catégorie")}>
          <select value={cat} onChange={(e) => setCat(e.target.value)}>
            {choices.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
      )}
      <button className="primary">{t("Save", "Enregistrer")}</button>
    </form>
  );
}
