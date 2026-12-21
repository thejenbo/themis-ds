import type { Meta, StoryObj } from '@storybook/react-vite';
import { type ReactNode, useState } from 'react';
import { expect, fn, userEvent, waitFor } from 'storybook/test';

import { ThemeProvider } from '../../theme/ThemeProvider';
import { collectionModes } from '../../tokens/themes';
import { Button } from '../Button';
import { Text } from '../Text';
import {
  createToastQueue,
  Toast,
  type ToastOptions,
  type ToastPlacement,
  ToastPreview,
  ToastRegion,
  type ToastTone,
} from './Toast';
import docs from './Toast.docs';

/** Heading line + message line + Figma's padding (xs top and bottom) and gap (xs): 72px on mobile. */
const headingHeight = (toast: HTMLElement) => {
  const lh = (id: string | null) => parseFloat(getComputedStyle(document.getElementById(id!)!).lineHeight);
  return Math.round(lh(toast.getAttribute('aria-labelledby')) + lh(toast.getAttribute('aria-describedby')) + 24);
};

const TONES: ToastTone[] = ['info', 'brand', 'success', 'warning', 'danger'];
const PLACEMENTS: ToastPlacement[] = ['bottom-right', 'bottom-left', 'top-right', 'top-left'];

/** A button that shows toasts in its own queue and region, so stories don't share toasts. */
function Demo({
  options,
  placement,
  topOffset,
  label = 'Show toast',
  children,
}: {
  options: ToastOptions | (() => ToastOptions);
  placement?: ToastPlacement;
  topOffset?: string;
  label?: string;
  children?: ReactNode;
}) {
  const [queue] = useState(() => createToastQueue());
  return (
    <div style={{ display: 'grid', gap: 16, justifyItems: 'start' }}>
      {children}
      <Button onPress={() => queue.show(typeof options === 'function' ? options() : options)}>{label}</Button>
      <ToastRegion queue={queue} placement={placement} topOffset={topOffset} />
    </div>
  );
}

const meta = {
  title: 'Feedback/Toast',
  component: Toast,
  tags: ['autodocs'],
  parameters: {
    themis: docs,
    docs: { description: { component: docs.summary }, story: { inline: false, height: '320px' } },
  },
  args: {
    tone: 'info',
    title: 'Changes saved',
    description: 'Your profile is up to date.',
  },
  argTypes: {
    tone: { control: 'inline-radio', options: TONES },
    title: { control: 'text' },
    description: { control: 'text' },
    icon: { control: 'boolean' },
    action: { control: false },
    children: { control: false },
    showTimer: { control: 'boolean' },
  },
} satisfies Meta<typeof Toast>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Use the controls to change the preview, then press the button to show it as a real toast in the bottom right.
 * In an app: `toast.show({ title, description, tone })`, plus one `<ToastRegion />` near the root.
 */
export const Playground: Story = {
  render: (args) => (
    <Demo options={args}>
      <ToastPreview id="playground" {...args} />
    </Demo>
  ),
};

/** Interaction test: the toast appears in a "Notifications" landmark, is announced, and × closes it. */
export const ShowAndClose: Story = {
  tags: ['test-only', '!autodocs'],
  render: (args) => <Demo options={{ ...args, timeout: null, onClose: onCloseSpy }} />,
  play: async ({ canvas }) => {
    onCloseSpy.mockClear();
    await userEvent.click(canvas.getByRole('button', { name: 'Show toast' }));
    const region = await canvas.findByRole('region', { name: /notification/i });
    const toast = await canvas.findByRole('alertdialog', { name: 'Info: Changes saved' });
    await expect(region).toContainElement(toast);
    await expect(toast).toHaveAccessibleDescription('Your profile is up to date.');
    await expect(toast.querySelector('[role="alert"]')).not.toBeNull();
    // Figma: 72px with a heading on mobile (two lines, xs padding and gap).
    await expect(Math.round(toast.getBoundingClientRect().height)).toBe(headingHeight(toast));
    await userEvent.click(canvas.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(canvas.queryByRole('alertdialog')).toBeNull());
    await expect(onCloseSpy).toHaveBeenCalledTimes(1);
  },
};
const onCloseSpy = fn();

