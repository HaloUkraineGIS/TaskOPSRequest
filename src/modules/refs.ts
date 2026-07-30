import FeatureLayer from "@arcgis/core/layers/FeatureLayer";
import Query from "@arcgis/core/rest/support/Query";
import { REFS_OUT_FIELDS, REFS_URL, RefsRecord } from "../config";

let cache: Map<string, RefsRecord> | null = null;
let refsLayer: FeatureLayer | null = null;

/**
 * Завантажує ВЕСЬ довідник ReFS (до ~5000 записів — прийнятно для одного запиту)
 * і кешує його в пам'яті на весь час сесії вкладки. Кеш скидається лише при
 * перезавантаженні сторінки (F5), як і вимагалось.
 */
export async function loadRefsCache(): Promise<Map<string, RefsRecord>> {
  if (cache) return cache;

  refsLayer = new FeatureLayer({ url: REFS_URL });
  await refsLayer.load();

  const query = new Query({
    where: "1=1",
    outFields: [...REFS_OUT_FIELDS],
    returnGeometry: false,
    num: 6000,
    orderByFields: ["task_code ASC"]
  });

  const result = await refsLayer.queryFeatures(query);

  cache = new Map();
  for (const feature of result.features) {
    const attrs = feature.attributes as RefsRecord;
    if (!attrs.task_code) continue;
    if (
      attrs.latitude == null ||
      attrs.longitude == null ||
      Number.isNaN(Number(attrs.latitude)) ||
      Number.isNaN(Number(attrs.longitude))
    ) {
      // Пропускаємо записи без коректних координат — не зможемо поставити маркер
      continue;
    }
    cache.set(String(attrs.task_code), attrs);
  }

  return cache;
}

export function getRefsCache(): Map<string, RefsRecord> {
  if (!cache) {
    throw new Error("Довідник ReFS ще не завантажено. Викличте loadRefsCache() спочатку.");
  }
  return cache;
}

export function getAllTaskCodes(): string[] {
  return cache ? Array.from(cache.keys()) : [];
}

export function getRefsRecord(taskCode: string): RefsRecord | undefined {
  return cache?.get(taskCode);
}
