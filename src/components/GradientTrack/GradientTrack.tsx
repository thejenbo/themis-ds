import * as stylex from '@stylexjs/stylex';
import { type PointerEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  type Color,
  Label,
  parseColor,
  Slider,
  type SliderProps,
  type SliderRenderProps,
  SliderThumb,
  type SliderThumbRenderProps,
  SliderTrack,
  type SliderTrackRenderProps,
  useLocale,
} from 'react-aria-components';

import { border as borderWidth } from '../../tokens/borderWidth.stylex';
import { color } from '../../tokens/colorTheme.stylex';
import { border as borderPrimitive } from '../../tokens/primitives.stylex';
import { border as radius } from '../../tokens/radius.stylex';
import { spacing } from '../../tokens/spacing.stylex';
import { textStyles } from '../../styles/type-styles';
import { CHECKERBOARD, colorFill, colorThumb, colorTrack, HALF_THUMB } from '../../utils/color';
import { focusRing } from '../../utils/focus-ring';
import { racStyles } from '../../utils/stylex-rac';
import { touchTarget } from '../../utils/touch-target';
import { Icon } from '../Icon';
import { IconButton } from '../IconButton';

/** One color of a gradient and where it sits along it. */
export interface GradientStop {
  /** Where the color sits, from 0 (the start) to 1 (the end). */
  offset: number;
  /** The color, as a CSS color string or a parsed `Color`. */
  color: string | Color;
}

/** A stop as GradientTrack hands it back: the color is always a parsed `Color`. */
export interface GradientStopValue extends GradientStop {
  color: Color;
}

export interface GradientTrackProps
  extends Omit<
    SliderProps<number[]>,
    | 'className'
    | 'style'
    | 'children'
    | 'orientation'
    | 'value'
    | 'defaultValue'
    | 'onChange'
    | 'onChangeEnd'
    | 'minValue'
    | 'maxValue'
    | 'step'
    | 'formatOptions'
  > {
  /** The stops, in order from start to end (controlled). Two or more. Use with `onChange`. */
  value?: GradientStop[];
  /** The starting stops (uncontrolled). Two or more, in order from start to end. */
  defaultValue?: GradientStop[];
  /**
   * Called whenever the stops change: a stop moves, or one is added (by pressing the track) or removed. To change a
   * stop's color, set a new `value` with it.
   */
  onChange?: (value: GradientStopValue[]) => void;
  /** Called once a change is done: a stop let go (or after a key press), added or removed. Use it for saving. */
  onChangeEnd?: (value: GradientStopValue[]) => void;
  /** The index of the selected stop, the one outside controls edit (controlled). */
  selectedStop?: number;
  /**
   * The stop selected at first (uncontrolled).
   * @default 0
   */
  defaultSelectedStop?: number;
  /** Called when a stop is selected: pressed, dragged, focused, added, or next to a removed one. */
  onSelectedStopChange?: (index: number) => void;
  /** The setting's name, shown above the track. Without it, give the track an `aria-label`. */
  label?: ReactNode;
  /**
   * With a `label`, show how many colors there are at the end of the label row ("3 colors").
   * @default true
   */
  showValue?: boolean;
  /**
   * Keep space above the track for the remove button over a selected middle stop. Turn it off for a compact track
   * that's only as tall as itself: the button then sits over whatever is above it, so leave 36px clear there yourself.
   * @default true
   */
  reserveRemoveSpace?: boolean;
  /**
   * The remove button's accessible name, given the stop's number (1 for the first).
   * @default (n) => `Remove color stop ${n}`
   */
  removeLabel?: (stopNumber: number) => string;
  /** Layout-only StyleX overrides (margin, flex, grid placement). Do not restyle colors or size. */
  xstyle?: stylex.StyleXStyles;
}

const toColor = (c: string | Color) => (typeof c === 'string' ? parseColor(c) : c);
const normalize = (stops: GradientStop[]): GradientStopValue[] => stops.map((s) => ({ offset: s.offset, color: toColor(s.color) }));

/**
 * CSS `linear-gradient` for a set of stops, e.g. to paint the shape the gradient fills.
 * @param direction A CSS gradient direction, e.g. `to right` or `135deg`.
 */
