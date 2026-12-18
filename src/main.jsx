import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";

window.history.scrollRestoration = "manual";
window.scrollTo(0, 0);

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Missing root element.");

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
