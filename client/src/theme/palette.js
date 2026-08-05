/**
 * Single source of truth for the Hunar.pk brand + data-viz palettes.
 *
 * tailwind.config.js and the analytics dashboards both read from here, so a
 * brand change updates the CSS and the charts in one place and the two can
 * never drift apart.
 */

// Brand scales — the warm orange (primary) and green (secondary) families.
// Consumed by Tailwind as the `primary` / `secondary` colors, and by the
// recharts dashboards through `chart` below.
export const brand = {
  primary: {
    50: '#fdf6ec',
    100: '#faebd3',
    200: '#f3d4a3',
    300: '#ecb96b',
    400: '#e59f3f',
    500: '#d97f1f',
    600: '#b8631a',
    700: '#8f4a17',
    800: '#733c18',
    900: '#603317',
  },
  secondary: {
    50: '#f3f7f4',
    100: '#e1ebe3',
    200: '#c3d7c8',
    300: '#9dbca5',
    400: '#5c8a72',
    500: '#4a7a5e',
    600: '#3a624a',
    700: '#2f4f3c',
    800: '#284033',
    900: '#22362b',
  },
};

// Chart colors for the admin analytics dashboards.
//
// `primary` / `primaryDark` / `slate` / `grid` / `tick` are brand + neutral
// tokens so the charts follow the theme instead of hardcoding hex.
//
// `status` colors are *semantic*, not brand: they follow the universal status
// conventions (amber = waiting, blue = in progress, green = done, red =
// cancelled) so "Pending" reads the same on every page. Each entry pairs a
// chart hex with the matching Tailwind badge classes so the pie legend and the
// status badges in the table can never disagree.
export const chart = {
  primary: brand.primary[500],
  primaryDark: brand.primary[600],
  slate: '#64748b',
  grid: '#e5e7eb',
  tick: '#6b7280',
  status: {
    pending: { label: 'Pending', color: '#f59e0b', badge: 'bg-amber-100 text-amber-800' },
    confirmed: { label: 'Confirmed', color: '#3b82f6', badge: 'bg-blue-100 text-blue-800' },
    processing: { label: 'Processing', color: '#0ea5e9', badge: 'bg-sky-100 text-sky-800' },
    shipped: { label: 'Shipped', color: '#6366f1', badge: 'bg-indigo-100 text-indigo-800' },
    delivered: { label: 'Delivered', color: '#22c55e', badge: 'bg-green-100 text-green-800' },
    cancelled: { label: 'Cancelled', color: '#ef4444', badge: 'bg-red-100 text-red-800' },
  },
};
