const SVG_NS = "http://www.w3.org/2000/svg";

export type IconName =
  | "shield"
  | "bolt"
  | "sun"
  | "moon"
  | "monitor"
  | "close"
  | "plus"
  | "check"
  | "alert"
  | "link"
  | "image"
  | "banner"
  | "star"
  | "external"
  | "code"
  | "layout-list"
  | "layout-ranked"
  | "layout-tier"
  | "layout-grid"
  | "layout-shelf"
  | "type-movies"
  | "type-tv"
  | "type-music"
  | "type-books"
  | "type-games"
  | "type-places"
  | "type-mixed"
  | "type-checklist"
  | "type-products"
  | "type-links"
  | "type-fitness"
  | "type-other";

interface SvgShape {
  tag: "path" | "rect" | "circle" | "line" | "polyline";
  attrs: Record<string, string>;
}

const ICONS: Record<IconName, SvgShape[]> = {
  shield: [
    { tag: "path", attrs: { d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" } },
    { tag: "polyline", attrs: { points: "9 12 11 14 15 10" } },
  ],
  bolt: [{ tag: "path", attrs: { d: "M13 2L3 14h9l-1 8 10-12h-9l1-8z" } }],
  sun: [
    { tag: "circle", attrs: { cx: "12", cy: "12", r: "4" } },
    {
      tag: "path",
      attrs: {
        d: "M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41",
      },
    },
  ],
  moon: [{ tag: "path", attrs: { d: "M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z" } }],
  monitor: [
    { tag: "rect", attrs: { x: "2", y: "3", width: "20", height: "14", rx: "2" } },
    { tag: "line", attrs: { x1: "8", y1: "21", x2: "16", y2: "21" } },
    { tag: "line", attrs: { x1: "12", y1: "17", x2: "12", y2: "21" } },
  ],
  close: [
    { tag: "line", attrs: { x1: "18", y1: "6", x2: "6", y2: "18" } },
    { tag: "line", attrs: { x1: "6", y1: "6", x2: "18", y2: "18" } },
  ],
  plus: [
    { tag: "line", attrs: { x1: "12", y1: "5", x2: "12", y2: "19" } },
    { tag: "line", attrs: { x1: "5", y1: "12", x2: "19", y2: "12" } },
  ],
  check: [{ tag: "polyline", attrs: { points: "20 6 9 17 4 12" } }],
  alert: [
    { tag: "circle", attrs: { cx: "12", cy: "12", r: "10" } },
    { tag: "line", attrs: { x1: "12", y1: "8", x2: "12", y2: "12" } },
    { tag: "line", attrs: { x1: "12", y1: "16", x2: "12.01", y2: "16" } },
  ],
  link: [
    { tag: "path", attrs: { d: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" } },
    { tag: "path", attrs: { d: "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" } },
  ],
  image: [
    { tag: "rect", attrs: { x: "3", y: "3", width: "18", height: "18", rx: "2" } },
    { tag: "circle", attrs: { cx: "8.5", cy: "8.5", r: "1.5" } },
    { tag: "polyline", attrs: { points: "21 15 16 10 5 21" } },
  ],
  banner: [
    { tag: "rect", attrs: { x: "2", y: "5", width: "20", height: "14", rx: "2" } },
    { tag: "circle", attrs: { cx: "7.5", cy: "10", r: "1.5" } },
    { tag: "polyline", attrs: { points: "22 16 16.5 11 9 19" } },
  ],
  star: [
    {
      tag: "path",
      attrs: {
        d: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
      },
    },
  ],
  external: [
    { tag: "path", attrs: { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" } },
    { tag: "polyline", attrs: { points: "15 3 21 3 21 9" } },
    { tag: "line", attrs: { x1: "10", y1: "14", x2: "21", y2: "3" } },
  ],
  code: [
    { tag: "polyline", attrs: { points: "16 18 22 12 16 6" } },
    { tag: "polyline", attrs: { points: "8 6 2 12 8 18" } },
  ],
  "layout-list": [
    { tag: "line", attrs: { x1: "8", y1: "6", x2: "21", y2: "6" } },
    { tag: "line", attrs: { x1: "8", y1: "12", x2: "21", y2: "12" } },
    { tag: "line", attrs: { x1: "8", y1: "18", x2: "21", y2: "18" } },
    { tag: "circle", attrs: { cx: "4", cy: "6", r: "1" } },
    { tag: "circle", attrs: { cx: "4", cy: "12", r: "1" } },
    { tag: "circle", attrs: { cx: "4", cy: "18", r: "1" } },
  ],
  "layout-ranked": [
    { tag: "line", attrs: { x1: "10", y1: "6", x2: "21", y2: "6" } },
    { tag: "line", attrs: { x1: "10", y1: "12", x2: "21", y2: "12" } },
    { tag: "line", attrs: { x1: "10", y1: "18", x2: "21", y2: "18" } },
    { tag: "path", attrs: { d: "M4 6h1v4" } },
    { tag: "path", attrs: { d: "M4 10h2" } },
    { tag: "path", attrs: { d: "M6 18H4c0-1 2-2 2-3s-1-1.5-2-1" } },
  ],
  "layout-tier": [
    { tag: "rect", attrs: { x: "3", y: "4", width: "18", height: "4", rx: "1" } },
    { tag: "rect", attrs: { x: "3", y: "10", width: "18", height: "4", rx: "1" } },
    { tag: "rect", attrs: { x: "3", y: "16", width: "18", height: "4", rx: "1" } },
    { tag: "line", attrs: { x1: "8", y1: "4", x2: "8", y2: "20" } },
  ],
  "layout-grid": [
    { tag: "rect", attrs: { x: "3", y: "3", width: "7", height: "7", rx: "1.5" } },
    { tag: "rect", attrs: { x: "14", y: "3", width: "7", height: "7", rx: "1.5" } },
    { tag: "rect", attrs: { x: "3", y: "14", width: "7", height: "7", rx: "1.5" } },
    { tag: "rect", attrs: { x: "14", y: "14", width: "7", height: "7", rx: "1.5" } },
  ],
  "layout-shelf": [
    { tag: "rect", attrs: { x: "4", y: "4", width: "4", height: "12", rx: "1" } },
    { tag: "rect", attrs: { x: "10", y: "6", width: "4", height: "10", rx: "1" } },
    { tag: "rect", attrs: { x: "16", y: "3", width: "4", height: "13", rx: "1" } },
    { tag: "line", attrs: { x1: "2", y1: "20", x2: "22", y2: "20" } },
  ],
  "type-movies": [
    { tag: "rect", attrs: { x: "2", y: "4", width: "20", height: "16", rx: "2" } },
    { tag: "line", attrs: { x1: "7", y1: "4", x2: "7", y2: "20" } },
    { tag: "line", attrs: { x1: "17", y1: "4", x2: "17", y2: "20" } },
    { tag: "line", attrs: { x1: "2", y1: "12", x2: "22", y2: "12" } },
  ],
  "type-tv": [
    { tag: "rect", attrs: { x: "2", y: "7", width: "20", height: "14", rx: "2" } },
    { tag: "polyline", attrs: { points: "17 2 12 7 7 2" } },
  ],
  "type-music": [
    { tag: "path", attrs: { d: "M9 18V5l12-2v13" } },
    { tag: "circle", attrs: { cx: "6", cy: "18", r: "3" } },
    { tag: "circle", attrs: { cx: "18", cy: "16", r: "3" } },
  ],
  "type-books": [
    { tag: "path", attrs: { d: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20" } },
    { tag: "path", attrs: { d: "M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" } },
  ],
  "type-games": [
    {
      tag: "rect",
      attrs: { x: "2", y: "6", width: "20", height: "12", rx: "4" },
    },
    { tag: "line", attrs: { x1: "6", y1: "12", x2: "10", y2: "12" } },
    { tag: "line", attrs: { x1: "8", y1: "10", x2: "8", y2: "14" } },
    { tag: "circle", attrs: { cx: "15.5", cy: "11", r: "0.8" } },
    { tag: "circle", attrs: { cx: "17.5", cy: "13", r: "0.8" } },
  ],
  "type-places": [
    { tag: "path", attrs: { d: "M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" } },
    { tag: "circle", attrs: { cx: "12", cy: "10", r: "3" } },
  ],
  "type-mixed": [
    { tag: "rect", attrs: { x: "3", y: "3", width: "8", height: "8", rx: "1.5" } },
    { tag: "circle", attrs: { cx: "17", cy: "7", r: "4" } },
    { tag: "path", attrs: { d: "M7 14l4 7H3l4-7z" } },
    { tag: "rect", attrs: { x: "13", y: "14", width: "8", height: "7", rx: "1.5" } },
  ],
  "type-checklist": [
    { tag: "polyline", attrs: { points: "9 11 12 14 22 4" } },
    { tag: "path", attrs: { d: "M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" } },
  ],
  "type-products": [
    { tag: "path", attrs: { d: "M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" } },
    { tag: "line", attrs: { x1: "3", y1: "6", x2: "21", y2: "6" } },
    { tag: "path", attrs: { d: "M16 10a4 4 0 0 1-8 0" } },
  ],
  "type-links": [
    { tag: "path", attrs: { d: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" } },
    { tag: "path", attrs: { d: "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" } },
  ],
  "type-fitness": [{ tag: "path", attrs: { d: "M6 7v10M18 7v10M3 9v6M21 9v6M6 12h12" } }],
  "type-other": [
    { tag: "path", attrs: { d: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" } },
    { tag: "polyline", attrs: { points: "14 2 14 8 20 8" } },
    { tag: "line", attrs: { x1: "8", y1: "13", x2: "16", y2: "13" } },
    { tag: "line", attrs: { x1: "8", y1: "17", x2: "13", y2: "17" } },
  ],
};

/** Creates a CSP/AMO-safe inline SVG icon (uses createElementNS, zero innerHTML). */
export function icon(name: IconName, size = 15, className = "svg-ico"): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.9");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  if (className) svg.setAttribute("class", className);

  for (const shape of ICONS[name]) {
    const el = document.createElementNS(SVG_NS, shape.tag);
    for (const [k, v] of Object.entries(shape.attrs)) {
      el.setAttribute(k, v);
    }
    svg.append(el);
  }
  return svg;
}
