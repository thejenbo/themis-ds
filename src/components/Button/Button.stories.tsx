import type { Meta, StoryObj } from '@storybook/react-vite';
import * as stylex from '@stylexjs/stylex';
import type { ReactNode } from 'react';
import { expect, fn, userEvent, waitFor } from 'storybook/test';

import { ThemeProvider } from '../../theme/ThemeProvider';
import { collectionModes } from '../../tokens/themes';
import { Button, type ButtonSize, type ButtonTone, type ButtonVariant } from './Button';
import { Icon } from '../Icon';
import docs from './Button.docs';
import { color as primitive } from '../../tokens/primitives.stylex';


const VARIANTS: ButtonVariant[] = ['default', 'outline', 'subtle'];
const SIZES: ButtonSize[] = ['micro', 'small', 'medium'];
const TONES: ButtonTone[] = ['brand', 'neutral', 'danger', 'warning', 'success'];

const row = (children: ReactNode) => (
  <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>{children}</div>
);

/** The State Layer pseudo-element of a button's Surface. */
const surfaceOf = (button: HTMLElement) => button.querySelector<HTMLElement>('[data-themis-part="surface"]')!;
const layerStyle = (button: HTMLElement) => getComputedStyle(surfaceOf(button), '::before');

const meta = {
  title: 'Actions/Button',
  component: Button,
  tags: ['autodocs'],
  parameters: {
    themis: docs,
    docs: { description: { component: docs.summary } },
  },
  args: {
    children: 'Click me',
    onPress: fn(),
  },
  argTypes: {
    variant: { control: 'inline-radio', options: VARIANTS },
    size: { control: 'inline-radio', options: SIZES },
    tone: { control: 'inline-radio', options: TONES },
    iconLeft: { control: false },
    iconRight: { control: false },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Default button. Use the controls to explore every prop, and the toolbar to switch themes. */
export const Playground: Story = {};

/** `default` for the main action, `outline` for secondary actions, `subtle` for low-priority ones. */
export const Variants: Story = {
  render: (args) => row(VARIANTS.map((v) => <Button key={v} {...args} variant={v}>{v[0]!.toUpperCase() + v.slice(1)}</Button>)),
};

/**
 * All sizes share one label size, so height follows the typography tokens:
 * 24/32/40px on every screen (the label size and line height are fixed).
 */
export const Sizes: Story = {
  render: (args) => row(SIZES.map((s) => <Button key={s} {...args} size={s}>{s[0]!.toUpperCase() + s.slice(1)}</Button>)),
};

/**
 * `brand` for most actions, `neutral` where the brand color would compete, `danger` only for destructive actions.
 */
export const Tones: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 12 }}>
      {TONES.map((tone) => (
        <div key={tone}>
          {row(VARIANTS.map((v) => (
            <Button key={v} {...args} tone={tone} variant={v} iconLeft={<Icon name="heart" />}>
              {tone[0]!.toUpperCase() + tone.slice(1)} {v}
            </Button>
          )))}
        </div>
      ))}
    </div>
  ),
};

/** Icons are decorative and hidden from screen readers, so the label must make sense alone. */
export const WithIcons: Story = {
  render: (args) =>
    row(
      <>
        <Button {...args} iconLeft={<Icon name="heart" />}>Save</Button>
        <Button {...args} iconRight={<Icon name="heart" />}>Save</Button>
        <Button {...args} variant="outline" iconLeft={<Icon name="heart" />}>Save</Button>
        <Button {...args} variant="subtle" iconRight={<Icon name="heart" />}>Save</Button>
      </>,
    ),
  play: async ({ canvas }) => {
    const buttons = canvas.getAllByRole('button', { name: 'Save' });
    await expect(buttons).toHaveLength(4);
  },
};

/**
 * Every variant and size, mirroring the Figma "Button - Brand/Neutral/Danger" frames, in each color theme.
 * Use the `tone` control to switch tone. Hover and focus come from interaction: hover a button or Tab to it.
 */
