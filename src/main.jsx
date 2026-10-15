import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { ToastProvider } from "./components/ui/Toast";

const root = createRoot(document.getElementById("root"));

// Development only: /?ui-preview shows every UI building block in both themes. The check on
// import.meta.env.DEV lets the production build drop this code entirely.
if (import.meta.env.DEV && new URLSearchParams(location.search).has("ui-preview")) {
  import("./dev/UiPreview").then(({ default: UiPreview }) =>
    root.render(
      <StrictMode>
        <ToastProvider>
          <UiPreview />
        </ToastProvider>
      </StrictMode>,
    ),
  );
} else {
  root.render(
    <StrictMode>
      <ToastProvider>
        <App />
      </ToastProvider>
    </StrictMode>,
  );
}
