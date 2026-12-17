import { defineComponentDocs } from '../../docs/component-docs';

export default defineComponentDocs({
  name: 'Tooltip',
  status: 'beta',
  category: 'Overlays',
  summary: 'A short hint about a control, shown when it is hovered or focused, such as "Copy link" on an icon button.',
  base: {
    package: 'react-aria-components',
    component: 'Tooltip',
    docsUrl: 'https://react-spectrum.adobe.com/react-aria/Tooltip.html',
  },

  usage: {
    whenToUse: [
      'Naming an icon-only button visually ("Copy link"), alongside its aria-label.',
      'A short extra hint about a control, such as a keyboard shortcut.',
      'Dismissable: pointing out something new or changed next to a control, until the person closes it (`DismissableTooltip`).',
    ],
    whenNotToUse: [
      { scenario: 'Information people need to complete a task.', useInstead: 'visible help text' },
      { scenario: 'Anything with links, buttons or other controls.', useInstead: 'a Popover (coming later) or Modal' },
      { scenario: 'Explaining a form field\'s rules or errors.', useInstead: 'the field\'s description or error message' },
      { scenario: 'Content on touch screens: tooltips never show on touch.', useInstead: 'visible text' },
    ],
  },

  anatomy: [
    { part: 'Tooltip Trigger', description: 'Wraps the control and the tooltip (`TooltipTrigger`). The control must be focusable, such as a Button or IconButton.', required: true },
    { part: 'Tooltip Content', description: 'The box: background fill, border (border/width/mandatory, so it keeps an outline when border widths are "none"), radius md, drop shadow. At most 320px wide.', required: true },
    { part: 'Tooltip Heading', description: 'Optional short heading (`title`), label style.', required: false },
    { part: 'Text', description: 'The hint (`children`), body style.', required: true },
    { part: 'Close', description: 'Dismissable only (`DismissableTooltip`): a micro neutral subtle IconButton with an x, 8px (spacing.xs) from the top and end of the box, and 8px from the text. `closeIcon` and `closeLabel` change its icon and name; `showCloseButton={false}` hides it when the content has its own buttons that close the tip. In Figma it\'s the "Close" slot, shown by `dismissable`.', required: false },
    { part: 'Arrow', description: 'Points at the middle of the trigger. Joined to the box: the border runs around it.', required: true },
  ],

  variants: {
    placement: {
      top: 'Above the trigger, centered. The default.',
      bottom: 'Below the trigger, centered. For triggers at the top of the screen.',
      left: 'To the left, centered vertically.',
      right: 'To the right, centered vertically. Good for items in a side navigation.',
      'top start': 'Above, lined up with the trigger\'s start edge. For triggers near the left of the screen.',
      'top end': 'Above, lined up with the trigger\'s end edge. For triggers near the right of the screen.',
      'bottom start': 'Below, lined up with the trigger\'s start edge.',
      'bottom end': 'Below, lined up with the trigger\'s end edge.',
    },
  },

  accessibility: {
    providedByBase: [
      'The tooltip has role="tooltip" and is linked to the trigger with aria-describedby, so screen readers read it as the trigger\'s description.',
      'Shows on keyboard focus straight away, and on hover after a delay.',
      'Escape closes it without moving focus.',
      'The pointer can move from the trigger onto the tooltip without it closing (WCAG 1.4.13).',
      'Flips to the other side, or slides along, when there is no room.',
      'DismissableTooltip: a group named by its heading ("Tip" without one), and the control is described by its text. The close button is a real button.',
    ],
    keyboard: [
      { keys: 'Tab', action: 'Focusing the trigger shows the tooltip; moving away hides it.' },
      { keys: 'Escape', action: 'Hides the tooltip.' },
      { keys: 'Tab (dismissable)', action: 'Moves from the control to the close button, since the tooltip comes right after the control.' },
      { keys: 'Enter / Space / Escape (dismissable)', action: 'On the close button, or Escape anywhere in it or on the control: closes it. Focus inside it goes back to the control.' },
    ],
    requirements: [
      'Never put essential information only in a tooltip: it doesn\'t show on touch screens.',
      'An icon-only button still needs its own `aria-label`; the tooltip is read as a description, not a name.',
      'Keep it to plain text. Nothing inside a tooltip can be focused or clicked.',
      'The trigger must be focusable (Button, IconButton, ToggleButton). Don\'t put tooltips on disabled controls: they can\'t be focused.',
      'DismissableTooltip: render it right after its control, so it\'s next in the Tab order and read in order. Give a custom `closeIcon` a `closeLabel` that says what it does.',
    ],
  },

  guidelines: {
    do: [
      'Keep it to a few words, or one short sentence.',
      'Use a heading only when the hint needs a name, such as a keyboard shortcut under its action.',
      'Show a dismissable tooltip once, and remember that it was closed.',
      'Use `closeOnInteractOutside` when the hint shouldn\'t get in the way once someone moves on.',
      'Hide the close button (`showCloseButton={false}`) only when the tip closes another way: buttons in its content, such as "Got it" or a tour\'s "Next", or the app closing it after a few seconds. Escape still closes it.',
    ],
    dont: [
      'Repeat the trigger\'s visible label.',
      'Use tooltips for errors or confirmations.',
      'Show several dismissable tooltips at once.',
    ],
  },

  tokens: [
    'colorTheme/color.background',
    'colorTheme/color.text',
    'colorTheme/color.border',
    'spacing/spacing.2xs',
    'spacing/spacing.xs',
    'spacing/spacing.sm',
    'radius/border.radius.md',
    'borderWidth/border.width.mandatory',
    'shadows/drop shadow.x.default',
    'shadows/drop shadow.y.default',
    'shadows/drop shadow.blur.default',
    'shadows/drop shadow.color.default',
    'fontTheme/font.family.body',
    'typography/font.size.label',
    'typography/font.line height.label',
    'typography/font.size.sm',
    'typography/font.line height.sm',
    'typography/font.weight.semibold',
    'typography/font.weight.regular',
    'motion/duration.base',
    'motion/easing.standard',
  ],

  motion: [
    {
      trigger: 'Tooltip shows',
      property: 'Fades in and slides 4px (spacing.2xs) away from the trigger',
      duration: 'motion/duration.base',
      easing: 'motion/easing.standard',
      reducedMotion: 'Fades in, no movement.',
    },
    {
      trigger: 'Tooltip hides',
      property: 'Fades out',
      duration: 'motion/duration.base',
      easing: 'motion/easing.standard',
      reducedMotion: 'Unchanged.',
    },
    {
      trigger: 'Dismissable tooltip opens',
      property: 'As a Tooltip: fades in and slides 4px. It closes instantly.',
      duration: 'motion/duration.base',
      easing: 'motion/easing.standard',
      reducedMotion: 'Fades in, no movement.',
    },
  ],

  figma: {
    componentKey: null,
    url: 'https://www.figma.com/design/tRoAewIghL1YbnTio6fkkw/Themis-Design-System?node-id=2064-17480',
    properties: {
      placement: { figmaProperty: 'position', type: 'VARIANT' },
      title: { figmaProperty: 'heading', type: 'VARIANT' },
    },
    differences: [
      { topic: 'Delay', figma: 'Not shown.', code: 'Shows after 400ms of hover (React Aria\'s default is 1500ms) or straight away on keyboard focus. Change it per trigger with `TooltipTrigger delay`.', action: 'annotate-figma', done: '2026-11-13' },
      { topic: 'Spacing', figma: 'Not drawn.', code: '4px (spacing.2xs) from the trigger to the arrow tip.', action: 'annotate-figma', done: '2026-11-13' },
      { topic: 'Dismissable behavior', figma: '`dismissable` shows the "Close" slot.', code: '`DismissableTooltip`: the app opens it next to a control (`triggerRef`) and it stays until the close button or Escape closes it; with `closeOnInteractOutside` also a click outside, or focus leaving it and the control. It\'s rendered in place, after the control, for the Tab order.', action: 'annotate-figma', done: '2026-12-09' },
      { topic: 'Close slot content', figma: 'The "Close" slot takes anything.', code: 'The close button is always a micro IconButton; `closeIcon` changes its icon.', action: 'annotate-figma', done: '2026-12-09' },
      { topic: 'Width', figma: 'Hugs the example text.', code: 'Up to 320px, never closer than 16px to the screen edges; text wraps.', action: 'annotate-figma', done: '2026-11-13' },
    ],
  },

  related: ['IconButton', 'Button', 'Modal', 'Toast'],
  notes: [
    'Figma\'s `position` is `placement` in code, with the same values. Figma\'s `heading` is on when `title` is passed.',
    'Figma\'s `dismissable` is the `DismissableTooltip` component, which takes the same `title`, `placement` and text, plus `triggerRef`, `isOpen`/`onOpenChange`, `closeOnInteractOutside`, `showCloseButton`, `closeIcon` and `closeLabel`. React Aria\'s Tooltip can\'t hold a button, so it\'s placed with React Aria\'s `useOverlayPosition` instead, in the page rather than a portal. Don\'t put it inside a container that clips its overflow.',
    'The arrow always points at the middle of the trigger (React Aria\'s behavior). With start/end placements the box lines up with the trigger\'s edge, so on wide triggers the arrow sits further along the box. It stays at least 8px (spacing.xs) from the box\'s ends.',
    'Every corner keeps the theme\'s radius. Above or below, the arrow stays clear of the rounded corners: with start/end placements and a large radius, the box moves a few pixels past the trigger\'s edge so the arrow still points at its middle. Beside, a one-line tooltip is all curve at a large radius, so the arrow sits on the curve and its outline bends into it.',
  ],
});
