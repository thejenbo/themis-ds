import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef, useState } from 'react';
import { expect, userEvent, waitFor } from 'storybook/test';

import { ThemeProvider } from '../../theme/ThemeProvider';
import { collectionModes } from '../../tokens/themes';
import { Button } from '../Button';
import { IconButton } from '../IconButton';
import { DismissableTooltip, type DismissableTooltipProps, Tooltip, type TooltipPlacement, TooltipTrigger } from './Tooltip';
import { Icon } from '../Icon';
import docs from './Tooltip.docs';

const PLACEMENTS: TooltipPlacement[] = ['top', 'bottom', 'left', 'right', 'top start', 'top end', 'bottom start', 'bottom end'];

const center = { display: 'grid', placeItems: 'center', minHeight: 260 } as const;

const meta = {
  title: 'Overlays/Tooltip',
  component: Tooltip,
  subcomponents: { TooltipTrigger, DismissableTooltip },
  tags: ['autodocs'],
  parameters: {
    themis: docs,
    docs: { description: { component: docs.summary }, story: { inline: false, height: '300px' } },
  },
  args: { children: 'Copy link', placement: 'top' },
  argTypes: {
    placement: { control: 'select', options: PLACEMENTS },
    title: { control: 'text' },
    children: { control: 'text' },
  },
  render: (args) => (
    <div style={center}>
      <TooltipTrigger>
        <IconButton aria-label="Copy link" variant="outline">
          <Icon name="copy" />
        </IconButton>
        <Tooltip {...args} />
      </TooltipTrigger>
    </div>
  ),
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Hover or focus the button. Use the controls for every prop, and the toolbar to switch themes. */
export const Playground: Story = {};

/** Open from the start, so you can see it without hovering. */
export const Open: Story = {
  args: { title: 'Copy link', children: 'Anyone with the link can view this page.' },
  render: (args) => (
    <div style={center}>
      <TooltipTrigger defaultOpen>
        <Button variant="outline" iconLeft={<Icon name="copy" />}>
          Share
        </Button>
        <Tooltip {...args} />
      </TooltipTrigger>
    </div>
  ),
};

/**
 * Interaction test: keyboard focus shows it at once and links it to the trigger; Escape hides it.
 * Measures Figma's box (40px for one line) and the 4px gap between the trigger and the arrow tip.
 */
export const Keyboard: Story = {
  tags: ['test-only', '!autodocs'],
  play: async ({ canvas }) => {
    const user = userEvent.setup();
    await user.tab();
    const trigger = canvas.getByRole('button', { name: 'Copy link' });
    await expect(trigger).toHaveFocus();
    const tooltip = await canvas.findByRole('tooltip');
    await expect(tooltip).toHaveTextContent('Copy link');
    await expect(trigger).toHaveAttribute('aria-describedby', tooltip.id);
    // Wait for the 4px entry slide to finish before measuring.
    await waitFor(() => expect(getComputedStyle(tooltip).transform).toBe('none'), { timeout: 3000 });
    const box = tooltip.getBoundingClientRect();
    const lineHeight = parseFloat(getComputedStyle(tooltip.lastElementChild!).lineHeight);
    await expect(Math.round(box.height)).toBe(Math.round(lineHeight + 16));
    const arrow = tooltip.querySelector('svg')!.getBoundingClientRect();
    // Arrow: 8px outside the box, base 4px inside, and the tip 4px above the trigger.
    await expect(Math.round(arrow.bottom - box.bottom)).toBe(8);
    await expect(Math.round(trigger.getBoundingClientRect().top - box.bottom)).toBe(12);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(canvas.queryByRole('tooltip')).toBeNull());
    await expect(trigger).toHaveFocus();
  },
};

