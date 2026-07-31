import { TaskRow } from "../config";
import { submitTaskRows } from "./wrfs";
import { markRowAsSaved } from "./map";
import { removeRowsById, getActiveZoneName } from "./panel";
import { refreshWrfsTable } from "./table";

let modalEl: any;
let bodyEl: HTMLElement;
let grIdEl: HTMLElement;
let resultEl: HTMLElement;
let cancelBtn: HTMLElement;
let submitBtn: any;

export function initModal(): void {
  modalEl = document.getElementById("confirmModal");
  bodyEl = document.getElementById("confirmTableBody") as HTMLElement;
  grIdEl = document.getElementById("confirmGrId") as HTMLElement;
  resultEl = document.getElementById("confirmResult") as HTMLElement;
  cancelBtn = document.getElementById("confirmCancelBtn") as HTMLElement;
  submitBtn = document.getElementById("confirmSubmitBtn");

  cancelBtn.addEventListener("click", () => (modalEl.open = false));
}

let pendingRows: TaskRow[] = [];
let pendingGrId = "";

export function openConfirmModal(rows: TaskRow[]): void {
  pendingRows = rows;
  pendingGrId = crypto.randomUUID();

  grIdEl.textContent = pendingGrId;
  resultEl.hidden = true;
  resultEl.className = "confirm-modal__result";
  submitBtn.loading = false;
  submitBtn.disabled = false;

  bodyEl.innerHTML = pendingRows
    .map((row, i) => {
      const dateStr = row.date_to ? new Date(row.date_to).toLocaleDateString("uk-UA") : "—";
      return `<tr>
        <td>${i + 1}</td>
        <td>${row.task_code ?? "—"}</td>
        <td>${row.refsData?.task_name ?? "—"}</td>
        <td>${dateStr}</td>
        <td>${row.taskbook ? "Так" : "—"}</td>
        <td>${row.casevac ? "Так" : "—"}</td>
        <td>${row.resurvey ? "Так" : "—"}</td>
        <td>${row.security_check ? "Так" : "—"}</td>
      </tr>`;
    })
    .join("");

  submitBtn.onclick = handleSubmit;
  modalEl.open = true;
}

async function handleSubmit(): Promise<void> {
  submitBtn.loading = true;
  submitBtn.disabled = true;

  const summary = await submitTaskRows(pendingRows, pendingGrId, getActiveZoneName() ?? "");

  resultEl.hidden = false;

  if (summary.permissionDenied) {
    resultEl.classList.add("state-error");
    resultEl.innerHTML =
      "<strong>Немає прав на створення завдань.</strong><br>Ваш обліковий запис не має повноважень редагування у сервісі WrFS. Зверніться до адміністратора ArcGIS Enterprise для отримання доступу.";
  } else if (summary.success) {
    resultEl.classList.add("state-success");
    resultEl.innerHTML = `<strong>Готово.</strong> Успішно створено ${summary.rows.length} завдань(-я).`;

    for (const r of summary.rows) markRowAsSaved(r.rowId);
    removeRowsById(pendingRows.map((r) => r.rowId));
    await refreshWrfsTable();

    setTimeout(() => (modalEl.open = false), 1400);
  } else {
    const failed = summary.rows.filter((r) => !r.success);
    resultEl.classList.add("state-partial");
    resultEl.innerHTML = `<strong>Частково виконано.</strong> Не вдалось створити ${failed.length} з ${summary.rows.length}:
      <ul>${failed.map((f) => `<li>${f.taskCode ?? "—"}: ${f.error}</li>`).join("")}</ul>`;

    const okIds = summary.rows.filter((r) => r.success).map((r) => r.rowId);
    for (const id of okIds) markRowAsSaved(id);
    removeRowsById(okIds);
    if (okIds.length > 0) await refreshWrfsTable();
  }

  submitBtn.loading = false;
  submitBtn.disabled = summary.success;
}
