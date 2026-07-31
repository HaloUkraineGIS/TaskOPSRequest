import { fetchWrfsRows } from "./wrfs";

const COLUMNS: { field: string; label: string; type?: "bool" | "date" }[] = [
  { field: "created_date", label: "Дата створення", type: "date" },
  { field: "created_user", label: "Автор" },
  { field: "unit", label: "Зона відповідальності" },
  { field: "task_code", label: "Код завдання" },
  { field: "task_name", label: "Назва" },
  { field: "task_type_name", label: "Тип" },
  { field: "date_to", label: "Дата до", type: "date" },
  { field: "taskbook", label: "Книга завдань", type: "bool" },
  { field: "casevac", label: "CASEVAC", type: "bool" },
  { field: "resurvey", label: "Повт. обстеж.", type: "bool" },
  { field: "security_check", label: "Перев. безпеки", type: "bool" }
];

/** Значення "так" підтримується у форматі "yes" (поточний) і 1/true (старі записи, до фікса). */
function isYesValue(raw: unknown): boolean {
  if (raw === null || raw === undefined) return false;
  if (typeof raw === "string") return raw.trim().toLowerCase() === "yes";
  return raw === 1 || raw === true;
}

function formatDate(raw: unknown): string {
  if (!raw) return "—";
  const date = new Date(raw as number);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("uk-UA");
}

let headEl: HTMLElement;
let bodyEl: HTMLElement;
let countEl: HTMLElement;
let emptyEl: HTMLElement;
let toggleEl: HTMLElement;
let toggleIconEl: HTMLElement;
let bottomPanelEl: HTMLElement;

export function initTable(): void {
  headEl = document.getElementById("wrfsTableHead") as HTMLElement;
  bodyEl = document.getElementById("wrfsTableBody") as HTMLElement;
  countEl = document.getElementById("wrfsCount") as HTMLElement;
  emptyEl = document.getElementById("tableEmpty") as HTMLElement;
  toggleEl = document.getElementById("tableToggle") as HTMLElement;
  toggleIconEl = document.getElementById("tableToggleIcon") as HTMLElement;
  bottomPanelEl = document.getElementById("bottomPanel") as HTMLElement;

  headEl.innerHTML = COLUMNS.map((c) => `<th>${c.label}</th>`).join("");

  toggleEl.addEventListener("click", () => {
    const collapsed = bottomPanelEl.classList.toggle("is-collapsed");
    toggleIconEl.setAttribute("icon", collapsed ? "chevron-up" : "chevron-down");
    document.getElementById("bottomResizer")?.classList.toggle("is-disabled", collapsed);
  });
}

export async function refreshWrfsTable(): Promise<void> {
  const rows = await fetchWrfsRows();
  countEl.textContent = String(rows.length);

  if (rows.length === 0) {
    bodyEl.innerHTML = "";
    emptyEl.hidden = false;
    return;
  }
  emptyEl.hidden = true;

  bodyEl.innerHTML = rows
    .map((row) => {
      const cells = COLUMNS.map((col) => {
        const raw = row[col.field];
        if (col.type === "bool") {
          const isYes = isYesValue(raw);
          const casevacClass = col.field === "casevac" && isYes ? " is-casevac" : "";
          return `<td class="${isYes ? "cell-bool-yes" : ""}${casevacClass}">${isYes ? "Так" : "—"}</td>`;
        }
        if (col.type === "date") {
          return `<td>${formatDate(raw)}</td>`;
        }
        return `<td>${raw ?? "—"}</td>`;
      }).join("");
      return `<tr>${cells}</tr>`;
    })
    .join("");
}
