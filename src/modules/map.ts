import WebMap from "@arcgis/core/WebMap";
import MapView from "@arcgis/core/views/MapView";
import GraphicsLayer from "@arcgis/core/layers/GraphicsLayer";
import Graphic from "@arcgis/core/Graphic";
import Point from "@arcgis/core/geometry/Point";
import Polygon from "@arcgis/core/geometry/Polygon";
import LayerList from "@arcgis/core/widgets/LayerList";
import Expand from "@arcgis/core/widgets/Expand";
import { PORTAL_URL, WEBMAP_ITEM_ID } from "../config";

let view: MapView | null = null;
let taskMarkersLayer: GraphicsLayer | null = null;

const MARKER_SYMBOL = {
  type: "simple-marker",
  style: "circle",
  color: [0, 200, 210, 0.95],
  size: 14,
  outline: { color: [10, 20, 30, 1], width: 2 }
} as const;

const MARKER_SYMBOL_SAVED = {
  type: "simple-marker",
  style: "circle",
  color: [80, 210, 120, 0.95],
  size: 14,
  outline: { color: [10, 20, 30, 1], width: 2 }
} as const;

export async function initMap(container: HTMLDivElement): Promise<MapView> {
  const webmap = new WebMap({
    portalItem: { id: WEBMAP_ITEM_ID, portal: { url: PORTAL_URL } as any }
  });

  view = new MapView({
    container,
    map: webmap,
    ui: { components: ["zoom", "compass", "attribution"] }
  });

  await view.when();

  taskMarkersLayer = new GraphicsLayer({ title: "New task requests (draft)" });
  webmap.add(taskMarkersLayer);

  const layerList = new LayerList({ view });
  const layerListExpand = new Expand({
    view,
    content: layerList,
    expandTooltip: "Map layers",
    collapseTooltip: "Collapse layer list",
    expandIcon: "layers"
  });
  view.ui.add(layerListExpand, "top-right");

  return view;
}

/** Наближує карту до полігону обраної зони відповідальності. */
export function zoomToZone(geometry: Polygon): void {
  if (!view) return;
  view.goTo({ target: geometry }, { duration: 900, easing: "ease-in-out" }).catch(() => {
    /* ігноруємо AbortError при швидкому послідовному goTo */
  });
}

/**
 * Додає / оновлює маркер для рядка заявки на карті та наближує (zoom) до нього.
 */
export function upsertRowMarker(rowId: string, latitude: number, longitude: number, label: string): void {
  if (!view || !taskMarkersLayer) return;

  removeRowMarker(rowId);

  const point = new Point({ latitude, longitude });
  const graphic = new Graphic({
    geometry: point,
    symbol: MARKER_SYMBOL,
    attributes: { rowId },
    popupTemplate: {
      title: label,
      content: `Latitude: ${latitude.toFixed(6)}<br>Longitude: ${longitude.toFixed(6)}`
    }
  });

  taskMarkersLayer.add(graphic);

  view.goTo(
    { target: point, zoom: Math.max(view.zoom, 14) },
    { duration: 800, easing: "ease-in-out" }
  ).catch(() => {
    /* ігноруємо AbortError при швидкому послідовному goTo */
  });
}

export function removeRowMarker(rowId: string): void {
  if (!taskMarkersLayer) return;
  const existing = taskMarkersLayer.graphics.find((g) => g.attributes?.rowId === rowId);
  if (existing) taskMarkersLayer.remove(existing);
}

export function markRowAsSaved(rowId: string): void {
  if (!taskMarkersLayer) return;
  const existing = taskMarkersLayer.graphics.find((g) => g.attributes?.rowId === rowId);
  if (existing) existing.symbol = MARKER_SYMBOL_SAVED as any;
}

export function clearAllDraftMarkers(): void {
  taskMarkersLayer?.removeAll();
}

export function getView(): MapView | null {
  return view;
}