export function gradientCss(stops: GradientStop[], direction = 'to right'): string {
  const parts = stops.map((s) => `${toColor(s.color).toString('css')} ${round(s.offset * 100)}%`);
  return `linear-gradient(${direction}, ${parts.join(', ')})`;
}

const round = (n: number) => Math.round(n * 100) / 100;

/** The track's gradient: each stop's color under its stop's center, which travels half a stop in from each end. */
function trackGradient(stops: GradientStopValue[], direction: 'ltr' | 'rtl') {
  const parts = stops.map((s) => `${s.color.toString('css')} calc(${HALF_THUMB} + (100% - 2 * ${HALF_THUMB}) * ${round(s.offset)})`);
  const gradient = `linear-gradient(to ${direction === 'rtl' ? 'left' : 'right'}, ${parts.join(', ')})`;
  return stops.some((s) => s.color.getChannelValue('alpha') < 1) ? `${gradient}, ${CHECKERBOARD}` : gradient;
}

/** The color part way between two stops (in RGB, with alpha), in the first stop's color space. */
function mix(a: GradientStopValue, b: GradientStopValue, offset: number): Color {
  const t = b.offset === a.offset ? 0 : (offset - a.offset) / (b.offset - a.offset);
  const [ca, cb] = [a.color.toFormat('rgb'), b.color.toFormat('rgb')];
  const at = (ch: 'red' | 'green' | 'blue' | 'alpha') => ca.getChannelValue(ch) + (cb.getChannelValue(ch) - ca.getChannelValue(ch)) * t;
  const rgb = parseColor(`rgba(${Math.round(at('red'))}, ${Math.round(at('green'))}, ${Math.round(at('blue'))}, ${round(at('alpha'))})`);
  return rgb.toFormat(a.color.getColorSpace());
}

/** Controlled when `value` is given, otherwise keeps its own state. */
function useControllable<T>(value: T | undefined, initial: () => T, onChange?: (v: T) => void): [T, (v: T) => void] {
  const [own, setOwn] = useState(initial);
  const current = value ?? own;
  return [
    current,
    (next) => {
      if (value === undefined) setOwn(next);
      onChange?.(next);
    },
  ];
}

/**
 * The colors of a gradient along a track: two or more stops, each a square swatch of its color. Drag a stop to move it,
 * press one to select it for editing with outside controls (e.g. a hue ColorSlider and a ColorArea strip), and press
 * the track to add a stop there. The first and last stops stay; a selected stop between them shows a remove button
 * above it (or press Delete). Built on React Aria `Slider` with a thumb per stop: stops can't pass each other, arrow
 * keys move the focused one, and Page Up/Down take bigger steps.
 */
