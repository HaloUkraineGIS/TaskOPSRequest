import { fetchWrfsRows } from "./wrfs";

const COLUMNS: { field: string; label: string; type?: "bool" | "date" | "datetime" }[] = [
  { field: "created_date", label: "Created", type: "datetime" },
  { field: "created_user", label: "Created by" },
  { field: "unit", label: "Unit (region)" },
  { field: "task_code", label: "Task code" },
  { field: "task_name", label: "Name" },
  { field: "task_type_name", label: "Type" },
  { field: "date_to", label: "Date to", type: "date" },
  { field: "taskbook", label: "Taskbook", type: "bool" },
  { field: "casevac", label: "CASEVAC", type: "bool" },
  { field: "resurvey", label: "Resurvey", type: "bool" },
  { field: "security_check", label: "Security check", type: "bool" }
];

/** "Yes" is supported both in the current text format ("yes") and legacy 1/true (pre-fix records). */
function isYesValue(raw: unknown): boolean {
  if (raw === null || raw === undefined) return false;
  if (typeof raw === "string") return raw.trim().toLowerCase() === "yes";
  return raw === 1 || raw === true;
}

function formatDate(raw: unknown): string {
  if (!raw) return "—";
  const date = new Date(raw as number);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB");
}

/** Date + time as DD/MM/YYYY HH:MM (24-hour clock). */
function formatDateTime(raw: unknown): string {
  if (!raw) return "—";
  const date = new Date(raw as number);
  if (Number.isNaN(date.getTime())) return "—";
  const datePart = date.toLocaleDateString("en-GB");
  const timePart = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
  return `${datePart} ${timePart}`;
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
          return `<td class="${isYes ? "cell-bool-yes" : ""}${casevacClass}">${isYes ? "Yes" : "—"}</td>`;
        }
        if (col.type === "datetime") {
          return `<td>${formatDateTime(raw)}</td>`;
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
