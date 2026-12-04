import type { Meta, StoryObj } from '@storybook/react-vite';
import * as stylex from '@stylexjs/stylex';
import { useState } from 'react';
import type { Color } from 'react-aria-components';
import { expect, fn, userEvent, waitFor } from 'storybook/test';

import { ColorArea } from '../ColorArea';
import { ColorSlider } from '../ColorSlider';
import { GradientTrack, gradientCss, type GradientStop, type GradientStopValue } from './GradientTrack';
import docs from './GradientTrack.docs';

const STOPS: GradientStop[] = [
  { offset: 0, color: 'hsl(330, 90%, 70%)' },
  { offset: 0.45, color: 'hsl(270, 85%, 60%)' },
  { offset: 1, color: 'hsl(190, 85%, 45%)' },
];

const meta = {
  title: 'Color/GradientTrack',
  component: GradientTrack,
  tags: ['autodocs'],
  parameters: { themis: docs, docs: { description: { component: docs.summary } } },
  args: { label: 'Gradient', defaultValue: STOPS, defaultSelectedStop: 1, onChange: fn(), onChangeEnd: fn(), onSelectedStopChange: fn() },
  render: (args) => (
    <div style={{ maxWidth: 400 }}>
      <GradientTrack {...args} />
    </div>
  ),
} satisfies Meta<typeof GradientTrack>;

export default meta;
type Story = StoryObj<typeof meta>;

const stopsOf = (canvas: { getAllByRole: (role: string) => HTMLElement[] }) => canvas.getAllByRole('slider') as HTMLInputElement[];
const thumbOf = (input: HTMLElement) => input.closest('[data-gradient-stop]') as HTMLElement;

/** Drag a stop, press one to select it, press the track to add one. Use the controls for every prop. */
export const Playground: Story = {};

const shape = stylex.create({ strip: { aspectRatio: '400 / 74' } });

/**
 * With outside controls: a hue ColorSlider and a ColorArea strip edit the selected stop, and a preview shows the
 * gradient. Changing a stop's color is the app's job: set a new `value` with it.
 */
export const WithColorControls: Story = {
  render: () => {
    const [stops, setStops] = useState<GradientStop[]>(STOPS);
    const [selected, setSelected] = useState(1);
    const stop = (stops[selected] ?? stops[0]) as GradientStopValue;
    const setColor = (c: Color) => setStops(stops.map((s, i) => (i === selected ? { ...s, color: c } : s)));
    return (
      <div style={{ display: 'grid', gap: 24, maxWidth: 400 }}>
        <div aria-hidden="true" style={{ height: 80, borderRadius: 8, border: '2px solid', background: gradientCss(stops, '135deg') }} />
        <GradientTrack label="Gradient" value={stops} onChange={setStops} selectedStop={selected} onSelectedStopChange={setSelected} />
        <ColorSlider channel="hue" label="Hue" value={stop.color} onChange={setColor} />
        <ColorArea aria-label="Shade" value={stop.color} onChange={setColor} xstyle={shape.strip} />
      </div>
    );
  },
  play: async ({ canvas }) => {
    const user = userEvent.setup();
    const hue = canvas.getByRole('slider', { name: /hue/i });
    // The hue slider edits the selected (middle) stop.
    hue.focus();
    await user.keyboard('{ArrowRight}');
    await expect(hue).toHaveValue('271');
    // Selecting the first stop points the controls at it.
    await user.click(thumbOf(stopsOf(canvas)[0]!));
    await expect(hue).toHaveValue('330');
  },
};

/** Interaction test: pressing the track adds a stop there, colored as the gradient is, and selects it. */
export const AddStop: Story = {
  tags: ['test-only', '!autodocs'],
  play: async ({ args, canvas }) => {
    const user = userEvent.setup();
    const pill = thumbOf(stopsOf(canvas)[0]!).parentElement!.parentElement!;
    const box = pill.getBoundingClientRect();
    // Three quarters of the way along the stops' travel (half a stop in from each end).
    const x = box.left + 14 + (box.width - 28) * 0.75;
    await user.pointer({ keys: '[MouseLeft]', target: pill, coords: { clientX: x, clientY: box.top + box.height / 2 } });
    await waitFor(() => expect(stopsOf(canvas)).toHaveLength(4));
    const stops = stopsOf(canvas);
    await expect(stops[2]).toHaveValue('75');
    await expect(stops[2]).toHaveFocus();
    await expect(thumbOf(stops[2]!)).toHaveAttribute('data-selected');
    await expect(args.onSelectedStopChange).toHaveBeenLastCalledWith(2);
    const added = (args.onChangeEnd as ReturnType<typeof fn>).mock.lastCall![0] as GradientStopValue[];
    await expect(added).toHaveLength(4);
    // Between the purple (270°) and teal (190°) stops.
    const hue = added[2]!.color.toFormat('hsl').getChannelValue('hue');
    await expect(hue).toBeGreaterThan(190);
    await expect(hue).toBeLessThan(270);
    await expect(canvas.getByText('4 colors')).toBeInTheDocument();
  },
};