export function GradientTrack({
  value: valueProp,
  defaultValue,
  onChange,
  onChangeEnd,
  selectedStop,
  defaultSelectedStop = 0,
  onSelectedStopChange,
  label,
  showValue = true,
  reserveRemoveSpace = true,
  removeLabel = (n) => `Remove color stop ${n}`,
  xstyle,
  ...props
}: GradientTrackProps) {
  const { direction } = useLocale();
  const controlled = useMemo(() => (valueProp ? normalize(valueProp) : undefined), [valueProp]);
  const [stops, setStops] = useControllable(controlled, () => normalize(defaultValue ?? [{ offset: 0, color: '#000' }, { offset: 1, color: '#fff' }]), onChange);
  const [selected, setSelected] = useControllable(selectedStop, () => defaultSelectedStop, onSelectedStopChange);
  const [isDragging, setDragging] = useState(false);
  const pill = useRef<HTMLDivElement>(null);
  // Focus moves to a stop once it's on the page (after one is added or removed).
  const [focusNext, setFocusNext] = useState<number | null>(null);
  useEffect(() => {
    if (focusNext == null) return;
    pill.current?.querySelectorAll<HTMLInputElement>('[data-gradient-stop] input')[focusNext]?.focus();
    setFocusNext(null);
  }, [focusNext]);

  const isDisabled = props.isDisabled ?? false;
  const last = stops.length - 1;
  const current = Math.min(Math.max(selected, 0), last);
  const select = (i: number) => {
    if (i !== current) setSelected(i);
  };
  const commit = (next: GradientStopValue[]) => {
    setStops(next);
    onChangeEnd?.(next);
  };
  const remove = (i: number) => {
    if (i <= 0 || i >= last || isDisabled) return;
    commit(stops.filter((_, j) => j !== i));
    setSelected(i - 1);
    setFocusNext(i - 1);
  };

  // Pressing the track (not a stop or the remove button) adds a stop there, colored as the gradient is at that point.
  const addAt = (e: PointerEvent<HTMLDivElement>) => {
    if (isDisabled || e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('[data-gradient-stop], button')) return;
    e.preventDefault();
    e.stopPropagation();
    const box = e.currentTarget.getBoundingClientRect();
    const inset = parseFloat(getComputedStyle(e.currentTarget).paddingInlineStart) || 0;
    let t = (e.clientX - box.left - inset) / (box.width - 2 * inset);
    if (direction === 'rtl') t = 1 - t;
    const offset = Math.round(Math.min(1, Math.max(0, t)) * 100) / 100;
    const at = stops.findIndex((s) => s.offset > offset);
    const i = at === -1 ? last : Math.max(at, 1);
    const [before, after] = [stops[i - 1], stops[i]];
    if (!before || !after) return;
    const next = [...stops.slice(0, i), { offset, color: mix(before, after, offset) }, ...stops.slice(i)];
    commit(next);
    setSelected(i);
    setFocusNext(i);
  };

  const ariaLabel = props['aria-label'] ?? (label == null && !props['aria-labelledby'] ? 'Gradient' : undefined);
  const showRemove = !isDisabled && !isDragging && current > 0 && current < last;
  const room = reserveRemoveSpace && (label != null ? styles.removeRoomBelowLabel : styles.removeRoom);

  return (
    <Slider<number[]>
      {...props}
      aria-label={ariaLabel}
      value={stops.map((s) => s.offset * 100)}
      onChange={(v) => {
        setDragging(true);
        setStops(stops.map((s, i) => ({ ...s, offset: (v[i] ?? s.offset * 100) / 100 })));
      }}
      onChangeEnd={(v) => {
        setDragging(false);
        onChangeEnd?.(stops.map((s, i) => ({ ...s, offset: (v[i] ?? s.offset * 100) / 100 })));
      }}
      minValue={0}
      maxValue={100}
      step={1}
      formatOptions={{ style: 'unit', unit: 'percent', maximumFractionDigits: 0 }}
      {...racStyles<SliderRenderProps>(() => [styles.slider, xstyle])}
    >
      {label != null && (
        <div {...stylex.props(styles.labelRow)}>
          <Label {...stylex.props(textStyles.label, styles.label)}>{label}</Label>
          {showValue && <output {...stylex.props(textStyles.label, styles.output)}>{stops.length} colors</output>}
        </div>
      )}
      <div
        ref={pill}
        onPointerDownCapture={addAt}
        {...stylex.props(colorTrack.pill, isDisabled && colorTrack.pillDisabled, room, !isDisabled && styles.addCursor)}
        style={isDisabled ? undefined : { background: trackGradient(stops, direction) }}
      >
        <SliderTrack
          className={(s: SliderTrackRenderProps) => stylex.props(colorTrack.track, styles.track, s.isDisabled && colorTrack.trackDisabled).className ?? ''}
          style={({ defaultStyle }) => ({ ...defaultStyle, background: 'none' })}
        >
          {stops.map((stop, index) => {
            const isSelected = index === current && !isDisabled;
            return (
              <SliderThumb
                key={index}
                index={index}
                aria-label={`Color stop ${index + 1} of ${stops.length}`}
                data-gradient-stop=""
                data-selected={isSelected || undefined}
                data-themis-touch-target=""
                onFocus={() => select(index)}
                onKeyDown={(e) => {
                  if (e.key === 'Delete' || e.key === 'Backspace') remove(index);
                  else e.continuePropagation();
                }}
                {...racStyles<SliderThumbRenderProps>((t) => [
                  colorThumb.thumb,
                  styles.stop,
                  t.isHovered && !t.isDragging && colorThumb.hovered,
                  isSelected && styles.selected,
                  isSelected && t.isHovered && !t.isDragging && styles.selectedHovered,
                  t.isDragging && colorThumb.dragging,
                  t.isDisabled && colorThumb.disabled,
                  touchTarget.area,
                  focusRing.base,
                  t.isFocusVisible && focusRing.visible,
                  t.isFocusVisible && (isSelected ? styles.focusAroundSelected : styles.focusAround),
                ])}
              >
                <span
                  aria-hidden="true"
                  {...stylex.props(colorThumb.fill, styles.fill, isDisabled && colorThumb.fillDisabled)}
                  style={isDisabled ? undefined : { background: colorFill(stop.color) }}
                />
              </SliderThumb>
            );
          })}
        </SliderTrack>
        {showRemove && (
          <div {...stylex.props(styles.removeLane)}>
            <div {...stylex.props(styles.removeAt)} style={{ insetInlineStart: `${(stops[current]?.offset ?? 0) * 100}%`, transform: `translateX(${direction === 'rtl' ? 50 : -50}%)` }}>
              <IconButton
                size="micro"
                variant="outline"
                tone="neutral"
                aria-label={removeLabel(current + 1)}
                onPress={() => remove(current)}
                xstyle={styles.removeTarget}
              >
                <Icon name="x" />
              </IconButton>
            </div>
          </div>
        )}
      </div>
    </Slider>
  );
}