/** Interaction test: the action runs and closes the toast; toasts with an action keep their × even if asked not to. */
export const WithAction: Story = {
  args: { tone: 'danger', title: 'Project deleted', description: 'Moved to the bin.' },
  render: (args) => (
    <Demo options={{ ...args, showCloseButton: false, action: { label: 'Undo', onAction: onActionSpy } }} label="Delete project" />
  ),
  play: async ({ canvas }) => {
    onActionSpy.mockClear();
    await userEvent.click(canvas.getByRole('button', { name: 'Delete project' }));
    const toast = await canvas.findByRole('alertdialog', { name: 'Error: Project deleted' });
    // No timeout (danger + action), so the close button can't be hidden.
    await expect(canvas.getByRole('button', { name: 'Close' })).toBeInTheDocument();
    await expect(Math.round(toast.getBoundingClientRect().height)).toBe(headingHeight(toast));
    await userEvent.click(canvas.getByRole('button', { name: 'Undo' }));
    await expect(onActionSpy).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(canvas.queryByRole('alertdialog')).toBeNull());
  },
};
const onActionSpy = fn();

/** Interaction test: info, brand, success and warning toasts close by themselves after 5 seconds. */
export const ClosesAfterFiveSeconds: Story = {
  tags: ['test-only', '!autodocs'],
  args: { tone: 'success', title: undefined, description: 'Invite sent.' },
  render: (args) => <Demo options={{ ...args, timeout: 1000, showCloseButton: false }} />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show toast' }));
    // Without a heading, the message names the toast.
    const toast = await canvas.findByRole('alertdialog', { name: 'Success: Invite sent.' });
    await expect(Math.round(toast.getBoundingClientRect().height)).toBe(48);
    // It closes by itself, so the × may be hidden.
    await expect(canvas.queryByRole('button', { name: 'Close' })).toBeNull();
    const shownAt = Date.now();
    await waitFor(() => expect(canvas.queryByRole('alertdialog')).toBeNull(), { timeout: 8000 });
    // The 1000ms asked for is raised to the 5 second minimum.
    await expect(Date.now() - shownAt).toBeGreaterThanOrEqual(4500);
  },
};

/** Up to 3 toasts at once, 8px apart, newest nearest the edge. Press the button a few times. */
export const Stacking: Story = {
  render: (args) => {
    let n = 0;
    return <Demo options={() => ({ ...args, timeout: null, title: `Upload ${++n} finished` })} label="Show another toast" />;
  },
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'Show another toast' });
    for (let i = 0; i < 4; i++) {
      await userEvent.click(button);
      await canvas.findByRole('alertdialog', { name: `Info: Upload ${i + 1} finished` });
    }
    const toasts = canvas.getAllByRole('alertdialog');
    await expect(toasts).toHaveLength(3);
    const [newest, , oldest] = toasts.map((t) => t.getBoundingClientRect());
    await expect(canvas.getAllByRole('alertdialog')[0]).toHaveAccessibleName('Info: Upload 4 finished');
    // Bottom placement: the newest is lowest, 24px from the bottom and right edges.
    await expect(newest!.top).toBeGreaterThan(oldest!.top);
    await expect(Math.round(window.innerHeight - newest!.bottom)).toBe(24);
    await expect(Math.round(window.innerWidth - newest!.right)).toBe(24);
    const [a, b] = toasts.slice(0, 2).map((t) => t.getBoundingClientRect());
    await expect(Math.round(a!.top - b!.bottom)).toBe(8);
    // Closing one shows the waiting toast.
    await userEvent.click(canvas.getAllByRole('button', { name: 'Close' })[0]!);
    await canvas.findByRole('alertdialog', { name: 'Info: Upload 1 finished' });
  },
};

/** Each placement, 24px from the screen edges. On screens under 768px toasts are full width at the top or bottom. */
export const Placements: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {PLACEMENTS.map((placement) => (
        <Demo key={placement} placement={placement} label={placement} options={{ ...args, title: placement, timeout: null }} />
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'top-left' }));
    const toast = await canvas.findByRole('alertdialog', { name: 'Info: top-left' });
    const box = toast.getBoundingClientRect();
    await expect(Math.round(box.top)).toBe(24);
    await expect(Math.round(box.left)).toBe(24);
    await expect(Math.round(box.width)).toBe(500);
  },
};

/** `topOffset`: top-corner toasts sit below a 64px sticky header instead of covering it. */
export const TopOffset: Story = {
  render: (args) => (
    <Demo placement="top-right" topOffset="64px" label="Show under the header" options={{ ...args, timeout: null }} />
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show under the header' }));
    const toast = await canvas.findByRole('alertdialog', { name: /Changes saved/ });
    await expect(Math.round(toast.getBoundingClientRect().top)).toBe(64 + 24);
  },
};

/** A thumbnail for the rich content story: a soft gradient standing in for a picture. */
function Thumbnail() {
  return (
    <div
      role="img"
      aria-label="Sunflower field, colored in yellows and greens"
      style={{
        width: '100%',
        height: 96,
        borderRadius: 6,
        border: '2px solid',
        background: 'linear-gradient(135deg, hsl(48, 95%, 60%), hsl(30, 90%, 55%) 45%, hsl(120, 45%, 45%))',
      }}
    />
  );
}

