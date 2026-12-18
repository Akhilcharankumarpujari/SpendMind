const SVG_NS = 'http://www.w3.org/2000/svg';

// Each entry is an array of [tag, attrs] primitives using clean 24x24 Lucide-style geometry
const ICON_SHAPES = {
  dashboard: [
    ['rect', { x: '3', y: '3', width: '7', height: '9', rx: '1.5' }],
    ['rect', { x: '14', y: '3', width: '7', height: '5', rx: '1.5' }],
    ['rect', { x: '14', y: '12', width: '7', height: '9', rx: '1.5' }],
    ['rect', { x: '3', y: '16', width: '7', height: '5', rx: '1.5' }],
  ],
  transactions: [
    ['path', { d: 'M7 16V4m0 0L3 8m4-4l4 4' }],
    ['path', { d: 'M17 8v12m0 0l4-4m-4 4l-4-4' }],
  ],
  budgets: [
    ['path', { d: 'M12 2v10l8.66 5' }],
    ['circle', { cx: '12', cy: '12', r: '9' }],
  ],
  categories: [
    ['path', { d: 'M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z' }],
    ['circle', { cx: '7', cy: '7', r: '1.2' }],
  ],
  settings: [
    ['circle', { cx: '12', cy: '12', r: '3' }],
    ['path', { d: 'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09c-.66 0-1.25.4-1.51 1z' }],
  ],
  logout: [
    ['path', { d: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4' }],
    ['polyline', { points: '16 17 21 12 16 7' }],
    ['line', { x1: '21', y1: '12', x2: '9', y2: '12' }],
  ],
  menu: [
    ['line', { x1: '3', y1: '6', x2: '21', y2: '6' }],
    ['line', { x1: '3', y1: '12', x2: '21', y2: '12' }],
    ['line', { x1: '3', y1: '18', x2: '21', y2: '18' }],
  ],
  close: [
    ['line', { x1: '18', y1: '6', x2: '6', y2: '18' }],
    ['line', { x1: '6', y1: '6', x2: '18', y2: '18' }],
  ],
  plus: [
    ['line', { x1: '12', y1: '5', x2: '12', y2: '19' }],
    ['line', { x1: '5', y1: '12', x2: '19', y2: '12' }],
  ],
  'chevron-left': [['polyline', { points: '15 18 9 12 15 6' }]],
  'chevron-right': [['polyline', { points: '9 18 15 12 9 6' }]],
  download: [
    ['path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }],
    ['polyline', { points: '7 10 12 15 17 10' }],
    ['line', { x1: '12', y1: '15', x2: '12', y2: '3' }],
  ],
  edit: [
    ['path', { d: 'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7' }],
    ['path', { d: 'M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z' }],
  ],
  trash: [
    ['polyline', { points: '3 6 5 6 21 6' }],
    ['path', { d: 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6' }],
    ['path', { d: 'M10 11v6' }],
    ['path', { d: 'M14 11v6' }],
    ['path', { d: 'M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2' }],
  ],
  lock: [
    ['rect', { x: '3', y: '11', width: '18', height: '11', rx: '2' }],
    ['path', { d: 'M7 11V7a5 5 0 0 1 10 0v4' }],
  ],
  alert: [
    ['path', { d: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z' }],
    ['line', { x1: '12', y1: '9', x2: '12', y2: '13' }],
    ['line', { x1: '12', y1: '17', x2: '12.01', y2: '17' }],
  ],
  search: [
    ['circle', { cx: '11', cy: '11', r: '8' }],
    ['line', { x1: '21', y1: '21', x2: '16.65', y2: '16.65' }],
  ],
  wallet: [
    ['path', { d: 'M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1' }],
    ['path', { d: 'M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4' }],
  ],
  'trending-up': [
    ['polyline', { points: '23 6 13.5 15.5 8.5 10.5 1 18' }],
    ['polyline', { points: '17 6 23 6 23 12' }],
  ],
  'trending-down': [
    ['polyline', { points: '23 18 13.5 8.5 8.5 13.5 1 6' }],
    ['polyline', { points: '17 18 23 18 23 12' }],
  ],
  percent: [
    ['line', { x1: '19', y1: '5', x2: '5', y2: '19' }],
    ['circle', { cx: '6.5', cy: '6.5', r: '2.5' }],
    ['circle', { cx: '17.5', cy: '17.5', r: '2.5' }],
  ],
  more: [
    ['circle', { cx: '12', cy: '12', r: '1.5' }],
    ['circle', { cx: '19', cy: '12', r: '1.5' }],
    ['circle', { cx: '5', cy: '12', r: '1.5' }],
  ],

  // Category icons
  utensils: [
    ['path', { d: 'M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2' }],
    ['path', { d: 'M7 2v20' }],
    ['path', { d: 'M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7' }],
  ],
  car: [
    ['path', { d: 'M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2' }],
    ['circle', { cx: '6.5', cy: '16.5', r: '2.5' }],
    ['circle', { cx: '16.5', cy: '16.5', r: '2.5' }],
  ],
  zap: [['polygon', { points: '13 2 3 14 12 14 11 22 21 10 12 10 13 2' }]],
  bag: [
    ['path', { d: 'M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z' }],
    ['line', { x1: '3', y1: '6', x2: '21', y2: '6' }],
    ['path', { d: 'M16 10a4 4 0 0 1-8 0' }],
  ],
  heart: [
    ['path', { d: 'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z' }],
  ],
  briefcase: [
    ['rect', { x: '2', y: '7', width: '20', height: '14', rx: '2' }],
    ['path', { d: 'M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16' }],
  ],
  laptop: [
    ['rect', { x: '3', y: '4', width: '18', height: '12', rx: '2' }],
    ['line', { x1: '2', y1: '20', x2: '22', y2: '20' }],
  ],
  home: [
    ['path', { d: 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' }],
    ['polyline', { points: '9 22 9 12 15 12 15 22' }],
  ],
  plane: [
    ['path', { d: 'M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z' }],
  ],
  film: [
    ['rect', { x: '2', y: '2', width: '20', height: '20', rx: '2.18' }],
    ['line', { x1: '7', y1: '2', x2: '7', y2: '22' }],
    ['line', { x1: '17', y1: '2', x2: '17', y2: '22' }],
    ['line', { x1: '2', y1: '12', x2: '22', y2: '12' }],
  ],
  book: [
    ['path', { d: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20' }],
    ['path', { d: 'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z' }],
  ],
  gift: [
    ['polyline', { points: '20 12 20 22 4 22 4 12' }],
    ['rect', { x: '2', y: '7', width: '20', height: '5' }],
    ['line', { x1: '12', y1: '22', x2: '12', y2: '7' }],
    ['path', { d: 'M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z' }],
    ['path', { d: 'M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z' }],
  ],
  coffee: [
    ['path', { d: 'M18 8h1a4 4 0 0 1 0 8h-1' }],
    ['path', { d: 'M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z' }],
    ['line', { x1: '6', y1: '1', x2: '6', y2: '4' }],
    ['line', { x1: '10', y1: '1', x2: '10', y2: '4' }],
    ['line', { x1: '14', y1: '1', x2: '14', y2: '4' }],
  ],
  smartphone: [
    ['rect', { x: '5', y: '2', width: '14', height: '20', rx: '2' }],
    ['line', { x1: '12', y1: '18', x2: '12.01', y2: '18' }],
  ],
  shield: [['path', { d: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' }]],
  tag: [
    ['path', { d: 'M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z' }],
    ['circle', { cx: '7', cy: '7', r: '1.2' }],
  ],
};

export const CATEGORY_ICON_LIST = [
  'utensils',
  'car',
  'zap',
  'bag',
  'heart',
  'briefcase',
  'laptop',
  'home',
  'plane',
  'film',
  'book',
  'gift',
  'coffee',
  'smartphone',
  'shield',
  'tag',
];

export const CATEGORY_COLORS = [
  '#38BDF8',
  '#10B981',
  '#F43F5E',
  '#F59E0B',
  '#A855F7',
  '#EC4899',
  '#14B8A6',
  '#6366F1',
];

export function createIcon(name, className = 'icon') {
  const shapes = ICON_SHAPES[name] || ICON_SHAPES.tag;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', className);

  for (const [tag, attrs] of shapes) {
    const child = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      child.setAttribute(k, v);
    }
    svg.appendChild(child);
  }

  return svg;
}

export function brandLogo(className = 'brand-logo') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 28 28');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', className);

  const bg = document.createElementNS(SVG_NS, 'rect');
  bg.setAttribute('x', '0');
  bg.setAttribute('y', '0');
  bg.setAttribute('width', '28');
  bg.setAttribute('height', '28');
  bg.setAttribute('rx', '7');
  bg.setAttribute('fill', '#0F766E');

  // Clean white pulse + spark mark inside the rounded-square badge
  const pulse = document.createElementNS(SVG_NS, 'path');
  pulse.setAttribute('d', 'M5 15.5h4l2.5-6 4 9 2.5-4.5H23');
  pulse.setAttribute('stroke', '#FFFFFF');
  pulse.setAttribute('stroke-width', '2.2');
  pulse.setAttribute('stroke-linecap', 'round');
  pulse.setAttribute('stroke-linejoin', 'round');

  const spark = document.createElementNS(SVG_NS, 'circle');
  spark.setAttribute('cx', '20.5');
  spark.setAttribute('cy', '7.5');
  spark.setAttribute('r', '1.6');
  spark.setAttribute('fill', '#99F6E4');

  svg.append(bg, pulse, spark);
  return svg;
}
