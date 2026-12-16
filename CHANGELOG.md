# Changelog

All notable changes to Themis are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/). Until 1.0, minor versions (0.x.0) may include breaking changes; they're
listed under **Changed** or **Removed** with what to do.

## [Unreleased]

## [0.2.0] - 2026-12-16

### Added

- SearchField: a React Aria search box on the TextInput box, with an optional search icon and a round clear button
  that appears once something is typed (keeping its space). `icon` replaces the search icon; `clearContent` puts
  another icon in the clear button, or text (such as "Clear") as a subtle text button; `clearLabel` names an icon
  clear button. The icon area and the clear button grow to fit a bigger icon or drawing.
- Code (inline) and CodeBlock: Space Mono with Monokai colors on black in every theme, with a small JSON/TSX
  highlighter. New tokens: `color/monokai/*` primitives, `color/code/*` system tokens and `font/*/code`; every code
  color has at least 6.5:1 contrast.
- GradientTrack: gradient stops to move, add, select and remove. Pressing the track adds a stop; a selected middle
  stop gets a remove button, and Delete / Backspace removes it. `reserveRemoveSpace={false}` makes it compact.
- ColorRangeSlider `reserveSwatchSpace={false}`: no space above the track for the swatches, for a compact slider.
- DismissableTooltip: a tooltip with a close button, opened by the app next to a control (`triggerRef`). The button
  or Escape closes it; `closeOnInteractOutside` also closes it on a click or focus elsewhere. `closeIcon` /
  `closeLabel` change the button.