const richContent = (
  <>
    <Thumbnail />
    <Text as="span" variant="label">
      Sunflower field
    </Text>
    <Text as="span" variant="caption">
      Page 12 of Summer garden · 2.4 MB
    </Text>
  </>
);

/**
 * Rich content: `children` go below the heading and message, stacked 4px apart: here a picture and two more lines
 * of text. The message is optional when there's a heading.
 */
export const RichContent: Story = {
  args: { tone: 'success', title: 'Saved to your gallery', description: undefined, showTimer: true },
  render: (args) => (
    <Demo options={{ ...args, children: richContent, timeout: 8000 }}>
      <ToastPreview id="rich" {...args}>
        {richContent}
      </ToastPreview>
    </Demo>
  ),
  play: async ({ canvas }) => {
    const toast = canvas.getByRole('alertdialog', { name: 'Success: Saved to your gallery' });
    // Read with the toast (it's inside the alert), stacked 4px apart under the heading.
    const alert = toast.querySelector('[role="alert"]')!;
    const picture = canvas.getByRole('img', { name: /sunflower field/i });
    await expect(alert).toContainElement(picture);
    const name = canvas.getByText('Sunflower field');
    const details = canvas.getByText(/Page 12/);
    await expect(Math.round(details.getBoundingClientRect().top - name.getBoundingClientRect().bottom)).toBe(4);
    await expect(Math.round(name.getBoundingClientRect().top - picture.getBoundingClientRect().bottom)).toBe(4);
    // Each item hugs its content, like Figma's Rich Content slot: the name is as wide as its words (the picture asks
    // for the full width).
    const column = picture.parentElement!.getBoundingClientRect();
    await expect(Math.round(name.getBoundingClientRect().width)).toBeLessThan(Math.round(column.width));
    // No message, so nothing describes it beyond its content.
    await expect(toast.querySelector('[slot="description"]')).toBeNull();
  },
};

/**
 * `showTimer`: a 4px strip along the bottom drains as the toast's time runs out. It's brand on info and brand
 * toasts and the status color on the others, and it stops while the pointer is over the toasts or focus is in them,
 * as the timer does. Hover a toast to see it pause.
 */
export const Timer: Story = {
  args: { tone: 'brand', title: 'Page exported', description: 'It\'s in your downloads.', showTimer: true, showCloseButton: false },
  render: (args) => (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {TONES.filter((t) => t !== 'danger').map((tone) => (
        <Demo key={tone} label={tone} options={{ ...args, tone, timeout: 8000 }} />
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'brand' }));
    const toast = await canvas.findByRole('alertdialog', { name: 'Page exported' });
    const strip = toast.querySelector('[data-themis-toast-timer] > span') as HTMLElement;
    await expect(strip).not.toBeNull();
    // 4px tall, at the bottom inside the 2px border, in the brand color, drained over the 8 seconds.
    const box = toast.getBoundingClientRect();
    const bar = () => strip.getBoundingClientRect();
    await expect(Math.round(bar().height)).toBe(4);
    await expect(Math.round(box.bottom - bar().bottom)).toBe(2);
    await expect(getComputedStyle(strip).backgroundColor).toBe('rgb(116, 6, 235)');
    await expect(getComputedStyle(strip).animationDuration).toBe('8s');
    await waitFor(() => expect(bar().width).toBeLessThan(box.width - 20));
    // Hovering the toasts pauses the timer, and the strip with it.
    await userEvent.hover(toast);
    await waitFor(() => expect(getComputedStyle(strip).animationPlayState).toBe('paused'));
    // The browser applies a pause on its next frame, so let that pass before measuring.
    await new Promise((r) => setTimeout(r, 150));
    const pausedAt = bar().width;
    await new Promise((r) => setTimeout(r, 400));
    await expect(Math.abs(bar().width - pausedAt)).toBeLessThan(1);
    await userEvent.unhover(toast);
    await waitFor(() => expect(getComputedStyle(strip).animationPlayState).toBe('running'));
    await waitFor(() => expect(bar().width).toBeLessThan(pausedAt - 5));
  },
};

