import { fetchWrfsRows } from "./wrfs";

const COLUMNS: { field: string; label: string; type?: "bool" | "date" }[] = [
  { field: "request_gr_id", label: "ID заявки" },
  { field: "task_code", label: "Код завдання" },
  { field: "task_name", label: "Назва" },
  { field: "task_type_name", label: "Тип" },
  { field: "oblast", label: "Область" },
  { field: "rayon", label: "Район" },
  { field: "council", label: "Громада" },
  { field: "locality", label: "Населений пункт" },
  { field: "area_surveyed_m2", label: "Площа, м²" },
  { field: "date_to", label: "Дата до", type: "date" },
  { field: "taskbook", label: "Книга завдань", type: "bool" },
  { field: "casevac", label: "CASEVAC", type: "bool" },
  { field: "resurvey", label: "Повт. обстеж.", type: "bool" },
  { field: "security_check", label: "Перев. безпеки", type: "bool" }
];

let headEl: HTMLElement;
let bodyEl: HTMLElement;
let countEl: HTMLElement;
let emptyEl: HTMLElement;
let toggleEl: HTMLElement;
let toggleIconEl: HTMLElement;
let sectionEl: HTMLElement;

export function initTable(): void {
  headEl = document.getElementById("wrfsTableHead") as HTMLElement;
  bodyEl = document.getElementById("wrfsTableBody") as HTMLElement;
  countEl = document.getElementById("wrfsCount") as HTMLElement;
  emptyEl = document.getElementById("tableEmpty") as HTMLElement;
  toggleEl = document.getElementById("tableToggle") as HTMLElement;
  toggleIconEl = document.getElementById("tableToggleIcon") as HTMLElement;
  sectionEl = toggleEl.closest(".side-panel__section--table") as HTMLElement;

  headEl.innerHTML = COLUMNS.map((c) => `<th>${c.label}</th>`).join("");

  toggleEl.addEventListener("click", () => {
    const collapsed = sectionEl.classList.toggle("is-collapsed");
    toggleIconEl.setAttribute("icon", collapsed ? "chevron-down" : "chevron-up");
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
          const isYes = raw === 1 || raw === true || raw === "Yes";
          const casevacClass = col.field === "casevac" && isYes ? " is-casevac" : "";
          return `<td class="${isYes ? "cell-bool-yes" : ""}${casevacClass}">${isYes ? "Так" : "—"}</td>`;
        }
        if (col.type === "date") {
          return `<td>${raw ? new Date(raw).toLocaleDateString("uk-UA") : "—"}</td>`;
        }
        return `<td>${raw ?? "—"}</td>`;
      }).join("");
      return `<tr>${cells}</tr>`;
    })
    .join("");
}