- Button and IconButton take a `ref` (e.g. for DismissableTooltip's `triggerRef`).
- Toast `children`: rich content under the heading and message, each piece hugging its content. `description` is
  optional when there's a heading.
- Toast `showTimer`: a 4px strip that drains over the timeout and pauses with it.
- Theme files: a JSON format (`themis.theme.json`, version 1) holding named themes, each with six colors, a border
  width, a radius and Google Fonts. `<ThemeProvider theme={config.themes.light}>` applies one; the fonts load
  automatically (`loadFonts={false}` to opt out). A JSON Schema ships as `themis-ds/theme.schema.json`.
- The color rules behind every Themis theme, in code: `deriveColorTokens` works out all 27 color tokens from six
  colors (hovers 7% darker, tints at 7%, muted text at 6:1, …), matching the Figma themes.
- `parseThemisConfig` (checks a theme file and lists every problem), `themeVariables`, `googleFontsHref`, and
  `rateThemeColors` / `contrastLevel` for AAA / AA / AA Large / Fail contrast ratings.
- Accordion `tone="danger"`: an error-colored header for a section of destructive actions, as in Figma.
- `SelectSeparator` and `ComboBoxSeparator`: a 1px divider between groups of options.
- `SelectItem` / `ComboBoxItem` `icon`: a decorative icon before the label.
- Select options with `onAction` (such as "Add new theme") run the action instead of becoming the value.
- Icon `external-link` (Lucide's, with a square-cornered box for radius none), for links that open elsewhere.
- Icon `menu` (Lucide's three lines, the "hamburger"), for a button that opens navigation or a menu.
- Icons `upload` and `download` (Lucide's, with a square-cornered tray for radius none), for sending and saving files.
- Tabs `isFullWidth`: the tabs share the row equally, 24px apart (Figma Tabs `full width`).
- ToggleButton `isDeselectable={false}`: for one of a set where one must always be chosen. While on, presses do
  nothing, and it shows no hover or press effect and keeps the default cursor.
- ToastRegion `topOffset`: extra space above top-corner toasts, such as a sticky header's height.
- Table `hideBorder`: no border around the table, for one inside an Accordion or Modal. Its rounded corners and the
  lines between rows stay (Figma Table `border` off).
- A "themis config" mode for radius (2/2/4/6px) and border width (1/2/3/3px), used by the config tool's own UI.
  It isn't a theme-file choice: `THEME_RADII` and `THEME_BORDER_WIDTHS` list the ones that are.
- `<ThemeProvider theme>` treats a theme's missing border width or radius as `medium`, so it no longer picks up an
  outer provider's.

### Changed

- Tooltip shows after 400ms of hover (was 700ms), and every corner keeps the theme's radius, with the arrow still
  pointing at the trigger's middle.
- Checkbox: the check draws from its short arm, left to right.
- IconButton: the icon area is at least its current size but grows to fit a bigger icon or drawing instead of
  squashing it.
- SegmentedControl items are tighter: 8px from each item's edge to its label (was 10px), 16px between labels.
- Tooltip's border (and its arrow's outline) is border/width/mandatory (was sm), as in Figma, so tooltips keep an
  outline in themes with no border width.
- Accordion content has 16px below it (was 8px), matching its sides, so a row of buttons at the end doesn't sit
  tight against the border.
- SegmentedControl corners follow Figma: small and medium are radius md (was sm), with the inset selected fill and
  hover tint at sm (was xs) so the two curves run parallel. Micro is unchanged.
- Primitives: `orange/500` is `#A35104`, as in Figma (the export was stale; components already used it).
- ColorField shows RGB, HSL and HSB codes as just the values (`122, 31, 235`, `226, 84%, 52%`): the format button
  already names the format, and `rgb(255, 255, 255)` didn't fit the box. Typing still accepts the full form, and
  percent signs are now optional (`226 84 52` in HSL).

### Fixed

- Toast: a toast that arrives while the region is hovered or focused waits too, instead of starting its timeout.
- UnitInput and ColorField: the divider before the unit / format is the box's border color, so it turns red with an
  error and gray when disabled (it took the text color), as in Figma.
- ColorField: choosing a color in the picker (or a new `value`) replaces an unreadable typed code and clears its
  error.
- `ActionMenuItem` with an `href` (a link) is no longer underlined.
- Table: its visually hidden column labels stay inside the table's scrolling frame, so a narrow layout no longer
  scrolls sideways.
- Icon `drawn={false}`: the line is hidden once it has drawn itself out. In Safari and every iOS browser, a round
  line cap left a dot behind, e.g. in an empty Checkbox.

### Removed

- The `inkling` color and font modes (`colorTheme: 'inkling'`, `fontTheme: 'inkling'`). They belonged to a separate
  project. Use a theme file (`ThemeProvider theme`) for a custom look instead.

## [0.1.0] - 2026-11-17

The first release: the base of the design system, matched to the Themis Figma library.

### Added

**Foundations**

- Design tokens exported from Figma variables (DTCG) and built into StyleX variables: color themes, fonts,
  typography (mobile and desktop), spacing, radius, border width, shadows, motion and system colors.
- `ThemeProvider`: switch each token collection's mode independently (color theme, font theme, radius, border width,
  shadows), and nest providers.
- Shared interaction behavior: a black-and-white dashed focus ring shown for keyboard focus only, 44px touch targets
  on touch screens, a 0.96 press shrink, hover tints from the State Layer tokens, and reduced-motion support.
- Contrast checking for every text-on-surface pair (`npm run contrast`), targeting WCAG AA.

**Components (33)**

- Actions: Button, IconButton, ToggleButton.
- Inputs: Checkbox, ComboBox, NumberInput, RadioGroup, Select, Slider, TextArea, TextInput, UnitInput.
- Selection: SegmentedControl, Switch.
- Color: ColorArea, ColorField, ColorPicker, ColorPickerSwatch, ColorRangeSlider, ColorSlider, ColorSwatch.
- Data display: Avatar, Chip, Icon, Table.
- Disclosure: Accordion. Navigation: Tabs. Feedback: Toast. Overlays: ActionMenu, Modal, Tooltip.
- Typography: Heading, Text.

All are built on React Aria Components, styled with StyleX tokens, and documented in Storybook with interaction and
accessibility tests.

**Icons**

- `Icon`: 27 icons from Lucide, drawn from Lucide's shape data. Lines follow the border width (capped per size), and
  with radius `none` they turn sharp, including hand-drawn sharp versions of settings, copy, heart, folder, trash and
  triangle-alert. Five sizes, 12–32px.

**Documentation and tooling**

- Storybook with a docs page per component (usage, anatomy, accessibility, tokens, motion and how code differs from
  Figma).
- `themis-manifest.json`: a machine-readable description of every component's props, tokens and Figma mapping,
  shipped as `themis-ds/manifest.json`.
- Figma Code Connect templates for every Figma component (Heading and Text are text styles there), so Dev Mode shows
  Themis code.

[Unreleased]: https://github.com/thejenbo/themis-ds/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/thejenbo/themis-ds/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/thejenbo/themis-ds/releases/tag/v0.1.0