/** Interaction test: hovering shows it after the delay, and the pointer can move onto the tooltip without it closing. */
export const Hover: Story = {
  tags: ['test-only', '!autodocs'],
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button', { name: 'Copy link' });
    // React Aria only treats hover as intentional once the pointer has been used on the page.
    await userEvent.click(document.body);
    await userEvent.hover(trigger);
    const tooltip = await canvas.findByRole('tooltip', {}, { timeout: 2000 });
    await userEvent.unhover(trigger);
    await userEvent.hover(tooltip);
    await new Promise((r) => setTimeout(r, 700));
    await expect(canvas.getByRole('tooltip')).toBeInTheDocument();
    await userEvent.unhover(tooltip);
    await waitFor(() => expect(canvas.queryByRole('tooltip')).toBeNull(), { timeout: 2000 });
  },
};

/** Long text wraps at 320px. */
export const LongText: Story = {
  args: {
    title: 'Sync paused',
    children: 'Changes on this device will upload when you reconnect. Nothing you have already saved is affected.',
  },
  render: Open.render,
  play: async ({ canvas }) => {
    const tooltip = await canvas.findByRole('tooltip');
    await expect(Math.round(tooltip.getBoundingClientRect().width)).toBe(320);
  },
};

/**
 * Every placement, each open, mirroring the Figma "Tooltip" frame. The arrow always points at the middle of the
 * trigger; with start/end placements the box lines up with the trigger's edge.
 */
