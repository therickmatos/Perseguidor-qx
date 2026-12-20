import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

const raiz = document.getElementById("root");
if (raiz) {
  ReactDOM.createRoot(raiz).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
