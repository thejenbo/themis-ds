import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';

import { Icon } from '../Icon';
import { SearchField } from './SearchField';
import docs from './SearchField.docs';

const meta = {
  title: 'Inputs/SearchField',
  component: SearchField,
  tags: ['autodocs'],
  parameters: { themis: docs, docs: { description: { component: docs.summary } } },
  args: { label: 'Search projects', placeholder: 'Name or owner', onChange: fn(), onSubmit: fn(), onClear: fn() },
  render: (args) => (
    <div style={{ maxWidth: 320 }}>
      <SearchField {...args} />
    </div>
  ),
} satisfies Meta<typeof SearchField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Use the controls for every prop, and the toolbar to switch themes. */
export const Playground: Story = {};

/** Type to show the clear button; click it, or press Escape, to clear. Enter submits. */
export const Clearing: Story = {
  play: async ({ canvas, canvasElement, args }) => {
    const input = canvas.getByRole('searchbox', { name: 'Search projects' });
    const clear = canvasElement.querySelector('button')!;
    await expect(clear).toHaveAttribute('aria-label', 'Clear search');
    // Hidden (but keeping its space) until there's something to clear.
    await expect(getComputedStyle(clear).visibility).toBe('hidden');
    await userEvent.type(input, 'color');
    await expect(getComputedStyle(clear).visibility).toBe('visible');
    // A pointer, so it's clearly clickable; filled in background-inverse.
    await expect(getComputedStyle(clear).cursor).toBe('pointer');
    await expect(getComputedStyle(clear.firstElementChild!).backgroundColor).toBe('rgb(0, 0, 0)');
    await userEvent.click(clear);
    await expect(input).toHaveValue('');
    await expect(args.onClear).toHaveBeenCalled();
    await expect(input).toHaveFocus();
    await userEvent.type(input, 'button{Enter}');
    await expect(args.onSubmit).toHaveBeenCalledWith('button');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(input).toHaveValue(''));
  },
};

/** The Figma states: empty, filled, without the icon, with help text, invalid and disabled. */
export const States: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 24, maxWidth: 320 }}>
      <SearchField label="Empty" placeholder="Search" />
      <SearchField label="Filled" defaultValue="color" />
      <SearchField label="Without the icon" defaultValue="color" hideIcon />
      <SearchField label="With help" placeholder="Search" description="Search by name or category." />
      <SearchField label="Invalid" defaultValue="!!" isInvalid errorMessage="Use letters and numbers only." />
      <SearchField label="Disabled" defaultValue="color" isDisabled />
    </div>
  ),
  play: async ({ canvas }) => {
    // The same 40px box as TextInput.
    const box = canvas.getByRole('searchbox', { name: 'Filled' }).parentElement!;
    await expect(Math.round(box.getBoundingClientRect().height)).toBe(40);
    // The icon starts the box; without it, the text does.
    const withIcon = canvas.getByRole('searchbox', { name: 'Filled' }).getBoundingClientRect().left - box.getBoundingClientRect().left;
    const noIconBox = canvas.getByRole('searchbox', { name: 'Without the icon' }).parentElement!;
    const withoutIcon = canvas.getByRole('searchbox', { name: 'Without the icon' }).getBoundingClientRect().left - noIconBox.getBoundingClientRect().left;
    await expect(withIcon).toBeGreaterThan(withoutIcon + 20);
  },
};

/**
 * Your own content: `icon` replaces the search icon, and `clearContent` the ×. An icon stays in the round button,
 * which grows around a bigger one; text ("Clear") becomes a small text button, named by its words.
 */
export const CustomContent: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 24, maxWidth: 320 }}>
      <SearchField label="Find a file" defaultValue="invoice" icon={<Icon name="folder" size="medium" />} />
      <SearchField label="Icon to clear" defaultValue="invoice" clearContent={<Icon name="trash" size="xsmall" />} clearLabel="Clear" />
      <SearchField label="Text to clear" defaultValue="invoice" clearContent="Clear" />
      <SearchField label="Text, disabled" defaultValue="invoice" clearContent="Clear" isDisabled />
      <SearchField
        label="Hand-drawn icon"
        defaultValue="invoice"
        icon={
          <svg width="28" height="18" viewBox="0 0 28 18" fill="none" stroke="currentColor" strokeWidth="2">
            <ellipse cx="14" cy="9" rx="13" ry="8" />
          </svg>
        }
        clearContent={
          <svg width="20" height="12" viewBox="0 0 20 12" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M2 2l16 8M2 10l16-8" />
          </svg>
        }
        clearLabel="Clear the hand-drawn search"
      />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    // The custom icon takes the search icon's place.
    const fileBox = canvas.getByRole('searchbox', { name: 'Find a file' }).parentElement!;
    await expect(fileBox.querySelector('[data-themis-icon="folder"]')).not.toBeNull();
    await expect(fileBox.querySelector('[data-themis-icon="search"]')).toBeNull();
    // An xsmall icon keeps the 20px round button, with the name given.
    const [, iconClear, textClear] = Array.from(canvasElement.querySelectorAll('button'));
    await expect(iconClear).toHaveAttribute('aria-label', 'Clear');
    await expect(iconClear!.querySelector('[data-themis-icon="trash"]')).not.toBeNull();
    await expect(Math.round(iconClear!.getBoundingClientRect().width)).toBe(20);
    // A bigger drawing keeps its size, and the round button grows into a pill around it (4px each side).
    const drawnClear = canvas.getByRole('button', { name: 'Clear the hand-drawn search' });
    const drawnSvg = drawnClear.querySelector('svg')!.getBoundingClientRect();
    await expect([Math.round(drawnSvg.width), Math.round(drawnSvg.height)]).toEqual([20, 12]);
    const pill = drawnClear.firstElementChild!.getBoundingClientRect();
    await expect([Math.round(pill.width), Math.round(pill.height)]).toEqual([28, 20]);
    // Text: a 24px text button as wide as its words, named by them, with no fill until hovered.
    await expect(textClear).toHaveAccessibleName('Clear');
    await expect(textClear).toHaveTextContent('Clear');
    await expect(Math.round(textClear!.getBoundingClientRect().height)).toBe(24);
    await expect(textClear!.getBoundingClientRect().width).toBeGreaterThan(30);
    await expect(getComputedStyle(textClear!.firstElementChild!).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    // A bigger drawing keeps its own size: the icon area grows to fit instead of squashing it.
    const drawing = canvas.getByRole('searchbox', { name: 'Hand-drawn icon' }).parentElement!.querySelector('svg')!;
    await expect(Math.round(drawing.getBoundingClientRect().width)).toBe(28);
    await expect(Math.round(drawing.getBoundingClientRect().height)).toBe(18);
    // The box is still 40px tall.
    const textBox = canvas.getByRole('searchbox', { name: 'Text to clear' });
    await expect(Math.round(textBox.parentElement!.getBoundingClientRect().height)).toBe(40);
    await userEvent.click(textClear!);
    await expect(textBox).toHaveValue('');
    await expect(textBox).toHaveFocus();
  },
};
