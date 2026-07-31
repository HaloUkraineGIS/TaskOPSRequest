/**
 * Центральна конфігурація TaskOps Request.
 * Змінюйте тільки цей файл, якщо зміняться URL сервісів, Client ID, тощо.
 */

export const PORTAL_URL = "https://gis.htgoims.org/portal";

// OAuth 2.0 Application (Authorization Code Flow + PKCE, БЕЗ client secret —
// secret у SPA використовувати не можна, оскільки код виконується в браузері користувача).
export const OAUTH_APP_ID = "B20ugK5LdiIAs3Px";

// Готова Web Map, підготовлена в ArcGIS Enterprise
export const WEBMAP_ITEM_ID = "14392a78de604a73a2557a378afc2927";

// ReFS — довідник завдань (тільки читання)
export const REFS_URL =
  "https://gis-services.htgoims.org/arcgis/rest/services/ukraine/ukr_gis_task_mf_bac_cb/MapServer/0";

// WrFS — сервіс, у який пишемо нові заявки (читання + запис)
export const WRFS_URL =
  "https://gis-services.htgoims.org/arcgis/rest/services/ukraine/ukr_task_ops_request/FeatureServer/0";

// Зони відповідальності (полігони областей) — статичний довідковий шар,
// використовується для: 1) обов'язкового вибору зони у лівій панелі,
// 2) призумлення карти, 3) фільтрації task_code із ReFS по належності точки
// до полігону, 4) заповнення поля unit у WrFS.
export const ZONES_URL =
  "https://gis.htgoims.org/server/rest/services/Hosted/ukr_regional_operating_areas/FeatureServer/0";
export const ZONE_NAME_FIELD = "name";

// Поля, які підтягуються з ReFS автоматично (приховано) при виборі task_code
export const REFS_OUT_FIELDS = [
  "task_id",
  "task_code",
  "task_name",
  "task_type_name",
  "survey_date",
  "oblast",
  "rayon",
  "council",
  "locality",
  "area_surveyed_m2",
  "latitude",
  "longitude"
] as const;

export type RefsRecord = {
  task_id: number | string;
  task_code: string;
  task_name: string;
  task_type_name: string;
  survey_date: number | null; // esriFieldTypeDate -> epoch ms
  oblast: string;
  rayon: string;
  council: string;
  locality: string;
  area_surveyed_m2: number | null;
  latitude: number;
  longitude: number;
};

// Поля WrFS, які копіюються 1:1 з обраного запису ReFS (без task_code, він теж копіюється окремо)
export const WRFS_AUTO_FIELDS_FROM_REFS: (keyof RefsRecord)[] = [
  "task_id",
  "task_name",
  "task_type_name",
  "survey_date",
  "oblast",
  "rayon",
  "council",
  "locality",
  "area_surveyed_m2",
  "latitude",
  "longitude"
];

// Мітка кожного рядка заявки в UI (внутрішня модель, до відправки на сервер)
export interface TaskRow {
  rowId: string; // локальний тимчасовий id (crypto.randomUUID)
  task_code: string | null;
  refsData: RefsRecord | null;
  taskbook: boolean;
  casevac: boolean;
  resurvey: boolean;
  security_check: boolean;
  date_to: number | null; // epoch ms
  graphicObjectId?: number; // internal, для зв'язку з graphic на мапі
}

export const APP_TITLE = "TaskOps Request";