export const Placements: Story = {
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen' },
  render: (args) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '120px 220px', padding: '96px 160px' }}>
      {PLACEMENTS.map((placement) => (
        <div key={placement} style={{ display: 'grid', placeItems: 'center' }}>
          <TooltipTrigger defaultOpen>
            <Button variant="outline">{placement}</Button>
            <Tooltip {...args} placement={placement} title={placement.includes(' ') ? 'Tooltip Heading' : undefined}>
              Some extra info
            </Tooltip>
          </TooltipTrigger>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const tooltips = await canvas.findAllByRole('tooltip');
    await expect(tooltips).toHaveLength(8);
    await document.fonts.ready;
    const offsets = () =>
      tooltips.map((tooltip) => {
        const t = document.querySelector(`[aria-describedby~="${tooltip.id}"]`)!.getBoundingClientRect();
        const a = tooltip.querySelector('svg')!.getBoundingClientRect();
        const vertical = a.height > a.width;
        const off = vertical ? a.top + a.height / 2 - (t.top + t.height / 2) : a.left + a.width / 2 - (t.left + t.width / 2);
        return `${tooltip.dataset.placement}: ${Math.abs(off) < 1 ? 'ok' : off.toFixed(1)}`;
      });
    // Every corner is rounded, and every arrow points at the middle of its trigger.
    for (const tooltip of tooltips) await expect(getComputedStyle(tooltip).borderBottomLeftRadius).not.toBe('0px');
    await waitFor(() => expect(offsets().filter((o) => !o.endsWith('ok'))).toEqual([]));
  },
};

/** Border width "none": the tooltip keeps its outline (border/width/mandatory, 1px there), as in Figma. */
export const NoBorderWidth: Story = {
  tags: ['!autodocs'],
  render: (args) => (
    <ThemeProvider modes={{ borderWidth: 'none' }}>
      <div style={{ padding: '24px 24px 120px' }}>
        <TooltipTrigger defaultOpen>
          <Button variant="outline">Share</Button>
          <Tooltip {...args} placement="bottom start">
            Some extra info
          </Tooltip>
        </TooltipTrigger>
      </div>
    </ThemeProvider>
  ),
  play: async ({ canvas }) => {
    const tooltip = await canvas.findByRole('tooltip');
    await expect(getComputedStyle(tooltip).borderTopWidth).toBe('1px');
    await expect(getComputedStyle(tooltip.querySelector('svg path:last-of-type')!).strokeWidth).toBe('1px');
  },
};

/**
 * Large radius, thin border: every corner keeps the radius. Above and below, the arrow stays clear of the curve (a
 * start or end box moves out a little so the arrow still points at the trigger's middle); beside, the arrow sits on
 * the curve and its outline bends into it.
 */
export const LargeRadius: Story = {
  tags: ['!autodocs'],
  render: (args) => (
    <ThemeProvider modes={{ radius: 'large', borderWidth: 'small' }}>
      <div style={{ display: 'flex', gap: 160, padding: '72px 140px' }}>
        {(['top start', 'bottom end', 'right'] as const).map((placement) => (
          <TooltipTrigger key={placement} defaultOpen>
            <IconButton aria-label={placement} variant="outline">
              <Icon name="copy" />
            </IconButton>
            <Tooltip {...args} placement={placement}>
              Copy link
            </Tooltip>
          </TooltipTrigger>
        ))}
      </div>
    </ThemeProvider>
  ),
  play: async ({ canvas }) => {
    const tooltips = (await canvas.findAllByRole('tooltip')) as HTMLElement[];
    const triggers = canvas.getAllByRole('button');
    await waitFor(() => expect(tooltips[0]!.querySelector('svg')).not.toBeNull());
    for (const [i, tooltip] of tooltips.entries()) {
      const style = getComputedStyle(tooltip);
      for (const corner of ['TopLeft', 'TopRight', 'BottomLeft', 'BottomRight'] as const) {
        await expect(style[`border${corner}Radius`]).toBe('20px');
      }
      // The arrow points at the trigger's middle.
      const arrow = tooltip.querySelector('svg')!.getBoundingClientRect();
      const trigger = triggers[i]!.getBoundingClientRect();
      if (i < 2) await expect(Math.abs(arrow.left + arrow.width / 2 - (trigger.left + trigger.width / 2))).toBeLessThan(1.5);
      else await expect(Math.abs(arrow.top + arrow.height / 2 - (trigger.top + trigger.height / 2))).toBeLessThan(1.5);
    }
    // Above and below, the arrow is clear of the 20px corners.
    const box = (i: number) => tooltips[i]!.getBoundingClientRect();
    const arrow = (i: number) => tooltips[i]!.querySelector('svg')!.getBoundingClientRect();
    await expect(arrow(0).left - box(0).left).toBeGreaterThanOrEqual(20);
    await expect(box(1).right - arrow(1).right).toBeGreaterThanOrEqual(20);
  },
};

/** Open in each color theme. */
export const ThemeMatrix: Story = {
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen' },
  render: (args) => (
    <div style={{ display: 'grid', gap: 16 }}>
      {collectionModes.colorTheme.map((theme) => (
        <ThemeProvider key={theme} modes={{ colorTheme: theme }}>
          <div style={{ padding: '24px 24px 120px', display: 'flex', gap: 24, alignItems: 'center' }}>
            <strong>{theme}</strong>
            <TooltipTrigger defaultOpen>
              <Button variant="outline">Share</Button>
              <Tooltip {...args} placement="bottom start" title="Tooltip Heading">
                Some extra info
              </Tooltip>
            </TooltipTrigger>
          </div>
        </ThemeProvider>
      ))}
    </div>
  ),
};

/** A Button with a DismissableTooltip after it, and a button that shows the tip again once it's closed. */
function DismissableDemo(props: Partial<DismissableTooltipProps>) {
  const ref = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(true);
  return (
    <div style={{ display: 'grid', placeItems: 'center', gap: 24, minHeight: 300, alignContent: 'center' }}>
      <div>
        <Button ref={ref} variant="outline" iconLeft={<Icon name="settings" />}>
          Settings
        </Button>
        <DismissableTooltip
          triggerRef={ref}
          isOpen={open}
          onOpenChange={setOpen}
          title="New"
          placement="bottom start"
          {...props}
        >
          {props.children ?? 'Your settings live here now.'}
        </DismissableTooltip>
      </div>
      <Button variant="subtle" onPress={() => setOpen(true)}>
        Show the tip again
      </Button>
    </div>
  );
}

/**
 * Dismissable: a hint with a close button, shown by the app next to a control (here, pointing out a new feature).
 * It stays until the close button or Escape closes it; Tab moves from the control to the close button. Use
 * `DismissableTooltip` with the control's ref.
 */
export const Dismissable: Story = {
  render: () => <DismissableDemo />,
};

/**
 * Interaction test: the close button's place, the control's description, Tab order, closing with the button (focus
 * goes back to the control) and with Escape on the control.
 */
export const DismissableKeyboard: Story = {
  tags: ['test-only', '!autodocs'],
  render: () => <DismissableDemo />,
  play: async ({ canvas }) => {
    const user = userEvent.setup();
    const tip = await canvas.findByRole('group', { name: 'New' });
    const trigger = canvas.getByRole('button', { name: 'Settings' });
    await expect(trigger).toHaveAccessibleDescription('New Your settings live here now.');
    // The close button sits spacing.xs (8px) from the top and end of the box, outside the border's inside edge.
    const close = canvas.getByRole('button', { name: 'Close' });
    await waitFor(() => expect(getComputedStyle(tip).transform).toBe('none'), { timeout: 3000 });
    const box = tip.getBoundingClientRect();
    const btn = close.getBoundingClientRect();
    await expect(Math.round(btn.top - box.top)).toBe(8);
    await expect(Math.round(box.right - btn.right)).toBe(8);
    // It stays when focus moves around, and Tab goes from the control to the close button.
    trigger.focus();
    await user.tab();
    await expect(close).toHaveFocus();
    await user.keyboard('{Enter}');
    await waitFor(() => expect(canvas.queryByRole('group', { name: 'New' })).toBeNull());
    await expect(trigger).toHaveFocus();
    await expect(trigger).not.toHaveAttribute('aria-describedby');
    // Show it again, and close it with Escape from the control.
    await user.click(canvas.getByRole('button', { name: 'Show the tip again' }));
    await canvas.findByRole('group', { name: 'New' });
    trigger.focus();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(canvas.queryByRole('group', { name: 'New' })).toBeNull());
  },
};

