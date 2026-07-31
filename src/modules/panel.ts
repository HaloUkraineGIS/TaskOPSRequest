import { TaskRow } from "../config";
import { getAllTaskCodes, getRefsRecord } from "./refs";
import { removeRowMarker, upsertRowMarker, clearAllDraftMarkers } from "./map";

type ChangeListener = (rows: TaskRow[]) => void;

const rows: TaskRow[] = [];
const listeners: ChangeListener[] = [];

let rowListEl: HTMLElement;
let rowListEmptyEl: HTMLElement;
let rowTemplate: HTMLTemplateElement;
let addRowBtn: HTMLElement;

let activeZoneName: string | null = null;
let activeZoneCodes: Set<string> | null = null;

export function initPanel(): void {
  rowListEl = document.getElementById("rowList") as HTMLElement;
  rowListEmptyEl = document.getElementById("rowListEmpty") as HTMLElement;
  rowTemplate = document.getElementById("rowTemplate") as HTMLTemplateElement;
  addRowBtn = document.getElementById("addRowBtn") as HTMLElement;

  addRowBtn.addEventListener("click", addRow);
}

/**
 * Викликається при зміні зони відповідальності у верхньому селекті.
 * Активує можливість додавання рядків, звужує список task_code до тих,
 * що географічно потрапляють у зону, і очищує вже додані (незбережені) рядки,
 * оскільки вони належали до попередньої зони.
 */
export function setActiveZone(zoneName: string, codes: Set<string>): void {
  activeZoneName = zoneName;
  activeZoneCodes = codes;

  clearAllDraftMarkers();
  for (const row of [...rows]) removeRow(row.rowId);

  addRowBtn.removeAttribute("disabled");
}

export function getActiveZoneName(): string | null {
  return activeZoneName;
}

export function onRowsChange(fn: ChangeListener): void {
  listeners.push(fn);
}

function notify(): void {
  for (const fn of listeners) fn(rows);
  updateEmptyState();
}

function updateEmptyState(): void {
  rowListEmptyEl.style.display = rows.length === 0 ? "" : "none";
  reindexRows();
}

function reindexRows(): void {
  rowListEl.querySelectorAll<HTMLElement>(".task-row").forEach((el, i) => {
    const idxEl = el.querySelector(".task-row__index");
    if (idxEl) idxEl.textContent = String(i + 1).padStart(2, "0");
  });
}

function currentlySelectedCodes(excludeRowId?: string): Set<string> {
  return new Set(
    rows.filter((r) => r.rowId !== excludeRowId && r.task_code).map((r) => r.task_code as string)
  );
}

export function addRow(): void {
  if (!activeZoneName) return; // захист: без обраної зони додавання заблоковане й у UI

  const rowId = crypto.randomUUID();
  const row: TaskRow = {
    rowId,
    task_code: null,
    refsData: null,
    taskbook: false,
    casevac: false,
    resurvey: false,
    security_check: false,
    date_to: null
  };
  rows.push(row);

  const fragment = rowTemplate.content.cloneNode(true) as DocumentFragment;
  const rowEl = fragment.querySelector(".task-row") as HTMLElement;
  rowEl.dataset.rowId = rowId;

  const combobox = rowEl.querySelector(".field-task-code") as any;
  const availableCodes = activeZoneCodes && activeZoneCodes.size > 0
    ? Array.from(activeZoneCodes).sort()
    : getAllTaskCodes();
  const taken = currentlySelectedCodes(rowId);
  for (const code of availableCodes) {
    const item = document.createElement("calcite-combobox-item");
    item.setAttribute("value", code);
    item.setAttribute("text-label", code);
    if (taken.has(code)) item.setAttribute("disabled", "");
    combobox.appendChild(item);
  }

  combobox.addEventListener("calciteComboboxChange", () => {
    const selected: string | undefined = combobox.selectedItems?.[0]?.value;
    handleTaskCodeSelected(rowId, selected ?? null);
  });

  const datePicker = rowEl.querySelector(".field-date-to") as any;
  datePicker.addEventListener("calciteInputDatePickerChange", () => {
    const val: string = datePicker.value;
    row.date_to = val ? new Date(val).getTime() : null;
    notify();
  });

  bindCheckbox(rowEl, ".field-taskbook", (checked) => (row.taskbook = checked));
  bindCheckbox(rowEl, ".field-casevac", (checked) => (row.casevac = checked));
  bindCheckbox(rowEl, ".field-resurvey", (checked) => (row.resurvey = checked));
  bindCheckbox(rowEl, ".field-security-check", (checked) => (row.security_check = checked));

  rowEl.querySelector(".task-row__remove")!.addEventListener("click", () => removeRow(rowId));

  rowListEl.appendChild(fragment);
  notify();
}

