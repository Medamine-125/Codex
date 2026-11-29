# DayFlow

DayFlow turns a paragraph in English or French into an editable, goal-based routine. It runs entirely in the browser. The workspace starts empty, with an optional generic sample in Routine Studio.

## Run locally

Use Node.js 24 and npm. From the repository root, run:

```sh
npm ci
npm run dev
```

Open the address printed by Vite. To test the optimized, offline-capable application locally, run:

```sh
npm run build
npm run preview
```

## Using the planner

1. Select a date, open **Generate routine**, and describe your day. Use **Preview routine** to edit titles, review uncertain tasks, and change their sections before saving. A prefix such as `Music: practise scales` uses a matching custom category.
2. Check tasks to update progress. Click a task to edit its details, recurrence, date, section or position. Drag a task to another task or section, or drag the grip in a section heading to reorder sections. The edit dialogs offer keyboard and touch alternatives.
3. Use **Goals** to set a daily focus, track additional goals independently and manage categories. Removing a category reassigns its items to the first remaining category.
4. Use **Planner** for the weekly or monthly view. **Templates** saves a selected day, applies it to another date, or copies between adjacent days. Copies start incomplete and do not create recurring series. **History** shows past saved days.
5. **Settings** contains appearance, interface language, JSON export, validated import and workspace reset. Deletions offer undo until the next change or the notification expires.

Recurring tasks appear on eligible dates after their original date. Set the repetition on the original task. Checking off a later occurrence affects that date only. Dates follow the device’s local calendar, including daylight-saving changes.

## Storage and offline use

Personal data uses the localStorage key `dayflow.workspace`. The schema is versioned; the loader validates nested data and migrates version 1 backups by adding missing recurrence exception lists. Active data belongs to this browser profile and origin. Export a backup before clearing browser storage or switching devices. Backups are ordinary JSON files containing your personal notes.

The production build includes local fonts, a web manifest, install icons and a service worker. Open it online once to cache the application before using it offline. Installation is available in browsers with PWA support over HTTPS or localhost. The development server does not install the service worker.

## Tests

```sh
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

With an existing Chromium installation, set `CHROMIUM_PATH` to its executable instead. The browser tests start their own production preview on port 4173. They use isolated browser profiles and synthetic data.

## GitHub Pages

In the repository’s **Settings → Pages**, select **GitHub Actions** as the build source. When ready to publish, push the project to `main`, or run **Publish DayFlow** manually from the Actions tab once the workflow is on GitHub. The workflow installs from the lockfile, runs the unit tests, builds the production app and deploys `dist/`. GitHub displays the published URL in the deployment environment.

Relative asset paths support repository subdirectories such as `/Codex/`. Hash routes such as `/Codex/#/planner` support direct links and refreshes on static hosting.

## Structure

- `src/parser.ts` contains bilingual segmentation, contextual classification, confidence scores and the parser provider contract.
- `src/model.ts` owns calendar arithmetic, schema validation, recurrence, copying and progress.
- `src/editors.tsx` provides the routine preview and task, section and goal forms.
- `src/ui.tsx` contains accessible dialogs, the calendar and reorderable routine sections.
- `src/App.tsx` coordinates the local workspace and six screens. `src/style.css` defines responsive layout, themes and motion preferences.
- `offline.mjs` builds the production service worker from the generated asset list.

Classification uses a local rule dictionary. Rare expressions can appear in the review section, and ambiguous times stay editable. Future providers can implement the parser contract. Any external provider should require explicit opt-in and keep its credentials on a trusted server. Expanding bilingual fixtures and testing Safari and Firefox would improve coverage.