// A selected stop is 32px (34px hovered); the remove button sits 4px above it.
const SELECTED_HALF = '16px';
const PILL_HALF = '8px';
// Half a resting stop (utils/color HALF_THUMB): the stops' centers travel this far in from each end.
const HALF_STOP = '14px';
// From the top of the track to the top of a selected stop.
const ABOVE_TRACK = `calc(${SELECTED_HALF} - ${PILL_HALF})`;
const selectedBorder = `calc(${borderWidth.widthMandatory} + ${borderPrimitive.width2})`;
const focusGap = `calc(${spacing['3xs']} + ${borderWidth.widthFocusRing})`;

const styles = stylex.create({
  slider: { display: 'flex', flexDirection: 'column', gap: spacing.xs, width: '100%' },
  labelRow: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs, color: color.text },
  label: { minWidth: 0 },
  output: { marginInlineStart: 'auto', fontVariantNumeric: 'tabular-nums' },
  // Room for the remove button: 24px, 4px above a selected stop, which reaches 8px above the track.
  removeRoom: { marginTop: `calc(24px + ${spacing['2xs']} + ${ABOVE_TRACK})` },
  // The label row's gap already gives some of it.
  removeRoomBelowLabel: { marginTop: `calc(24px + ${spacing['2xs']} + ${ABOVE_TRACK} - ${spacing.xs})` },
  // Pressing the track adds a stop.
  addCursor: { cursor: 'copy' },
  track: { cursor: 'inherit' },
  // Figma "Gradient stop": a square color thumb (the swatch radius).
  stop: { boxSizing: 'border-box', borderRadius: radius.radiusMd },
  fill: { borderRadius: `max(0px, calc(${radius.radiusMd} - ${borderWidth.widthMandatory}))` },
  // Selected: bigger, with a thicker outline (2px more than the stop's own).
  selected: { width: '32px', height: '32px', borderWidth: selectedBorder },
  selectedHovered: { width: '34px', height: '34px' },
  // The focus ring goes outside the border (focusRing's own offset assumes border/width/sm).
  focusAround: { '::before': { inset: `calc(-1 * (${focusGap} + ${borderWidth.widthMandatory}))` } },
  focusAroundSelected: { '::before': { inset: `calc(-1 * (${focusGap} + ${selectedBorder}))` } },
  // Lines up with the track's thumbs (inset half a stop at each end), so `left: offset%` is over the stop.
  removeLane: {
    position: 'absolute',
    insetBlock: 0,
    insetInline: HALF_STOP,
    pointerEvents: 'none',
  },
  removeAt: {
    position: 'absolute',
    bottom: `calc(100% + ${ABOVE_TRACK} + ${spacing['2xs']})`,
    display: 'flex',
    pointerEvents: 'auto',
    // Under the stops (z-index 2): where their touch areas meet, the tap drags the stop rather than removing it.
    zIndex: 1,
  },
  /*
   * On touch screens the remove button's touch area grows sideways and upward only (44 × 34px), never down over the
   * stop below it, so a tap meant to grab the selected stop can't remove it (and touch targets don't overlap).
   */
  removeTarget: {
    '::after': {
      top: 'auto',
      bottom: 0,
      height: 'max(100%, 34px)',
      transform: 'translateX(-50%)',
    },
  },
});