function bindCheckbox(rowEl: HTMLElement, selector: string, onChange: (checked: boolean) => void): void {
  const el = rowEl.querySelector(selector) as any;
  el.addEventListener("calciteCheckboxChange", () => {
    onChange(!!el.checked);
    notify();
  });
}

function handleTaskCodeSelected(rowId: string, code: string | null): void {
  const row = rows.find((r) => r.rowId === rowId);
  if (!row) return;

  row.task_code = code;
  row.refsData = code ? getRefsRecord(code) ?? null : null;

  const rowEl = rowListEl.querySelector<HTMLElement>(`.task-row[data-row-id="${rowId}"]`);
  const nameEl = rowEl?.querySelector(".field-meta-name");
  const coordsEl = rowEl?.querySelector(".field-meta-coords");

  if (row.refsData) {
    if (nameEl) nameEl.textContent = `${row.refsData.task_name} · ${row.refsData.task_type_name}`;
    if (coordsEl) {
      coordsEl.textContent = `${row.refsData.latitude.toFixed(6)}, ${row.refsData.longitude.toFixed(6)}`;
    }
    upsertRowMarker(rowId, row.refsData.latitude, row.refsData.longitude, `${code} — ${row.refsData.task_name}`);
    refreshComboboxAvailability();
  } else {
    removeRowMarker(rowId);
  }

  notify();
}

/** Забороняє повторно обирати вже вибраний в іншому рядку task_code (disable у всіх комбобоксах). */
function refreshComboboxAvailability(): void {
  const taken = currentlySelectedCodes();
  rowListEl.querySelectorAll<any>(".field-task-code").forEach((combobox) => {
    const ownRowId = (combobox.closest(".task-row") as HTMLElement)?.dataset.rowId;
    const ownCode = rows.find((r) => r.rowId === ownRowId)?.task_code;
    combobox.querySelectorAll("calcite-combobox-item").forEach((item: any) => {
      const value = item.getAttribute("value");
      const shouldDisable = taken.has(value) && value !== ownCode;
      item.toggleAttribute("disabled", shouldDisable);
    });
  });
}

export function removeRow(rowId: string): void {
  const idx = rows.findIndex((r) => r.rowId === rowId);
  if (idx === -1) return;
  rows.splice(idx, 1);
  removeRowMarker(rowId);
  rowListEl.querySelector(`.task-row[data-row-id="${rowId}"]`)?.remove();
  refreshComboboxAvailability();
  notify();
}

export function removeRowsById(rowIds: string[]): void {
  for (const id of rowIds) removeRow(id);
}

export function getRows(): TaskRow[] {
  return rows;
}

/**
 * Рядок вважається завершеним, коли: обрано код завдання, заповнено дату "до"
 * і позначено хоча б один із чотирьох чекбоксів.
 */
export function isRowComplete(row: TaskRow): boolean {
  const hasAtLeastOneFlag = row.taskbook || row.casevac || row.resurvey || row.security_check;
  return !!row.task_code && !!row.refsData && !!row.date_to && hasAtLeastOneFlag;
}
