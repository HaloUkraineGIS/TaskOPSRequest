import FeatureLayer from "@arcgis/core/layers/FeatureLayer";
import Query from "@arcgis/core/rest/support/Query";
import Graphic from "@arcgis/core/Graphic";
import { TaskRow, WRFS_AUTO_FIELDS_FROM_REFS, WRFS_URL } from "../config";

let wrfsLayer: FeatureLayer | null = null;

function getLayer(): FeatureLayer {
  if (!wrfsLayer) {
    wrfsLayer = new FeatureLayer({ url: WRFS_URL });
  }
  return wrfsLayer;
}

export async function loadWrfsLayer(): Promise<FeatureLayer> {
  const layer = getLayer();
  if (!layer.loaded) await layer.load();
  return layer;
}

/**
 * ArcGIS-поля типу GUID (esriFieldTypeGUID) вимагають значення у форматі
 * "{XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX}" (у фігурних дужках). Якщо поле
 * request_gr_id має звичайний текстовий тип — значення надсилається як є.
 * Визначаємо тип автоматично зі схеми шару, щоб не залежати від здогадок.
 */
function isGuidField(layer: FeatureLayer, fieldName: string): boolean {
  const field = layer.fields?.find((f) => f.name.toLowerCase() === fieldName.toLowerCase());
  return field?.type === "guid" || field?.type === "global-id";
}

function formatRequestGrId(rawUuid: string, layer: FeatureLayer): string {
  if (isGuidField(layer, "request_gr_id")) {
    const bare = rawUuid.replace(/[{}]/g, "");
    return `{${bare.toUpperCase()}}`;
  }
  return rawUuid;
}

/** Читає повний список уже створених заявок для нижньої таблиці (сортовано за найновішими). */
export async function fetchWrfsRows(): Promise<Record<string, any>[]> {
  const layer = await loadWrfsLayer();
  const query = new Query({
    where: "1=1",
    outFields: ["*"],
    returnGeometry: false,
    num: 2000,
    orderByFields: [`${layer.objectIdField} DESC`]
  });
  const result = await layer.queryFeatures(query);
  return result.features.map((f) => f.attributes);
}

export interface ApplyEditsRowResult {
  rowId: string;
  taskCode: string | null;
  success: boolean;
  error?: string;
}

export interface ApplyEditsSummary {
  success: boolean;
  permissionDenied: boolean;
  rows: ApplyEditsRowResult[];
  rawError?: string;
}

/**
 * Масове створення об'єктів у WrFS на основі рядків заявки.
 * requestGrId — один спільний UUID для всієї пачки, генерується перед викликом.
 * unit — назва обраної зони відповідальності, записується в однойменне поле для всіх рядків.
 */
export async function submitTaskRows(rows: TaskRow[], requestGrId: string, unit: string): Promise<ApplyEditsSummary> {
  const layer = await loadWrfsLayer();
  const grIdValue = formatRequestGrId(requestGrId, layer);

  const graphics = rows.map((row) => {
    const attrs: Record<string, any> = {
      request_gr_id: grIdValue,
      unit,
      task_code: row.task_code,
      // Текстові домени Yes/No замість 0/1: позначене -> "yes", непозначене -> null
      taskbook: row.taskbook ? "yes" : null,
      casevac: row.casevac ? "yes" : null,
      resurvey: row.resurvey ? "yes" : null,
      security_check: row.security_check ? "yes" : null,
      date_to: row.date_to
    };

    if (row.refsData) {
      for (const field of WRFS_AUTO_FIELDS_FROM_REFS) {
        attrs[field] = (row.refsData as any)[field];
      }
    }

    const geometry =
      row.refsData
        ? ({
            type: "point",
            latitude: row.refsData.latitude,
            longitude: row.refsData.longitude,
            spatialReference: { wkid: 4326 }
          } as any)
        : undefined;

    return new Graphic({ attributes: attrs, geometry });
  });

  try {
    const editsResult = await layer.applyEdits({ addFeatures: graphics });

    const rowResults: ApplyEditsRowResult[] = editsResult.addFeatureResults.map((r, idx) => ({
      rowId: rows[idx].rowId,
      taskCode: rows[idx].task_code,
      success: !r.error,
      error: r.error ? describeEditError(r.error) : undefined
    }));

    const anyPermissionDenied = rowResults.some(
      (r) => !r.success && /permission|denied|forbidden|403|токен|повноважен/i.test(r.error ?? "")
    );

    return {
      success: rowResults.every((r) => r.success),
      permissionDenied: anyPermissionDenied,
      rows: rowResults
    };
  } catch (err: any) {
    const message: string = err?.details?.messages?.join("; ") || err?.message || String(err);
    const permissionDenied = /permission|denied|forbidden|403|token required|not authorized/i.test(message);

    return {
      success: false,
      permissionDenied,
      rows: rows.map((row) => ({
        rowId: row.rowId,
        taskCode: row.task_code,
        success: false,
        error: message
      })),
      rawError: message
    };
  }
}

function describeEditError(error: any): string {
  if (!error) return "Невідома помилка";
  if (typeof error === "string") return error;
  return error.message || error.description || JSON.stringify(error);
}
