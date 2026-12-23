// Mirrors the `brand` palette in tailwind.config.ts. Use Tailwind classes
// (e.g. `text-brand-navy`) wherever possible; import this only where a literal
// color value is required (inline styles, SVG presentation attributes, values
// passed through a component prop).
export const BRAND = {
  navy: '#102a56',
  navyDark: '#0a1a3a',
  green: '#2b801c',
  greenDark: '#226817',
  amber: '#f5a623',
  amberDark: '#d98b0f',
} as const;
