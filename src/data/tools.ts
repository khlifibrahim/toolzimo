// The single source of truth for every tool on Toolzimo.
// The header, the footer and the tool grids all read from this list.
// To add a tool: add one object here and create its page in src/pages/.
import type { IconName } from '../lib/icons';

export interface Tool {
  /** URL path segment, e.g. "hours-calculator" -> /hours-calculator */
  slug: string;
  /** Short name shown in the nav and on cards */
  name: string;
  /** One sentence shown on the tool card */
  description: string;
  /** Icon from src/lib/icons.ts */
  icon: IconName;
  /** Extra words the home page search matches (e.g. "shift", "pdf") */
  keywords: string;
  /** false = page not built yet: shown as "Coming soon", not linked */
  available: boolean;
}

export const tools: Tool[] = [
  {
    slug: 'hours-calculator',
    name: 'Hours Calculator',
    description: 'Add shifts, subtract breaks, and convert time to decimal hours.',
    icon: 'schedule',
    keywords: 'time shift break work timesheet',
    available: true,
  },
  {
    slug: 'hijri-converter',
    name: 'Hijri Converter',
    description: 'Convert dates between Hijri and Gregorian calendars instantly.',
    icon: 'calendarMonth',
    keywords: 'date islamic gregorian calendar',
    available: false,
  },
  {
    slug: 'image-to-pdf',
    name: 'Image to PDF',
    description: 'Combine JPG and PNG images into a single clean PDF.',
    icon: 'pictureAsPdf',
    keywords: 'jpg png photo converter document',
    available: false,
  },
];

export const availableTools = tools.filter((tool) => tool.available);