export const ThemeMatrix: Story = {
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen' },
  render: (args) => (
    <div style={{ display: 'grid', gap: 16 }}>
      {collectionModes.colorTheme.map((theme) => (
        <ThemeProvider key={theme} modes={{ colorTheme: theme }}>
          <div style={{ padding: 16, display: 'grid', gap: 12 }}>
            <strong>{theme}</strong>
            {SIZES.map((size) =>
              VARIANTS.map((variant) => (
                <div key={`${size}-${variant}`}>
                  {row(
                    <>
                      <Button {...args} size={size} variant={variant}>Click me</Button>
                      <Button {...args} size={size} variant={variant} iconRight={<Icon name="heart" />}>Click me</Button>
                      <Button {...args} size={size} variant={variant} iconLeft={<Icon name="heart" />}>Click me</Button>
                      <Button {...args} size={size} variant={variant} isDisabled>Click me</Button>
                    </>,
                  )}
                </div>
              )),
            )}
          </div>
        </ThemeProvider>
      ))}
    </div>
  ),
};

/** Disabled buttons can't be focused or pressed, and use the fixed system colors in every theme. */
export const Disabled: Story = {
  render: (args) => row(VARIANTS.map((v) => <Button key={v} {...args} variant={v} isDisabled>Click me</Button>)),
  play: async ({ args, canvas }) => {
    for (const button of canvas.getAllByRole('button')) {
      await expect(getComputedStyle(button).cursor).toBe('not-allowed');
      await userEvent.click(button);
    }
    await expect(args.onPress).not.toHaveBeenCalled();
  },
};

/** While pending, the button stays focusable, blocks presses and announces progress. Not designed in Figma yet. */
export const Pending: Story = {
  args: { isPending: true },
  play: async ({ args, canvas }) => {
    await expect(canvas.getByRole('progressbar', { name: 'Loading' })).toBeInTheDocument();
    await expect(getComputedStyle(canvas.getByRole('button')).cursor).toBe('progress');
    await userEvent.click(canvas.getByRole('button'));
    await expect(args.onPress).not.toHaveBeenCalled();
  },
};

/** Pairing: one default action with an outline cancel. */
export const DefaultWithCancel: Story = {
  render: (args) => row(
    <>
      <Button {...args} variant="outline">Cancel</Button>
      <Button {...args}>Save changes</Button>
    </>,
  ),
};

/**
 * Interaction test: hover colors come from each color theme's hover tokens. Filled buttons use the solid
 * brand-hover (shifted away from the label: darker in light demo, lighter in dark demo); subtle buttons use the
 * see-through brand-tint.
 */
export const HoverTokens: Story = {
  tags: ['test-only', '!autodocs'],
  render: (args) => (
    <div style={{ display: 'flex', gap: 16 }}>
      <ThemeProvider modes={{ colorTheme: 'light demo' }}>
        <Button {...args}>Light theme</Button>
        <Button {...args} variant="subtle">Light subtle</Button>
      </ThemeProvider>
      <ThemeProvider modes={{ colorTheme: 'dark demo' }}>
        <Button {...args}>Dark theme</Button>
      </ThemeProvider>
    </div>
  ),
  play: async ({ canvas }) => {
    const light = canvas.getByRole('button', { name: 'Light theme' });
    await expect(layerStyle(light).opacity).toBe('0');
    await userEvent.hover(light);
    await waitFor(() => expect(layerStyle(light).opacity).toBe('1'));
    await expect(layerStyle(light).backgroundColor).toBe('rgb(108, 5, 218)'); // #6C05DA, darker than #7406EB
    await expect(layerStyle(canvas.getByRole('button', { name: 'Dark theme' })).backgroundColor).toBe('rgb(219, 178, 231)'); // #DBB2E7
    await expect(layerStyle(canvas.getByRole('button', { name: 'Light subtle' })).backgroundColor).toMatch(/^rgba\(116, 6, 235, 0\.07\d*\)$/);
  },
};

/**
 * Interaction test: status tones color the outline/subtle label and icon alike, and both switch to the disabled
 * color when disabled.
 */
