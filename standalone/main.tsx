import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { StandaloneRouter } from "./StandaloneRouter";
import "../base.css";

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Oportia root element is missing.");

createRoot(rootElement).render(
  <StrictMode>
    <StandaloneRouter />
  </StrictMode>,
);