/**
 * Without the close button: the tip's own button closes it (`showCloseButton={false}`), as in a step-by-step tour.
 * The text runs to the box's padding on both sides.
 */
export const DismissableOwnButtons: Story = {
  render: () => {
    function Demo() {
      const ref = useRef<HTMLButtonElement>(null);
      const [open, setOpen] = useState(true);
      return (
        <div style={{ display: 'grid', placeItems: 'center', gap: 24, minHeight: 300, alignContent: 'center' }}>
          <div>
            <Button ref={ref} variant="outline">
              Help
            </Button>
            <DismissableTooltip triggerRef={ref} isOpen={open} onOpenChange={setOpen} title="Need a refresher?" showCloseButton={false}>
              <p style={{ margin: 0 }}>Tap Help anytime to see these tips again.</p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
                <Button size="micro" onPress={() => setOpen(false)}>
                  Got it
                </Button>
              </div>
            </DismissableTooltip>
          </div>
          <Button variant="subtle" onPress={() => setOpen(true)}>
            Show the tip again
          </Button>
        </div>
      );
    }
    return <Demo />;
  },
  play: async ({ canvas }) => {
    const user = userEvent.setup();
    const tip = await canvas.findByRole('group', { name: 'Need a refresher?' });
    await expect(canvas.queryByRole('button', { name: 'Close' })).toBeNull();
    // Same padding on both sides: spacing.sm (16px) from the outer edge, border included.
    const box = tip.getBoundingClientRect();
    const text = tip.querySelector('p')!.getBoundingClientRect();
    await expect(Math.round(text.left - box.left)).toBe(16);
    await expect(Math.round(box.right - text.right)).toBe(16);
    await user.click(canvas.getByRole('button', { name: 'Got it' }));
    await waitFor(() => expect(canvas.queryByRole('group', { name: 'Need a refresher?' })).toBeNull());
    // Escape still closes it.
    await user.click(canvas.getByRole('button', { name: 'Show the tip again' }));
    await canvas.findByRole('group', { name: 'Need a refresher?' });
    canvas.getByRole('button', { name: 'Help' }).focus();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(canvas.queryByRole('group', { name: 'Need a refresher?' })).toBeNull());
  },
};