export const StatusToneColor: Story = {
  tags: ['test-only', '!autodocs'],
  render: (args) => row(
    <>
      <Button {...args} tone="danger" variant="outline" iconLeft={<Icon name="trash" />}>Delete</Button>
      <Button {...args} tone="danger" variant="outline" iconLeft={<Icon name="heart" />} isDisabled>Delete disabled</Button>
    </>,
  ),
  play: async ({ canvas }) => {
    const colors = (name: string) => {
      const [icon, label] = surfaceOf(canvas.getByRole('button', { name })).children as unknown as HTMLElement[];
      return { icon: getComputedStyle(icon!).color, label: getComputedStyle(label!).color };
    };
    const enabled = colors('Delete');
    await expect(enabled.icon).toBe(enabled.label);
    await expect(enabled.label).not.toBe(getComputedStyle(document.body).color);
    const disabled = colors('Delete disabled');
    await expect(disabled.icon).toBe(disabled.label);
    await expect(disabled.label).not.toBe(enabled.label);
  },
};

/**
 * Interaction test: `disabledXstyle` restyles only a disabled button. Without it, the system disabled colors stay.
 * The look here is only a test fixture, not a recommended alternative.
 */
export const CustomDisabledLook: Story = {
  tags: ['test-only', '!autodocs'],
  render: (args) => row(
    <>
      <Button {...args} variant="outline" isDisabled>Standard</Button>
      <Button {...args} variant="outline" isDisabled disabledXstyle={customDisabled.surface}>Custom</Button>
      <Button {...args} variant="outline" disabledXstyle={customDisabled.surface}>Enabled</Button>
    </>,
  ),
  play: async ({ args, canvas }) => {
    const surface = (name: string) => getComputedStyle(surfaceOf(canvas.getByRole('button', { name })));
    const border = (name: string) => getComputedStyle(surfaceOf(canvas.getByRole('button', { name })), '::after').borderTopColor;
    await expect(border('Custom')).toBe('rgb(17, 17, 17)'); // grayscale 900
    await expect(surface('Custom').backgroundColor).not.toBe(surface('Standard').backgroundColor);
    await expect(border('Standard')).not.toBe(border('Custom'));
    await expect(border('Enabled')).not.toBe(border('Custom'));
    await userEvent.click(canvas.getByRole('button', { name: 'Custom' }));
    await expect(args.onPress).not.toHaveBeenCalled();
  },
};

const customDisabled = stylex.create({
  surface: { backgroundColor: primitive.grayscale010, '::after': { borderColor: primitive.grayscale900 } },
});

/** Interaction test: keyboard presses shrink the Surface but never the clickable area, and activate the button. */
export const KeyboardPress: Story = {
  tags: ['test-only', '!autodocs'],
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole('button');
    await expect(getComputedStyle(button).cursor).toBe('pointer');
    const before = button.getBoundingClientRect();
    // One user-event instance, so the key held in one call is released in the next.
    const user = userEvent.setup();
    await user.tab();
    await expect(button).toHaveFocus();
    await user.keyboard('[Space>]');
    await waitFor(() => expect(getComputedStyle(surfaceOf(button)).transform).toMatch(/^matrix\(0\.96/));
    await expect(button.getBoundingClientRect().width).toBe(before.width);
    await user.keyboard('[/Space]');
    await expect(args.onPress).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(getComputedStyle(surfaceOf(button)).transform).toBe('none'));
  },
};

/** Interaction test: the focus ring is a dashed outline outside the button and doesn't change its size. */
export const FocusRing: Story = {
  tags: ['test-only', '!autodocs'],
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button');
    const before = button.getBoundingClientRect();
    await expect(getComputedStyle(button).outlineStyle).toBe('none');
    await userEvent.tab();
    await expect(getComputedStyle(button).outlineStyle).toBe('dashed');
    // The white backing ring must paint under the black dashes, or it hides them.
    await expect(getComputedStyle(button, '::before').zIndex).toBe('-1');
    const after = button.getBoundingClientRect();
    await expect([after.width, after.height]).toEqual([before.width, before.height]);
  },
};
