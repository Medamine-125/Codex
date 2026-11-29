import { Component, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { STORAGE, decode } from "./model";
import "@fontsource-variable/dm-sans/index.css";
import "./style.css";
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <main className="pad">
        <h1>DayFlow recovery</h1>
        <p>
          DayFlow could not open this workspace. Check that local storage is
          enabled, or restore a DayFlow JSON backup.
        </p>
        <label className="filebutton">
          Restore backup
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                const d = decode(await f.text());
                if (confirm("Replace local data with this backup?")) {
                  localStorage.setItem(STORAGE, JSON.stringify(d));
                  location.reload();
                }
              } catch {
                alert("Could not restore this backup.");
              }
            }}
          />
        </label>
      </main>
    ) : (
      this.props.children
    );
  }
}
createRoot(document.getElementById("root")!).render(
  <Boundary>
    <App />
  </Boundary>,
);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  window.addEventListener("load", () =>
    navigator.serviceWorker.register("./sw.js").catch(() => {}),
  );
