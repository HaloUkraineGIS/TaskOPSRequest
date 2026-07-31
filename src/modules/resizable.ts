export interface ResizeOptions {
  axis: "horizontal" | "vertical";
  min: number;
  max: number | (() => number);
}

/**
 * Робить `panel` таким, що можна змінювати розмір, перетягуючи `handle`.
 * axis "horizontal" змінює ширину (для бокової панелі), "vertical" — висоту
 * (для нижньої панелі, тягнучи за верхній край вгору/вниз).
 */
export function makeResizable(panel: HTMLElement, handle: HTMLElement, opts: ResizeOptions): void {
  let startSize = 0;
  let startPos = 0;

  const resolveMax = (): number => (typeof opts.max === "function" ? opts.max() : opts.max);

  const onPointerMove = (e: PointerEvent): void => {
    const delta = opts.axis === "horizontal" ? e.clientX - startPos : startPos - e.clientY;
    const newSize = Math.min(resolveMax(), Math.max(opts.min, startSize + delta));
    if (opts.axis === "horizontal") {
      panel.style.width = `${newSize}px`;
    } else {
      panel.style.height = `${newSize}px`;
    }
  };

  const onPointerUp = (): void => {
    document.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("pointerup", onPointerUp);
    document.body.classList.remove(opts.axis === "horizontal" ? "is-resizing-x" : "is-resizing-y");
  };

  handle.addEventListener("pointerdown", (e) => {
    if (handle.classList.contains("is-disabled")) return;
    startPos = opts.axis === "horizontal" ? e.clientX : e.clientY;
    const rect = panel.getBoundingClientRect();
    startSize = opts.axis === "horizontal" ? rect.width : rect.height;
    document.body.classList.add(opts.axis === "horizontal" ? "is-resizing-x" : "is-resizing-y");
    document.addEventListener("pointermove", onPointerMove);
    document.addEventListener("pointerup", onPointerUp);
    e.preventDefault();
  });
}