/** Interaction test: no strip without `showTimer`, or on a toast that stays until closed. */
export const NoTimer: Story = {
  tags: ['test-only', '!autodocs'],
  args: { showTimer: true },
  render: (args) => {
    // One region: first a toast with no timeout, then one that didn't ask for the strip.
    let n = 0;
    return <Demo options={() => (n++ === 0 ? { ...args, timeout: null } : { ...args, showTimer: false, title: 'Plain' })} />;
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show toast' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Show toast' }));
    const toasts = await waitFor(() => {
      const all = canvas.getAllByRole('alertdialog');
      expect(all).toHaveLength(2);
      return all;
    });
    for (const t of toasts) await expect(t.querySelector('[data-themis-toast-timer]')).toBeNull();
  },
};

/**
 * Every tone with and without a heading, icon, action and close button, mirroring the Figma "Toast" frame, plus a
 * message that wraps to two lines (not in Figma), whose × stays at the top.
 *
 * Shown 540px wide: under the 48em breakpoint, so the type is the mobile size, as in Figma's component (from 48em the
 * body line is 28px, not 24px, and a toast with a heading is 76px tall, not 72px).
 */
export const Gallery: Story = {
  tags: ['!autodocs'],
  parameters: {
    viewport: {
      options: { mobileType: { name: 'Mobile type (540px)', styles: { width: '540px', height: '2400px' }, type: 'mobile' } },
    },
  },
  globals: { viewport: { value: 'mobileType', isRotated: false } },
  render: (args) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, 500px)', gap: 16 }}>
      {TONES.map((tone) => (
        <div key={tone} style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
          <ToastPreview id={`${tone}-1`} {...args} tone={tone} title="Toast Heading" description="A friendly reminder :-)" icon={false} />
          <ToastPreview id={`${tone}-2`} {...args} tone={tone} title="Toast Heading" description="A friendly reminder :-)" icon />
          <ToastPreview id={`${tone}-3`} {...args} tone={tone} title={undefined} description="A friendly reminder :-)" showCloseButton={false} />
          <ToastPreview
            id={`${tone}-4`}
            {...args}
            tone={tone}
            title="Toast Heading"
            description="A friendly reminder :-)"
            icon
            action={{ label: 'Action', onAction: () => {} }}
          />
          <ToastPreview
            id={`${tone}-5`}
            {...args}
            tone={tone}
            title={undefined}
            description="A friendly reminder :-)"
            icon
            action={{ label: 'Action', onAction: () => {} }}
          />
          <ToastPreview
            id={`${tone}-6`}
            {...args}
            tone={tone}
            title={undefined}
            description="A longer reminder that wraps onto a second line, so the close button has two lines to sit beside."
            icon={false}
          />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const toasts = canvas.getAllByRole('alertdialog').slice(0, 5);
    const heights = toasts.map((t) => Math.round(t.getBoundingClientRect().height));
    // Figma (mobile): 72, 72, 48, 72, 48. One-line toasts are at least 48px, or as tall as the action plus padding.
    const button = toasts[4]!.querySelector('button')!.getBoundingClientRect().height;
    const h = headingHeight(toasts[0]!);
    await expect(heights).toEqual([h, h, 48, h, Math.max(48, Math.round(button + 16))]);
    // One line with an action: the × sits at the top of the row (level with the action's top), as in Figma, not
    // centered on the message.
    const top = (el: Element) => Math.round(el.getBoundingClientRect().top);
    const oneLine = toasts[4]!;
    const action = [...oneLine.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') !== 'Close')!;
    await expect(top(oneLine.querySelector('button[aria-label="Close"]')!)).toBe(top(action));
    // Two lines, no heading: the × is level with the first line, not centered on both.
    const twoLines = canvas.getAllByRole('alertdialog')[5]!;
    const wrapped = document.getElementById(twoLines.getAttribute('aria-labelledby')!)!;
    await expect(wrapped.getBoundingClientRect().height).toBeGreaterThanOrEqual(2 * parseFloat(getComputedStyle(wrapped).lineHeight));
    await expect(top(twoLines.querySelector('button[aria-label="Close"]')!)).toBe(top(wrapped));
  },
};

/** Each tone in each color theme. */
export const ThemeMatrix: Story = {
  tags: ['!autodocs'],
  render: (args) => (
    <div style={{ display: 'grid', gap: 16 }}>
      {collectionModes.colorTheme.map((theme) => (
        <ThemeProvider key={theme} modes={{ colorTheme: theme }}>
          <div style={{ padding: 16, display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill, 500px)' }}>
            <strong style={{ gridColumn: '1 / -1' }}>{theme}</strong>
            {TONES.map((tone) => (
              <ToastPreview
                key={tone}
                id={`${theme}-${tone}`.replace(/\W/g, '-')}
                {...args}
                tone={tone}
                title="Toast Heading"
                action={{ label: 'Action', onAction: () => {} }}
              />
            ))}
          </div>
        </ThemeProvider>
      ))}
    </div>
  ),
};
