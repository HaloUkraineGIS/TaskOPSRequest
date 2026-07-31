import FeatureLayer from "@arcgis/core/layers/FeatureLayer";
import Query from "@arcgis/core/rest/support/Query";
import Point from "@arcgis/core/geometry/Point";
import Polygon from "@arcgis/core/geometry/Polygon";
import * as geometryEngine from "@arcgis/core/geometry/geometryEngine";
import { ZONES_URL, ZONE_NAME_FIELD } from "../config";
import { getRefsCache } from "./refs";

export interface ZoneRecord {
  name: string;
  geometry: Polygon;
}

let zones: ZoneRecord[] = [];
let codesByZone: Map<string, Set<string>> = new Map();

/** Завантажує полігони зон відповідальності (координати у WGS84, як і lat/lon у ReFS). */
export async function loadZones(): Promise<ZoneRecord[]> {
  const layer = new FeatureLayer({ url: ZONES_URL });
  await layer.load();

  const query = new Query({
    where: "1=1",
    outFields: [ZONE_NAME_FIELD],
    returnGeometry: true,
    outSpatialReference: { wkid: 4326 } as __esri.SpatialReferenceProperties
  });

  const result = await layer.queryFeatures(query);
  zones = result.features
    .filter((f) => !!f.geometry && f.attributes?.[ZONE_NAME_FIELD])
    .map((f) => ({
      name: String(f.attributes[ZONE_NAME_FIELD]),
      geometry: f.geometry as Polygon
    }));

  return zones;
}

/**
 * Для кожної зони визначає, які task_code із кешу ReFS географічно потрапляють
 * у її полігон (point-in-polygon). Викликати ПІСЛЯ loadZones() і loadRefsCache().
 */
export function computeZoneTaskCodes(): void {
  const refsCache = getRefsCache();
  codesByZone = new Map();

  for (const zone of zones) {
    const codes = new Set<string>();
    for (const [code, record] of refsCache) {
      try {
        const point = new Point({
          latitude: record.latitude,
          longitude: record.longitude,
          spatialReference: { wkid: 4326 }
        });
        if (geometryEngine.contains(zone.geometry, point)) {
          codes.add(code);
        }
      } catch {
        // Пропускаємо точки з некоректною геометрією — не критично для решти
      }
    }
    codesByZone.set(zone.name, codes);
  }
}

export function getZones(): ZoneRecord[] {
  return zones;
}

export function getZoneGeometry(name: string): Polygon | undefined {
  return zones.find((z) => z.name === name)?.geometry;
}

export function getTaskCodesForZone(name: string): Set<string> {
  return codesByZone.get(name) ?? new Set();
}
