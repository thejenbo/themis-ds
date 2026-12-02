import { type ColorChannel, type ColorSpace, parseColor } from 'react-aria-components';

/**
 * Fixes for controls that can't be set independently. The controls come straight from each component's props, but
 * some combinations aren't valid (a color only has the channels of its color space) or need a starting value of their
 * own. Each component here keeps its values in step as they change, and can work out props for the story from them.
 */

export type Values = Record<string, unknown>;

export interface Adjustment {
  /** After `prop` changes, bring the other values in line with it. */
  onChange?: (values: Values, prop: string) => Values;
  /** Props for the story worked out from the values (the values themselves are passed too). */
  props?: (values: Values) => Values;
  /** Start the story over when this changes: its uncontrolled starting values depend on it. */
  resetKey?: (values: Values) => string;
  /** Show it on the inverse surface it's made for. */
  isInverse?: (values: Values) => boolean;
}

const SPACES: Record<ColorSpace, ColorChannel[]> = {
  hsl: ['hue', 'saturation', 'lightness', 'alpha'],
  hsb: ['hue', 'saturation', 'brightness', 'alpha'],
  rgb: ['red', 'green', 'blue', 'alpha'],
};

/** The color space that has all the channels, preferring `preferred` (the story color's own). */
function spaceFor(channels: unknown[], preferred: ColorSpace = 'hsl'): ColorSpace | undefined {
  const wanted = channels.filter((c): c is ColorChannel => typeof c === 'string');
  const order: ColorSpace[] = [preferred, ...(Object.keys(SPACES) as ColorSpace[]).filter((s) => s !== preferred)];
  return order.find((space) => wanted.every((c) => SPACES[space].includes(c)));
}

/** A starting range in the middle half of the channel, e.g. 25–75% saturation. */
function middleHalf(channel: ColorChannel, space: ColorSpace): [number, number] {
  const { minValue, maxValue, step } = parseColor('hsl(0, 100%, 50%)').toFormat(space).getChannelRange(channel);
  const at = (f: number) => Math.round((minValue + (maxValue - minValue) * f) / step) * step;
  return [at(0.25), at(0.75)];
}

export const ADJUSTMENTS: Record<string, Adjustment> = {
  // neutral-inverse only comes in the subtle variant, on a dark or brand surface.
  IconButton: {
    onChange: (v, prop) => {
      if (prop === 'tone' && v.tone === 'neutral-inverse') return { ...v, variant: 'subtle' };
      if (prop === 'variant' && v.variant !== 'subtle' && v.tone === 'neutral-inverse') return { ...v, tone: 'neutral' };
      return v;
    },
    isInverse: (v) => v.tone === 'neutral-inverse',
  },
  // Two different channels of one color space. Choosing one that doesn't go with the other clears the other, and the
  // area picks it.
  ColorArea: {
    onChange: (v, prop) => {
      if (prop !== 'xChannel' && prop !== 'yChannel') return v;
      const other = prop === 'xChannel' ? 'yChannel' : 'xChannel';
      const clash = v[other] !== undefined && (v[other] === v[prop] || !spaceFor([v[prop], v[other]]));
      return clash ? { ...v, [other]: undefined } : v;
    },
    props: (v) => ({ colorSpace: spaceFor([v.xChannel, v.yChannel]) }),
    resetKey: (v) => `${String(v.xChannel)} ${String(v.yChannel)}`,
  },
  ColorSlider: {
    props: (v) => ({ colorSpace: spaceFor([v.channel]) }),
    resetKey: (v) => String(v.channel),
  },
  // The channel and the color space go together; a new channel starts on the middle half of its range (the story's
  // 30°–90° only suits hue).
  ColorRangeSlider: {
    onChange: (v, prop) => {
      const space = (v.colorSpace as ColorSpace | undefined) ?? 'hsl';
      const channel = v.channel as ColorChannel;
      if (prop === 'channel' && !SPACES[space].includes(channel)) return { ...v, colorSpace: spaceFor([channel]) };
      if (prop === 'colorSpace' && !SPACES[space].includes(channel)) return { ...v, channel: SPACES[space][0] };
      return v;
    },
    props: (v) => {
      const channel = v.channel as ColorChannel;
      if (channel === 'hue') return {};
      return { defaultValue: middleHalf(channel, (v.colorSpace as ColorSpace | undefined) ?? spaceFor([channel])!) };
    },
    resetKey: (v) => `${String(v.channel)} ${String(v.colorSpace)}`,
  },
};

/** Whether text is a color the components can take (a hex, rgb(), hsl()…). */
export function isColor(text: string) {
  try {
    parseColor(text);
    return true;
  } catch {
    return false;
  }
}
