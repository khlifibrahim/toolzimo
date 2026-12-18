// The single source of truth for every tool on Toolzimo.
// The header, the tool grid and (later) the sitemap all read from this list.
// To add a tool: add one object here and create its page in src/pages/.

export interface Tool {
  /** URL path segment, e.g. "hours-calculator" -> /hours-calculator */
  slug: string;
  /** Short name shown in the nav and on cards */
  name: string;
  /** One sentence shown on the tool card */
  description: string;
  /** Emoji used as a lightweight icon (no image request needed) */
  icon: string;
  /** false = page not built yet: shown as "Coming soon", not linked */
  available: boolean;
}

export const tools: Tool[] = [
  {
    slug: 'hours-calculator',
    name: 'Hours Calculator',
    description: 'Add or subtract time, count hours between two times, and total your work shifts.',
    icon: '⏱️',
    available: false,
  },
  {
    slug: 'hijri-converter',
    name: 'Hijri Converter',
    description: "Convert dates between Gregorian and Hijri, and see today's Hijri date.",
    icon: '🌙',
    available: false,
  },
  {
    slug: 'image-to-pdf',
    name: 'Image to PDF',
    description: 'Turn your photos into one PDF in your browser. Reorder pages and pick a page size.',
    icon: '📄',
    available: false,
  },
];

export const availableTools = tools.filter((tool) => tool.available);
