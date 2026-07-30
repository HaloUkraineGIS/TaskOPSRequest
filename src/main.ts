import "./styles/main.css";

import { setAssetPath as setCalciteAssetPath } from "@esri/calcite-components/dist/components";
import "@esri/calcite-components/dist/calcite/calcite.css";
import {
  defineCustomElements as defineCalciteElements
} from "@esri/calcite-components/dist/loader";

import esriConfig from "@arcgis/core/config";

import { registerOAuth, ensureSignedIn, signOut } from "./modules/auth";
import { loadRefsCache } from "./modules/refs";
import { initMap } from "./modules/map";
import { initPanel, onRowsChange, getRows, isRowComplete } from "./modules/panel";
import { initTable, refreshWrfsTable } from "./modules/table";
import { initModal, openConfirmModal } from "./modules/modal";
import { TaskRow } from "./config";

// Файли Calcite (іконки, t9n-переклади) копіюються в public/assets скриптом
// scripts/copy-calcite-assets.mjs і роздаються з того ж домену, що й сайт —
// це прибирає залежність від зовнішнього CDN і працює навіть за відсутності
// доступу до jsdelivr з корпоративної мережі.
setCalciteAssetPath(`${import.meta.env.BASE_URL}assets`);
defineCalciteElements(window);

esriConfig.assetsPath = "https://js.arcgis.com/4.34/@arcgis/core/assets";

const bootOverlay = document.getElementById("bootOverlay") as HTMLElement;
const bootMessage = document.getElementById("bootMessage") as HTMLElement;
const bootLoader = document.getElementById("bootLoader") as HTMLElement;
const bootLoginBtn = document.getElementById("bootLoginBtn") as HTMLElement;

const wrfsStatusEl = document.getElementById("wrfsStatus") as HTMLElement;
const userInfoEl = document.getElementById("userInfo") as HTMLElement;
const userFullNameEl = document.getElementById("userFullName") as HTMLElement;
const signOutBtn = document.getElementById("signOutBtn") as HTMLElement;

const createBtn = document.getElementById("createBtn") as any;

async function bootstrap(): Promise<void> {
  try {
    registerOAuth();

    bootMessage.textContent = "Перевірка сесії ArcGIS Enterprise (SSO)…";
    const user = await ensureSignedIn();

    // Якщо код дійшов сюди — редиректу не сталось, сесія вже активна.
    userFullNameEl.textContent = user.fullName;
    userInfoEl.hidden = false;

    bootMessage.textContent = "Завантаження довідника завдань (ReFS)…";
    await loadRefsCache();

    bootMessage.textContent = "Ініціалізація карти…";
    const mapContainer = document.getElementById("mapView") as HTMLDivElement;
    await initMap(mapContainer);

    initPanel();
    initTable();
    initModal();

    await refreshWrfsTable();

    onRowsChange(handleRowsChange);
    createBtn.addEventListener("click", handleCreateClick);

    signOutBtn.addEventListener("click", () => signOut());

    wrfsStatusEl.hidden = true;
    bootOverlay.classList.add("is-hidden");
    bootOverlay.style.display = "none";
  } catch (err) {
    console.error("Помилка ініціалізації застосунку:", err);
    bootLoader.hidden = true;
    bootMessage.textContent =
      "Не вдалося увійти або підключитись до сервісів ArcGIS Enterprise. Перевірте з'єднання з мережею/VPN та спробуйте ще раз.";
    bootLoginBtn.hidden = false;
    bootLoginBtn.addEventListener("click", () => window.location.reload());
  }
}

function handleRowsChange(rows: TaskRow[]): void {
  const completeCount = rows.filter(isRowComplete).length;
  createBtn.textContent = `Створити (${completeCount})`;
  createBtn.disabled = completeCount === 0 || completeCount !== rows.length;
}

function handleCreateClick(): void {
  const rows = getRows().filter(isRowComplete);
  if (rows.length === 0) return;
  openConfirmModal(rows);
}

bootstrap();