/**
 * Interaction test: a selected middle stop has a remove button above it, and Delete removes it from the keyboard; the
 * first and last stops have neither.
 */
export const RemoveStop: Story = {
  tags: ['test-only', '!autodocs'],
  play: async ({ args, canvas }) => {
    const user = userEvent.setup();
    const remove = canvas.getByRole('button', { name: 'Remove color stop 2' });
    const button = remove.getBoundingClientRect();
    const middle = thumbOf(stopsOf(canvas)[1]!).getBoundingClientRect();
    // Floating 4px above the selected stop, centered over it.
    await expect(Math.round(middle.top - button.bottom)).toBe(4);
    await expect(Math.abs(button.left + button.width / 2 - (middle.left + middle.width / 2))).toBeLessThan(1);
    // Its touch area (shown on touch screens) grows up and sideways from its bottom edge, never down over the stop.
    const area = getComputedStyle(remove, '::after');
    await expect(area.bottom).toBe('0px');
    await expect(area.height).toContain('34px');
    // The stops are stacked above it, so an overlap goes to dragging, not removing.
    const z = (el: Element) => Number(getComputedStyle(el).zIndex) || 0;
    await expect(z(thumbOf(stopsOf(canvas)[1]!))).toBeGreaterThan(z(remove.parentElement!));
    await user.click(remove);
    await waitFor(() => expect(stopsOf(canvas)).toHaveLength(2));
    // The stop before it is selected and focused; ends can't be removed.
    await expect(stopsOf(canvas)[0]).toHaveFocus();
    await expect(args.onSelectedStopChange).toHaveBeenLastCalledWith(0);
    await expect(canvas.queryByRole('button', { name: /remove/i })).toBeNull();
    await user.keyboard('{Delete}');
    await expect(stopsOf(canvas)).toHaveLength(2);
  },
};

/** Interaction test: Delete removes the focused middle stop; arrow keys move it but can't pass its neighbors. */
export const Keyboard: Story = {
  tags: ['test-only', '!autodocs'],
  args: { defaultSelectedStop: 0 },
  play: async ({ args, canvas }) => {
    const user = userEvent.setup();
    await user.tab();
    await user.tab();
    const middle = stopsOf(canvas)[1]!;
    await expect(middle).toHaveFocus();
    await expect(args.onSelectedStopChange).toHaveBeenLastCalledWith(1);
    await expect(middle).toHaveAccessibleName(expect.stringContaining('Color stop 2 of 3'));
    await user.keyboard('{ArrowRight}');
    await expect(middle).toHaveValue('46');
    await user.keyboard('{End}');
    await expect(middle).toHaveValue('100');
    await user.keyboard('{Backspace}');
    await waitFor(() => expect(stopsOf(canvas)).toHaveLength(2));
    await expect(stopsOf(canvas)[0]).toHaveFocus();
  },
};

/** Interaction test: the selected stop is bigger with a thicker outline; the others are 28px. */
export const Selected: Story = {
  tags: ['test-only', '!autodocs'],
  play: async ({ canvas }) => {
    const [first, middle] = stopsOf(canvas).map(thumbOf) as [HTMLElement, HTMLElement];
    await expect(Math.round(first.getBoundingClientRect().width)).toBe(28);
    await expect(Math.round(middle.getBoundingClientRect().width)).toBe(32);
    const border = (el: HTMLElement) => parseFloat(getComputedStyle(el).borderTopWidth);
    await expect(border(middle)).toBe(border(first) + 2);
    // Square, with the swatch radius.
    await expect(getComputedStyle(first).borderTopLeftRadius).not.toBe(getComputedStyle(first).width);
  },
};

/**
 * Compact: no label and no space kept for the remove button, so it's only as tall as its track. The button sits over
 * whatever is above, so keep 36px clear there.
 */
export const Compact: Story = {
  args: { label: undefined, reserveRemoveSpace: false, 'aria-label': 'Gradient' },
  render: (args) => (
    <div style={{ maxWidth: 400, paddingTop: 40 }}>
      <GradientTrack {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const middle = stopsOf(canvas)[1]!;
    const group = middle.closest('[role="group"]')!;
    const pill = thumbOf(middle).parentElement!.parentElement!;
    await expect(Math.round(group.getBoundingClientRect().height)).toBe(Math.round(pill.getBoundingClientRect().height));
    const remove = canvas.getByRole('button', { name: /remove/i });
    await expect(remove.getBoundingClientRect().bottom).toBeLessThanOrEqual(group.getBoundingClientRect().top);
  },
};

/** Disabled: gray track and stops; nothing can be selected, added or removed. */
export const Disabled: Story = {
  args: { isDisabled: true },
  play: async ({ canvas }) => {
    for (const input of stopsOf(canvas)) await expect(input).toBeDisabled();
    await expect(canvas.queryByRole('button')).toBeNull();
  },
};
