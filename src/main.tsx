import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { GlobalContextProviders } from "../components/_globalContextProviders";
import App from "./App";
import "../base.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <GlobalContextProviders>
        <App />
      </GlobalContextProviders>
    </BrowserRouter>
  </React.StrictMode>
);