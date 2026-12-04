import { defineComponentDocs } from '../../docs/component-docs';

export default defineComponentDocs({
  name: 'GradientTrack',
  status: 'beta',
  category: 'Color',
  summary: 'The colors of a gradient along a track: stops you can move, add, select for editing and remove.',
  base: {
    package: 'react-aria-components',
    component: 'Slider',
    docsUrl: 'https://react-spectrum.adobe.com/react-aria/Slider.html',
  },

  usage: {
    whenToUse: [
      'Editing a gradient with two or more colors, together with controls for the selected stop\'s color (a hue ColorSlider and a ColorArea strip, or a ColorPicker).',
    ],
    whenNotToUse: [
      { scenario: 'A two-color gradient made from one channel, e.g. a range of hues.', useInstead: 'ColorRangeSlider with showSwatches' },
      { scenario: 'Picking a single color.', useInstead: 'ColorSlider or ColorArea' },
    ],
  },

  anatomy: [
    { part: 'Label and value', description: 'With `label`: the label and the number of colors (`showValue`, e.g. "3 colors"), label style, 8px above the track.', required: false },
    { part: 'Track', description: 'As ColorRangeSlider: a 16px pill with a border, painted with the gradient, each stop\'s color under its stop. Pressing it adds a stop (`copy` cursor).', required: true },
    { part: 'Stops', description: 'Square color thumbs (border/radius/md): the stop\'s color inside a white ring and a black border/width/mandatory outline, 28px (32px hovered, 36px while dragging).', required: true },
    { part: 'Selected stop', description: 'The stop the outside controls edit: 32px (34px hovered) with an outline 2px thicker (border/width/mandatory + primitives/border.width.2). No ring around it.', required: true },
    { part: 'Remove button', description: 'A micro neutral outline IconButton (×), 4px above a selected stop that isn\'t the first or last. Hidden while dragging. On touch screens its touch area is 44 × 34px and grows only sideways and up, never over the stop, and the stops sit above it, so a tap near a selected stop drags it rather than removing it. The track keeps 36px above it for the button unless `reserveRemoveSpace={false}`.', required: false },
  ],

  variants: {
    showValue: {
      true: 'With a `label`, the number of colors at the end of the label row. The default.',
      false: 'No value in the label row.',
    },
    reserveRemoveSpace: {
      true: 'The track is tall enough for the remove button. The default.',
      false: 'Compact: only as tall as the track, and the remove button sits over the space above it. Pair with no `label` for a track-only control.',
    },
  },

  accessibility: {
    providedByBase: [
      'Each stop is a native range input (role="slider"), named "Color stop 2 of 3" within the track\'s label, with its position announced as a percentage.',
      'Stops can\'t pass each other, so they stay in order.',
      'Without a `label` or `aria-label`, it\'s named "Gradient".',
    ],
    keyboard: [
      { keys: 'Tab', action: 'Moves between the stops (and to the remove button). Focusing a stop selects it.' },
      { keys: 'Left / Right arrow', action: 'Moves the focused stop by 1%.' },
      { keys: 'Page Down / Page Up', action: 'Moves it by 10%.' },
      { keys: 'Home / End', action: 'Moves it as far as it can go (the start, the end or its neighbor).' },
      { keys: 'Delete / Backspace', action: 'Removes the focused stop, unless it\'s the first or last; focus moves to the stop before it.' },
    ],
    requirements: [
      'Give it a visible `label`, or an `aria-label` that says what the gradient is for.',
      'Put the controls that edit the selected stop right after it, so keyboard users reach them next.',
      'Adding a stop by pressing the track needs a pointer; keyboard users can recolor and move the stops they have. Offer an "Add color" button if adding matters for them.',
    ],
  },

  guidelines: {
    do: [
      'Edit the selected stop\'s color with outside controls, and set it back through `value`.',
      'Save with `onChangeEnd`; `onChange` fires on every step of a drag.',
      'Use `gradientCss(stops, direction)` to paint whatever the gradient fills.',
      'With `reserveRemoveSpace={false}`, leave 36px clear above the track so the remove button doesn\'t cover anything.',
    ],
    dont: [
      'Remove stops by dragging them off the track: a selected stop has a remove button, which is easier to find.',
    ],
  },

  tokens: [
    'colorTheme/color.border',
    'colorTheme/color.text',
    'system/color.background-disabled-default',
    'system/color.background-disabled-inverse',
    'system/color.border-disabled',
    'primitives/color.grayscale.000',
    'primitives/color.grayscale.030',
    'primitives/color.grayscale.1000',
    'primitives/border.width.2',
    'spacing/spacing.xs',
    'spacing/spacing.2xs',
    'spacing/spacing.3xs',
    'radius/border.radius.full',
    'radius/border.radius.md',
    'borderWidth/border.width.sm',
    'borderWidth/border.width.mandatory',
    'borderWidth/border.width.focus ring',
    'fontTheme/font.family.body',
    'typography/font.size.label',
    'typography/font.line height.label',
    'typography/font.weight.semibold',
    'motion/duration.fast',
    'motion/easing.standard',
  ],

  motion: [
    {
      trigger: 'Hover, select or drag a stop',
      property: 'Stop grows (28 → 32px on hover or when selected, 34px selected and hovered, 36px while dragging)',
      duration: 'motion/duration.fast',
      easing: 'motion/easing.standard',
      reducedMotion: 'Changes size instantly.',
    },
  ],

  figma: {
    componentKey: null,
    url: 'https://www.figma.com/design/tRoAewIghL1YbnTio6fkkw/Themis-Design-System?node-id=2559-202',
    properties: {
      label: { figmaProperty: 'Label', type: 'TEXT' },
      showValue: { figmaProperty: 'showValue', type: 'BOOLEAN' },
      isDisabled: { figmaProperty: 'state', type: 'VARIANT', values: { true: 'disabled' } },
      reserveRemoveSpace: { figmaProperty: 'reserveRemoveSpace', type: 'VARIANT' },
    },
    differences: [],
  },

  related: ['ColorRangeSlider', 'ColorSlider', 'ColorArea'],
  notes: [
    'React Aria has no gradient editor, so this is React Aria\'s `Slider` with a thumb per stop. Adding (pressing the track) and removing (the button, or Delete) are Themis\'s own.',
    'A new stop takes the gradient\'s color at that point (mixed in RGB), in the color space of the stop before it.',
  ],
});
