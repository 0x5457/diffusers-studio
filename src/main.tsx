import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./App";
import "./index.css";

const container = document.getElementById("root");
if (!container) throw new Error("Root element #root is missing");

// Vite injects BASE_URL with a trailing slash (e.g. "/diffusers-studio/"); React Router wants no trailing slash.
const basename = import.meta.env.BASE_URL.replace(/\/+$/, "") || "/";

createRoot(container).render(
  <StrictMode>
    <BrowserRouter basename={basename}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
