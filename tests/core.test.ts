import { test } from "node:test";
import assert from "node:assert/strict";
import { parse, sample } from "../src/parser";
import {
  copyDay,
  decode,
  defaults,
  key,
  newDay,
  offset,
  planned,
  stats,
  validDate,
} from "../src/model";
import { reorder } from "../src/ui";
const date = "2026-11-27";
test("informal English separates actions and preserves compounds and explicit constraints", () => {
  const s = parse(
    "wake up at 5:30, drink water and stretch. school finishes at 4 p.m.; commute home takes 20 minutes, eat banana and dates, gym 1h30 and study 1h",
    date,
  );
  const tasks = s.flatMap((x) => x.tasks);
  assert.equal(tasks.length, 8);
  assert.equal(tasks[0].time, "5:30");
  assert.equal(tasks[1].time, "");
  assert.equal(tasks[3].time, "4 pm");
  assert.equal(tasks[4].duration, "20 minutes");
  assert.equal(tasks[5].title, "Eat banana and dates");
  assert.equal(tasks[6].duration, "1h30");
  assert.equal(s.at(-1)?.kind, "evening");
});
test("messy French preserves input, decimal durations, accented verbs and review tasks", () => {
  const s = parse(
    "réveil à 7h30 puis boire de l’eau et faire des étirements\nréviser mes notes 1,5 heures; truc bizarre! Musique: répéter le duo",
    date,
    "fr",
    ["Musique"],
  );
  const tasks = s.flatMap((x) => x.tasks);
  assert.equal(tasks.length, 6);
  assert.equal(tasks[0].time, "7h30");
  assert.equal(tasks[0].duration, "");
  assert.equal(tasks[3].duration, "1,5 heures");
  assert.equal(s.at(-2)?.title, "À vérifier");
  assert.equal(s.at(-1)?.tasks[0].category, "Musique");
});
test("sample goals and titles are translated, empty input stays empty", () => {
  for (const l of ["fr", "en"] as const) {
    const s = parse(sample[l], date, l);
    assert.ok(s.length >= 3);
    assert.ok(s.every((x) => x.goal && x.tasks.length));
  }
  assert.deepEqual(parse(", ;", date), []);
});
test("local calendar arithmetic crosses month, leap and DST boundaries", () => {
  assert.equal(offset("2024-02-28", 1), "2024-02-29");
  assert.equal(offset("2026-03-08", 1), "2026-03-09");
  assert.equal(offset("2026-12-31", 1), "2027-01-01");
  assert.equal(validDate("2026-02-30"), false);
  assert.equal(key(new Date(2026, 10, 30, 23, 55)), "2026-11-30");
});
function fixture() {
  const x = defaults(),
    d = newDay();
  d.sections = parse("drink water and stretch, study physics", date);
  x.days[date] = d;
  return x;
}
test("weekday recurrences skip weekends, persist one completion, and respect deletions", () => {
  const x = fixture(),
    source = stats(x.days[date]).tasks[0];
  source.recurrence = "Weekdays";
  assert.equal(stats(planned(x, offset(date, 1))).total, 0);
  const next = offset(date, 3),
    d = planned(x, next);
  assert.equal(stats(d).total, 1);
  stats(d).tasks[0].done = true;
  x.days[next] = d;
  assert.equal(stats(planned(x, next)).done, 1);
  d.sections = [];
  d.skipped = [source.id];
  assert.equal(stats(planned(x, next)).total, 0);
});
test("copies reset independent state, drag moves keep tasks unique", () => {
  const x = fixture(),
    d = x.days[date],
    a = d.sections[0],
    b = d.sections[1];
  a.tasks[0].done = true;
  reorder(d, { section: a.id, task: a.tasks[0].id }, { section: b.id });
  assert.equal(stats(d).total, 3);
  const copy = copyDay(d, offset(date, 1));
  assert.equal(stats(copy).done, 0);
  assert.notEqual(copy.sections[0].id, a.id);
});
test("backup roundtrip, migration and rejection of malformed nested values", () => {
  const x = fixture();
  assert.deepEqual(decode(JSON.stringify(x)), x);
  const old = JSON.parse(JSON.stringify(x));
  old.version = 1;
  delete old.days[date].skipped;
  assert.deepEqual(decode(JSON.stringify(old)), x);
  assert.throws(() => decode('{"version":2}'));
  x.days[date].sections[0].tasks[0].date = "bogus";
  assert.throws(() => decode(JSON.stringify(x)));
});
test("standalone transitions stay attached to the next action", () => {
  const s = parse(
    "After dinner, studdy maths for 20 min and then stretch",
    date,
  );
  const ts = s.flatMap((v) => v.tasks);
  assert.equal(ts.length, 2);
  assert.equal(ts[0].title, "After dinner, studdy maths for 20 min");
  assert.equal(s[0].kind, "evening");
});
