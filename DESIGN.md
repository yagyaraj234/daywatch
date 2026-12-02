# Daywatch design system

Daywatch is a ten-minute morning review. The first screen shows the reporting period, service filter, fleet totals, and the service with the largest rise in error rate.

## Reference

The inset workspace, compact page title, neutral surfaces, and blue primary controls follow the public [Worklist onboarding shell](https://worklist.in/onboarding). The compact header links the two pages. Daywatch uses its own mark, components, icons, and operations content.

## Tokens

The source of truth is [globals.css](src/app/globals.css). Use its CSS custom properties when adding a surface or control.

| Role | Tokens | Application |
| --- | --- | --- |
| Canvas and surfaces | `--bg` #fafafa, `--surface` #fff, `--surface-2` #f4f4f5, `--line` #e4e4e7 | Frame, white workspace, secondary fills, and dividers |
| Text | `--fg` #171717, `--muted` #52525b, `--faint` #71717a | Primary values, supporting copy, and icons |
| Action | `--accent` #2563eb, `--accent-ink`, `--accent-soft`, `--accent-line` | Focus, navigation, latest-week bars, and finding panel |
| Button | `--btn-from`, `--btn-to`, `--btn-rim`, `--on-accent` | Blue gradient with a darker top stop for white-label contrast |
| Data | `--chart-base`, `--warning`, `--warning-soft`, `--success` | Earlier readings, partial coverage, and signed changes |
| Type | `--font-sans`, `--font-mono`, `--text-xs`, `--text-sm`, `--text-section`, `--text-title` | Locally served Geist, monospace chart ticks, 12px captions, 14px controls, 16px section titles, and 22px page titles |
| Shape and spacing | `--s1` through `--s6`, `--s8`, `--radius-sm`, `--radius`, `--radius-lg`, `--shadow`, `--button-shadow` | 4px spacing scale, 6px navigation corners, 10px cards and controls, 14px workspace frame |

## Components and behavior

- **Workspace** holds the brand, page navigation, API link and content. Morning review and Usage records keep the selected service when moving between pages. The active link uses `aria-current="page"`. On phones the links occupy a second header row. The content pane owns vertical scrolling. A skip link focuses the main content.
- **Usage records** pairs a labeled search field with a submit button. The table scrolls inside its card and shows up to 25 records per page. The result count and page controls stay below the table.
- **Metric** pairs an outline icon and label with a tabular value and a short explanation. Three columns become stacked rows on phones.
- **Charts** offers line and bar views of daily error rates, with recent readings in blue. Missing rates create gaps. Partial days have a coverage note and an amber mark when a rate is available. The pie shows the latest week’s failures by service across the fleet, or by observed day within a selected service. **View data** swaps the plot for a keyboard-scrollable table in the same frame.
- **Service filter** uses a Radix Select styled with the dashboard tokens. Its portaled menu supports keyboard navigation, typeahead, and Escape.
- **Morning finding** uses the tinted panel for evidence and one primary action. Drilldown returns keyboard focus to the service selector. Filters survive refresh and browser navigation.
- **Service breakdown** keeps identifiers left-aligned and numbers right-aligned. Signed values and explicit incomplete labels convey direction and coverage. The table scrolls inside the card with sticky column headings.

Shared components live in [ui.tsx](src/app/ui.tsx). Reporting components live in [dashboard.tsx](src/app/dashboard.tsx). Use native buttons and links for actions and navigation. Geist’s license is included with the [font](src/app/fonts/OFL.txt).
