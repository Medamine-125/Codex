import { id, task, type Section, type Lang } from "./model";
export const sample = {
  en: "Open the curtains, drink water and stretch. Then review my notes for 15 min, read a chapter and write in my journal. After dinner, take a walk and get ready for bed.",
  fr: "Ouvrir les rideaux, boire de l’eau et faire des étirements. Puis réviser mes notes pendant 15 min, lire un chapitre et écrire dans mon journal. Après le dîner, marcher et me préparer pour dormir.",
};
const clean = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[’']/g, " ");
const sections: Record<string, [string, string, string, string, string]> = {
  morning: [
    "Morning reset",
    "Réveil en douceur",
    "Start the day with a little care.",
    "Prendre soin de soi dès le réveil.",
    "Recovery",
  ],
  learn: [
    "Learning & focus",
    "Étude et concentration",
    "Make space for focused thinking.",
    "Faire place à la concentration.",
    "Academic",
  ],
  prep: [
    "Getting ready",
    "Préparation",
    "Gather what you need before heading out.",
    "Préparer le nécessaire avant de partir.",
    "Organisation",
  ],
  school: [
    "School day",
    "Journée de cours",
    "Keep track of your school day.",
    "Suivre le déroulement des cours.",
    "Academic",
  ],
  home: [
    "After-school reset",
    "Retour à la maison",
    "Ease back into the rest of the day.",
    "Retrouver son rythme après les cours.",
    "Recovery",
  ],
  fitness: [
    "Movement & recovery",
    "Sport et récupération",
    "Give movement and recovery their place.",
    "Faire une place au sport et à la récupération.",
    "Physical activity",
  ],
  evening: [
    "Evening focus",
    "Concentration du soir",
    "Return to the things you want to explore.",
    "Avancer sur les sujets qui vous intéressent.",
    "Personal projects",
  ],
  night: [
    "Night routine",
    "Rituel du soir",
    "Wind down and prepare for tomorrow.",
    "Ralentir et préparer demain.",
    "Recovery",
  ],
  spiritual: [
    "Quiet reflection",
    "Recueillement",
    "Take a moment to reconnect.",
    "Prendre un moment pour se recueillir.",
    "Spiritual",
  ],
  leisure: [
    "Personal time",
    "Temps libre",
    "Enjoy a little space for yourself.",
    "Prendre du temps pour soi.",
    "Leisure",
  ],
  review: [
    "To review",
    "À vérifier",
    "Choose where these tasks belong.",
    "Choisir la section de ces tâches.",
    "Organisation",
  ],
};
const action =
  "(?:make|drink|stretch|play|shower|study|studdy|take|go|check|do|pray|eat|prepare|read|write|get|sleep|walk|open|wake|review|brush|pack|work|run|cook|clean|faire|boire|lire|aller|prier|manger|etudier|étudier|reviser|réviser|préparer|preparer|prendre|dormir|marcher|écrire|me|se|je|i)\\b";
const boundary = new RegExp(
  "\\s+(?:(?:and|et)\\s+(?=" +
    action +
    ")|(?:and then|et puis|puis|ensuite|then)\\s+)",
  "gi",
);
const rules: [string, RegExp][] = [
  ["home", /commut|rentr|retour|trajet|after school|apres les cours/],
  [
    "school",
    /school (?:ends|finishes|starts)|cours (?:finissent|terminent)|go to school|aller .*ecole|^school$|^cours$/,
  ],
  ["night", /bedtime|sleep|dormir|coucher|schoolbag|cartable|ready for bed/],
  ["fitness", /gym|sport|workout|banana|banane|muscu|courir|walk|marcher/],
  ["prep", /dress|hair|skincare|essentials|shower|habill|coiff|douche/],
  [
    "learn",
    /study|studdy|studying|revis|etudi|physics|physique|chess|echecs|zetamac|read|lire|notes|homework|devoir/,
  ],
  [
    "morning",
    /wake|wakeup|water|stretch|strech|breakfast|make .*bed|make bed|curtains|reveil|eau|etirement|dejeuner|rideaux|faire .*lit/,
  ],
  ["spiritual", /pray|prier|priere|medit/],
  ["leisure", /free time|temps libre|journal|relax|loisir/],
];
export interface ParserProvider {
  parse: (
    input: string,
    date: string,
    lang: Lang,
    categories: string[],
  ) => Section[] | Promise<Section[]>;
}
export function classify(text: string, late: boolean, categories: string[]) {
  const value = clean(text),
    custom = categories.find(
      (c) => clean(c) === clean(text.split(":")[0]) && text.includes(":"),
    );
  if (custom) return { kind: "custom", category: custom, confidence: 1 };
  let kind = rules.find(([, rx]) => rx.test(value))?.[0] ?? "review";
  if (kind === "learn" && late) kind = "evening";
  return {
    kind,
    category: sections[kind][4],
    confidence: kind === "review" ? 0.25 : 0.86,
  };
}
export function parse(
  input: string,
  date: string,
  lang: Lang = "en",
  categories: string[] = [],
): Section[] {
  const result: Section[] = [];
  let late = false;
  const parts = input
    .replace(/\b([ap])\.m\./gi, "$1m")
    .replace(/(\d),(\d)/g, "$1·$2")
    .split(/[\n;,!?]+|\.(?!\d)|\s+[→•]\s+/)
    .flatMap((p) => p.split(boundary));
  let transition = "";
  for (let i = 0; i < parts.length; i++) {
    let part = parts[i];
    part = part
      .trim()
      .replace(/^[-•\s]+|^(?:then|puis|ensuite)\s+/i, "")
      .replaceAll("·", ",")
      .trim();
    if (!part) continue;
    if (
      i < parts.length - 1 &&
      /^(?:after (?:school|dinner|work)|in the (?:morning|evening)|apres (?:les cours|le diner|le travail)|le (?:soir|matin))$/.test(
        clean(part),
      )
    ) {
      transition = part + ", ";
      continue;
    }
    part = transition + part;
    transition = "";
    if (
      /after school|school finishes|commute home|apres les cours|after dinner|apres le diner|soir/.test(
        clean(part),
      )
    )
      late = true;
    const { kind, category, confidence } = classify(
        part.includes(", ") ? part.slice(part.indexOf(", ") + 2) : part,
        late,
        categories,
      ),
      info = sections[kind] ?? sections.review;
    const title = kind === "custom" ? category : info[lang === "fr" ? 1 : 0],
      goal =
        kind === "custom"
          ? lang === "fr"
            ? "Avancer sur cet objectif."
            : "Make progress on this goal."
          : info[lang === "fr" ? 3 : 2];
    let s = result.at(-1);
    if (!s || s.title !== title) {
      s = {
        id: id(),
        title,
        kind: confidence < 0.5 ? "review" : kind,
        goal,
        tasks: [],
      };
      result.push(s);
    }
    const t = task(part[0].toLocaleUpperCase() + part.slice(1), date, category);
    t.time =
      part.match(/\b(?:\d{1,2}:\d{2}(?:\s*[ap]m)?|\d{1,2}\s*[ap]m)\b/i)?.[0] ??
      part.match(/(?:at|à|vers)\s+(\d{1,2}h\d{0,2})\b/i)?.[1] ??
      "";
    t.duration =
      part.match(
        /\b\d+(?:[.,]\d+)?\s*(?:hours?|heures?|minutes?|mins?|h(?:\s*\d{2})?)\b/i,
      )?.[0] ?? "";
    if (t.duration === t.time) t.duration = "";
    s.tasks.push(t);
  }
  return result;
}
export const localProvider: ParserProvider = { parse };
