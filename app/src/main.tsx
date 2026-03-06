import "@excalidraw/excalidraw/index.css";
import { enableMapSet } from "immer";
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { QuickCapture } from "./components/quick-capture/QuickCapture";
import "./styles.css";

// Enable Immer's MapSet plugin so the store can use Set and Map inside
// immer-powered reducers (e.g. expandedPageIds: Set<ULID>).
enableMapSet();

// ---------------------------------------------------------------------------
// Route: Quick Capture floating window vs full workspace
// Tauri opens the Quick Capture popup as: index.html#/quick-capture
// We detect the hash here — before React mounts the full workspace — so the
// tiny 560×320 window never loads the DB boot sequence or the full UI tree.
// ---------------------------------------------------------------------------
const isQuickCapture =
  typeof window !== "undefined" &&
  window.location.hash.startsWith("#/quick-capture");

const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("Root element #root not found");

ReactDOM.createRoot(rootEl).render(
  <React.StrictMode>
    {isQuickCapture ? <QuickCapture /> : <App />}
  </React.StrictMode>,
);