/** Interaction test: the arrow sits on the side facing the control, for each side (here above and to the left). */
export const DismissableArrowSide: Story = {
  tags: ['test-only', '!autodocs'],
  render: () => (
    <div style={{ display: 'grid', gap: 160, paddingTop: 160, paddingLeft: 200 }}>
      <DismissableDemo title={undefined} placement="top" children="Above" />
      <DismissableDemo title={undefined} placement="left" children="To the left" />
    </div>
  ),
  play: async ({ canvas }) => {
    const tips = await canvas.findAllByRole('group', { name: 'Tip' });
    const above = tips[0]!;
    const left = tips[1]!;
    const arrowOf = (tip: HTMLElement) => (tip.firstElementChild as HTMLElement).getBoundingClientRect();
    await waitFor(() => expect(above).toHaveAttribute('data-placement', 'top'));
    await waitFor(() => expect(left).toHaveAttribute('data-placement', 'left'));
    // It pokes out of the box's bottom when the box is above its control, and out of its right side when it's to the left.
    await expect(arrowOf(above).bottom).toBeGreaterThan(above.getBoundingClientRect().bottom);
    await expect(arrowOf(left).right).toBeGreaterThan(left.getBoundingClientRect().right);
  },
};

/** Interaction test: one line is as tall as a one-line Tooltip, and stays put when you click elsewhere by default. */
export const DismissableStays: Story = {
  tags: ['test-only', '!autodocs'],
  render: () => <DismissableDemo title={undefined} placement="right" />,
  play: async ({ canvas }) => {
    const user = userEvent.setup();
    const tip = await canvas.findByRole('group', { name: 'Tip' });
    // As tall as a one-line Tooltip: the text line plus spacing.xs above and below (40px with 24px lines).
    const line = parseFloat(getComputedStyle(tip.querySelector('[id]')!).lineHeight);
    await expect(Math.round(tip.getBoundingClientRect().height)).toBe(Math.round(line + 16));
    await user.click(document.body);
    await user.tab();
    await user.tab();
    await new Promise((r) => setTimeout(r, 100));
    await expect(canvas.getByRole('group', { name: 'Tip' })).toBeInTheDocument();
  },
};

/**
 * Interaction test: with `closeOnInteractOutside`, a click outside closes it, and so does focus leaving it and its
 * control; clicking the control doesn't. A custom close icon and label replace the x.
 */
export const DismissableCloseOutside: Story = {
  tags: ['test-only', '!autodocs'],
  render: () => <DismissableDemo closeOnInteractOutside closeIcon={<Icon name="check" />} closeLabel="Got it" />,
  play: async ({ canvas }) => {
    const user = userEvent.setup();
    await canvas.findByRole('group', { name: 'New' });
    const close = canvas.getByRole('button', { name: 'Got it' });
    await expect(close.querySelector('svg')).not.toBeNull();
    const trigger = canvas.getByRole('button', { name: 'Settings' });
    await user.click(trigger);
    await expect(canvas.getByRole('group', { name: 'New' })).toBeInTheDocument();
    await user.click(document.body);
    await waitFor(() => expect(canvas.queryByRole('group', { name: 'New' })).toBeNull());
    // Focus leaving: Tab from the control, through the close button, out to the next button.
    await user.click(canvas.getByRole('button', { name: 'Show the tip again' }));
    await canvas.findByRole('group', { name: 'New' });
    trigger.focus();
    await user.tab();
    await expect(canvas.getByRole('button', { name: 'Got it' })).toHaveFocus();
    await user.tab();
    await waitFor(() => expect(canvas.queryByRole('group', { name: 'New' })).toBeNull());
  },
};
