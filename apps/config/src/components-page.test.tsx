import { afterEach, describe, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { cleanup, renderApp } from './test-utils';

afterEach(cleanup);

const stage = (name: string) => document.querySelector(`[data-component-stage="${name}"]`)!;
const controlsOf = (name: string) => page.getByRole('group', { name: `${name} properties`, exact: true });
/** Chooses `option` in one of a component's selects, e.g. its Channel. */
async function choose(name: string, control: string, option: string) {
  await controlsOf(name).getByRole('button', { name: new RegExp(`${control}$`) }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
  await expect.element(page.getByRole('listbox')).not.toBeInTheDocument();
}
const cantShow = (name: string) => stage(name).textContent!.includes('can’t show these settings');
async function openComponentsPage() {
  renderApp();
  await page.getByRole('link', { name: 'components' }).click();
  await expect.poll(() => document.querySelectorAll('[data-component-stage]').length, { timeout: 15000 }).toBeGreaterThan(30);
}

// Each test loads the page and every story with it, which can take most of the default 15s when the whole suite runs.
describe('components page', { timeout: 45000 }, () => {
  test('shows every component live, with controls for its design props', async () => {
    renderApp();
    await page.getByRole('link', { name: 'components' }).click();
    await expect.element(page.getByRole('searchbox', { name: 'Find a component' })).toBeVisible();
    await expect.poll(() => document.querySelectorAll('[data-component-stage]').length, { timeout: 15000 }).toBeGreaterThan(30);
    // Button: its variant, size and tone, disabled, and its label.
    const controls = page.getByRole('group', { name: 'Button properties', exact: true });
    // Every set of values is a select.
    expect(controls.getByRole('radiogroup').query()).toBeNull();
    await expect.element(controls.getByRole('switch', { name: 'Disabled' })).toBeVisible();
    await controls.getByRole('textbox', { name: 'Content' }).fill('Delete project');
    await controls.getByRole('button', { name: /^default\s+Variant/ }).click();
    await page.getByRole('option', { name: 'outline' }).click();
    const button = () => stage('Button').querySelector('button')!;
    await expect.poll(() => button().textContent).toBe('Delete project');
    await expect.poll(() => getComputedStyle(stage('Button').querySelector('[data-themis-part="surface"]')!).backgroundColor).toBe('rgb(255, 255, 255)');
    await controls.getByText('Disabled', { exact: true }).click();
    await expect.poll(() => button().hasAttribute('disabled') || button().getAttribute('aria-disabled') === 'true').toBe(true);
  });

  test('components take the theme being edited, in sandboxes; the page keeps the tool’s style', async () => {
    renderApp();
    await page.getByRole('link', { name: 'components' }).click();
    await expect.poll(() => stage('Button')?.querySelector('[data-themis-part="surface"]'), { timeout: 15000 }).toBeTruthy();
    const fill = () => getComputedStyle(stage('Button').querySelector('[data-themis-part="surface"]')!).backgroundColor;
    expect(fill()).toBe('rgb(116, 6, 235)');
    // The theme's variables are set on each sandbox, not around the page: the cards and controls are the tool's.
    expect(stage('Button').closest('[data-themis][style]')).not.toBeNull();
    expect(document.querySelector('[aria-label="Button properties"]')!.closest('[data-themis][style]')).toBeNull();
    await page.getByRole('textbox', { name: /^Brand/ }).fill('#0B7A75');
    await userEvent.keyboard('{Tab}');
    await expect.poll(fill, { timeout: 5000 }).toBe('rgb(11, 122, 117)');
  });

  test('a modal opens from a button, and search narrows the list', async () => {
    renderApp();
    await page.getByRole('link', { name: 'components' }).click();
    await expect.poll(() => stage('Modal'), { timeout: 15000 }).toBeTruthy();
    expect(page.getByRole('dialog').query()).toBeNull();
    await page.getByRole('button', { name: 'Open modal' }).click();
    await expect.element(page.getByRole('dialog', { name: 'Invite teammates' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
    await page.getByRole('searchbox', { name: 'Find a component' }).fill('color');
    await expect.poll(() => [...document.querySelectorAll('[data-component-stage]')].map((s) => s.getAttribute('data-component-stage'))).toEqual([
      'ColorArea',
      'ColorField',
      'ColorPicker',
      'ColorPickerSwatch',
      'ColorRangeSlider',
      'ColorSlider',
      'ColorSwatch',
      'GradientTrack',
    ]);
    // The search field's clear button brings everything back.
    await page.getByRole('button', { name: 'Clear search' }).click();
    await expect.poll(() => document.querySelectorAll('[data-component-stage]').length).toBeGreaterThan(30);
    expect(page.getByRole('searchbox', { name: 'Find a component' }).element()).toHaveValue('');
  });

  test('with room, an index beside the cards jumps to a component and follows the scroll', async () => {
    renderApp();
    await page.getByRole('link', { name: 'components' }).click();
    const index = page.getByRole('navigation', { name: 'On this page' });
    await expect.element(index).toBeVisible();
    // Grouped by category, in the index and on the page.
    await expect.element(page.getByRole('heading', { name: 'Actions', level: 2 })).toBeVisible();
    const current = () => document.querySelector('nav[aria-label="On this page"] [aria-current]')?.textContent;
    expect(current()).toBe('Button');
    // Regression: React Aria's hidden inputs were placed in the document, which scrolled on long past the last component.
    expect(document.scrollingElement!.scrollHeight).toBeLessThanOrEqual(window.innerHeight);
    await index.getByRole('button', { name: 'Tooltip' }).click();
    await expect.poll(current).toBe('Tooltip');
    // The card is at the top of the preview, and the window itself hasn't scrolled.
    const preview = document.querySelector('main')!.getBoundingClientRect().top;
    expect(Math.abs(document.getElementById('component-Tooltip')!.getBoundingClientRect().top - preview)).toBeLessThan(40);
    expect(document.scrollingElement!.scrollTop).toBe(0);
    document.querySelector('main')!.scrollTop = 0;
    await expect.poll(current).toBe('Button');
  });

  // Read only and Required changed nothing you could see, and Invalid showed nothing on a checkbox without a message.
  test('only switches that show something: Invalid shows an example error, and there is no Read only or Required', async () => {
    renderApp();
    await page.getByRole('link', { name: 'components' }).click();
    const controls = page.getByRole('group', { name: 'Checkbox properties', exact: true });
    await expect.element(controls.getByRole('switch', { name: 'Invalid' })).toBeVisible();
    expect(controls.getByRole('switch', { name: 'Read only' }).query()).toBeNull();
    expect(controls.getByRole('switch', { name: 'Required' }).query()).toBeNull();
    expect(stage('Checkbox').textContent).not.toContain('An example error message.');
    await controls.getByText('Invalid', { exact: true }).click();
    await expect.poll(() => stage('Checkbox').textContent).toContain('An example error message.');
  });

  test('without room, a category select filters the list instead', async () => {
    await page.viewport(834, 1112);
    renderApp();
    await page.getByRole('link', { name: 'components' }).click();
    await expect.element(page.getByRole('searchbox', { name: 'Find a component' })).toBeVisible();
    expect(page.getByRole('navigation', { name: 'On this page' }).query()).toBeNull();
    await page.getByRole('button', { name: /All categories/ }).click();
    await page.getByRole('option', { name: 'Overlays' }).click();
    await expect.poll(() => [...document.querySelectorAll('[data-component-stage]')].map((s) => s.getAttribute('data-component-stage'))).toEqual([
      'ActionMenu',
      'Modal',
      'Tooltip',
    ]);
    await page.viewport(1440, 1000);
  });

  // Regression: overlays far down the page opened 0px tall. React Aria measured them from a box far up the scrolled
  // page against the window, and found no room.
  test('menus and lists open at full height anywhere on the page, in the theme', async () => {
    await openComponentsPage();
    const opens: [string, string][] = [
      ['Select', 'listbox'],
      ['UnitInput', 'listbox'],
      ['ActionMenu', 'menu'],
      ['Table', 'menu'],
    ];
    for (const [name, role] of opens) {
      const trigger = [...stage(name).querySelectorAll('button')].at(name === 'Table' ? 0 : -1)!;
      const button = name === 'Table' ? stage(name).querySelector<HTMLElement>('button[aria-haspopup]')! : trigger;
      button.scrollIntoView({ block: 'center' });
      await page.elementLocator(button).click();
      const list = page.getByRole(role as 'menu' | 'listbox');
      await expect.element(list).toBeVisible();
      await expect.poll(() => list.element().getBoundingClientRect().height, { message: name }).toBeGreaterThan(60);
      expect(list.element().closest('[data-themis][style]'), name).not.toBeNull();
      await userEvent.keyboard('{Escape}');
      await expect.element(list).not.toBeInTheDocument();
    }
    // The color picker's popover, with Advanced too.
    await controlsOf('ColorPicker').getByText('Show advanced', { exact: true }).click();
    const swatch = stage('ColorPicker').querySelector('button')!;
    swatch.scrollIntoView({ block: 'center' });
    await page.elementLocator(swatch).click();
    const dialog = page.getByRole('dialog');
    await expect.element(dialog.getByRole('button', { name: /Advanced/ })).toBeVisible();
    await expect.poll(() => dialog.element().getBoundingClientRect().height).toBeGreaterThan(200);
  });

  test('ComboBox says when nothing matches, and has the United States', async () => {
    await openComponentsPage();
    const box = page.getByRole('combobox', { name: /Country/ });
    await box.fill('zz');
    await expect.element(page.getByRole('listbox').getByText('no results found :-(')).toBeVisible();
    await box.fill('united');
    await expect.element(page.getByRole('option', { name: 'United States' })).toBeVisible();
  });

  test('example text uses dollars', async () => {
    await openComponentsPage();
    expect(document.querySelector('main')!.textContent).not.toMatch(/€|EUR/);
    expect(stage('RadioGroup').textContent).toContain('Free over $50.');
  });

  // Regression: a neutral-inverse IconButton was drawn on the page background, the same color as its icon.
  test('a neutral-inverse IconButton is subtle, on an inverse surface', async () => {
    await openComponentsPage();
    await choose('IconButton', 'Tone', 'neutral-inverse');
    await expect.element(controlsOf('IconButton').getByRole('button', { name: /^subtle\s+Variant/ })).toBeVisible();
    const button = () => stage('IconButton').querySelector('button')!;
    await expect.poll(() => getComputedStyle(button().parentElement!).backgroundColor).toBe('rgb(0, 0, 0)');
    // Its icon is the inverse text color.
    expect(getComputedStyle(button().querySelector('svg')!).color).toBe('rgb(255, 255, 255)');
    // Another variant goes back to a tone it comes in.
    await choose('IconButton', 'Variant', 'outline');
    await expect.element(controlsOf('IconButton').getByRole('button', { name: /^neutral\s+Tone/ })).toBeVisible();
    expect(getComputedStyle(button().parentElement!).backgroundColor).not.toBe('rgb(0, 0, 0)');
  });

  // Regression: channels outside the story color's space (brightness of an HSL color) broke ColorArea and the
  // sliders, and a range slider kept its hue range on a new channel, so its thumbs ran off the track.
  test('every color channel works, and a range slider starts within the new channel', async () => {
    await openComponentsPage();
    const channels = ['hue', 'saturation', 'brightness', 'lightness', 'red', 'green', 'blue', 'alpha'];
    for (const channel of channels) {
      await choose('ColorSlider', 'Channel', channel);
      await choose('ColorRangeSlider', 'Channel', channel);
      await choose('ColorArea', 'X channel', channel);
      for (const name of ['ColorSlider', 'ColorRangeSlider', 'ColorArea']) expect(cantShow(name), `${name} ${channel}`).toBe(false);
      const track = stage('ColorRangeSlider').querySelector('[data-themis-touch-target]')!.parentElement!.getBoundingClientRect();
      for (const thumb of stage('ColorRangeSlider').querySelectorAll('[data-themis-touch-target]')) {
        const { left, right } = thumb.getBoundingClientRect();
        expect(left, channel).toBeGreaterThanOrEqual(track.left - 20);
        expect(right, channel).toBeLessThanOrEqual(track.right + 20);
      }
    }
    // A Y channel that doesn't go with X clears X, and the area picks one.
    await choose('ColorArea', 'X channel', 'red');
    await choose('ColorArea', 'Y channel', 'lightness');
    await expect.element(controlsOf('ColorArea').getByRole('button', { name: /^none\s+X channel/ })).toBeVisible();
    expect(cantShow('ColorArea')).toBe(false);
    // A color space without the channel picks one of its own.
    await choose('ColorRangeSlider', 'Channel', 'brightness');
    await choose('ColorRangeSlider', 'Color space', 'rgb');
    await expect.element(controlsOf('ColorRangeSlider').getByRole('button', { name: /^red\s+Channel/ })).toBeVisible();
    expect(cantShow('ColorRangeSlider')).toBe(false);
  });

  // Regression: a half-typed hex showed an error, and the component stayed broken after the color was whole again.
  test('a color field passes on only whole colors', async () => {
    await openComponentsPage();
    const field = controlsOf('ColorSwatch').getByRole('textbox', { name: 'Color' });
    const fill = () => getComputedStyle(stage('ColorSwatch').querySelector('[role="img"]')!).backgroundColor;
    await field.fill('#7A1FE');
    await expect.element(controlsOf('ColorSwatch').getByText('Enter a color, like #7A1FEB.')).toBeVisible();
    expect(cantShow('ColorSwatch')).toBe(false);
    expect(fill()).toBe('rgb(122, 31, 235)');
    await field.fill('#1F4FEB');
    await expect.poll(fill).toBe('rgb(31, 79, 235)');
  });

  test('a danger modal has danger actions', async () => {
    await openComponentsPage();
    await choose('Modal', 'Tone', 'danger');
    await page.getByRole('button', { name: 'Open modal' }).click();
    const dialog = page.getByRole('alertdialog');
    await expect.element(dialog.getByRole('button', { name: 'Remove access' })).toBeVisible();
    const surface = dialog.getByRole('button', { name: 'Remove access' }).element().querySelector('[data-themis-part="surface"]')!;
    // The light theme's error color.
    expect(getComputedStyle(surface).backgroundColor).toBe('rgb(175, 14, 14)');
  });

  // Regression: left and right tooltips didn't show, and bottom ones were squashed.
  test('tooltips show in every placement, on the side asked for', async () => {
    await openComponentsPage();
    const trigger = () => stage('Tooltip').querySelector('button')!;
    for (const placement of ['top', 'bottom', 'left', 'right', 'top start', 'top end', 'bottom start', 'bottom end']) {
      await choose('Tooltip', 'Placement', placement);
      trigger().scrollIntoView({ block: 'center' });
      await userEvent.hover(page.elementLocator(trigger()));
      const tip = page.getByRole('tooltip');
      await expect.element(tip).toBeVisible();
      const t = tip.element().getBoundingClientRect();
      const b = trigger().getBoundingClientRect();
      expect(t.height, placement).toBeGreaterThanOrEqual(40);
      const side = placement.split(' ')[0];
      if (side === 'top') expect(t.bottom, placement).toBeLessThan(b.top);
      if (side === 'bottom') expect(t.top, placement).toBeGreaterThan(b.bottom);
      if (side === 'left') expect(t.right, placement).toBeLessThan(b.left);
      if (side === 'right') expect(t.left, placement).toBeGreaterThan(b.right);
      await userEvent.unhover(page.elementLocator(trigger()));
      await userEvent.keyboard('{Escape}');
      await expect.element(tip).not.toBeInTheDocument();
    }
  });

  test('Table’s Hide border takes its frame away; Heading has no Level', async () => {
    await openComponentsPage();
    const frame = () => stage('Table').querySelector('table')!.parentElement!;
    expect(getComputedStyle(frame()).borderTopWidth).not.toBe('0px');
    await controlsOf('Table').getByText('Hide border', { exact: true }).click();
    await expect.poll(() => getComputedStyle(frame()).borderTopWidth).toBe('0px');
    expect(controlsOf('Heading').getByRole('button', { name: /Level$/ }).query()).toBeNull();
    expect(controlsOf('Accordion').getByRole('button', { name: /Heading level$/ }).query()).toBeNull();
  });
});
