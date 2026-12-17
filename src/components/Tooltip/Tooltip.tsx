import * as stylex from '@stylexjs/stylex';
import { type KeyboardEvent, type ReactNode, type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useId, useInteractOutside, useOverlayPosition } from 'react-aria';
import {
  OverlayArrow,
  TooltipContext,
  type OverlayArrowRenderProps,
  Tooltip as AriaTooltip,
  type TooltipProps as AriaTooltipProps,
  type TooltipRenderProps,
  TooltipTrigger as AriaTooltipTrigger,
  type TooltipTriggerComponentProps,
  useLocale,
  useSlottedContext,
} from 'react-aria-components';

import { border as borderWidth } from '../../tokens/borderWidth.stylex';
import { color } from '../../tokens/colorTheme.stylex';
import { font as fontTheme } from '../../tokens/fontTheme.stylex';
import { duration, easing } from '../../tokens/motion.stylex';
import { border as radius } from '../../tokens/radius.stylex';
import { dropShadow } from '../../tokens/shadows.stylex';
import { spacing } from '../../tokens/spacing.stylex';
import { font } from '../../tokens/typography.stylex';
import { racStyles } from '../../utils/stylex-rac';
import { Icon } from '../Icon';
import { IconButton } from '../IconButton';

export type TooltipPlacement =
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'top start'
  | 'top end'
  | 'bottom start'
  | 'bottom end';

export interface TooltipTriggerProps extends TooltipTriggerComponentProps {
  /**
   * Milliseconds the pointer rests on the trigger before the tooltip shows. Once one tooltip is showing, moving
   * to another trigger shows its tooltip straight away. Keyboard focus shows it immediately.
   * @default 400
   */
  delay?: number;
}

/**
 * Connects a Tooltip to the element it describes. The first child is the trigger (a Button, IconButton or other
 * focusable Themis control); the second is the `Tooltip`.
 */
export function TooltipTrigger({ delay = 400, ...props }: TooltipTriggerProps) {
  return <AriaTooltipTrigger delay={delay} {...props} />;
}

export interface TooltipProps
  extends Omit<
    AriaTooltipProps,
    'className' | 'style' | 'children' | 'offset' | 'crossOffset' | 'arrowBoundaryOffset' | 'containerPadding' | 'placement'
  > {
  /** The hint. Plain text only: a tooltip can't be focused, so links and buttons inside it can't be reached. */
  children: ReactNode;
  /** Optional short heading above the text, in bold. */
  title?: ReactNode;
  /**
   * Side of the trigger the tooltip appears on. `start` and `end` line its edge up with the trigger's.
   * If there isn't room, it flips to the other side.
   * @default 'top'
   */
  placement?: TooltipPlacement;
  /** Layout-only StyleX overrides. Do not restyle colors, type or size. */
  xstyle?: stylex.StyleXStyles;
}

// Figma: the arrow is 18×12, its tip 8px outside the box and its base 4px inside, over the border.
const ARROW_OUT = 8;
// The arrow stays at least spacing.xs from the box's ends. Above and below, it also clears the rounded corner (see
// `edge` below). Beside, it can't: a one-line tooltip is 40px tall, all curve at a large radius, so the arrow sits
// on the curve and its outline bends into it.
const ARROW_EDGE = 8;
// Half the arrow's base.
const ARROW_HALF = 9;
// Space between the trigger and the arrow tip: spacing.2xs.
const GAP = 4;

/**
 * A short hint about a control, shown on hover and keyboard focus, such as "Copy link" on an icon button.
 * Built on React Aria `Tooltip`: it's linked to the trigger with aria-describedby, Escape closes it, and the
 * pointer can move onto it without it closing. Use inside a `TooltipTrigger`.
 */
export function Tooltip({ children, title, placement = 'top', xstyle, ...props }: TooltipProps) {
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useSlottedContext(TooltipContext)?.triggerRef;
  const { edge, crossOffset } = useArrowGeometry(ref, triggerRef, placement);
  return (
    <AriaTooltip
      {...props}
      ref={ref}
      placement={placement}
      offset={ARROW_OUT + GAP}
      crossOffset={crossOffset}
      containerPadding={16}
      arrowBoundaryOffset={edge}
      {...racStyles<TooltipRenderProps>((s) => [
        styles.tooltip,
        s.isEntering && enter[s.placement ?? 'top'],
        s.isExiting && styles.exit,
        xstyle,
      ])}
    >
      <OverlayArrow {...racStyles<OverlayArrowRenderProps>((s) => [styles.arrow, arrowAt[s.placement ?? 'top']])}>
        {({ placement: side }) => <Arrow side={side ?? 'top'} />}
      </OverlayArrow>
      {/* Covers the arrow's sides where they run inside the border. */}
      <span aria-hidden="true" {...stylex.props(styles.cover)} />
      {title != null && <span {...stylex.props(styles.title)}>{title}</span>}
      <span {...stylex.props(styles.text)}>{children}</span>
    </AriaTooltip>
  );
}

/**
 * Where the arrow may sit and how far to shift the box for it. Above or below, the arrow stays off the rounded
 * corners. With start or end, the box moves out past the trigger's edge just enough for that, so the arrow still
 * points at the trigger's middle and every corner keeps its radius.
 */
function useArrowGeometry(ref: RefObject<HTMLElement | null>, triggerRef: RefObject<Element | null> | undefined, placement: TooltipPlacement) {
  const { direction } = useLocale();
  // The box's corner radius in px, once it's on the page (the theme sets it).
  const [corner, setCorner] = useState(0);
  useLayoutEffect(() => {
    if (ref.current) setCorner(parseFloat(getComputedStyle(ref.current).borderTopLeftRadius) || 0);
  });
  const [, align] = placement.split(' ') as [string, 'start' | 'end' | undefined];
  const isVertical = placement.startsWith('top') || placement.startsWith('bottom');
  const edge = isVertical ? Math.max(ARROW_EDGE, corner) : ARROW_EDGE;
  const triggerSize = triggerRef?.current?.getBoundingClientRect().width ?? 0;
  const shift = align && isVertical ? Math.max(0, edge + ARROW_HALF - triggerSize / 2) : 0;
  const towardStart = (align === 'start') === (direction === 'ltr');
  return { edge, crossOffset: towardStart ? -shift : shift };
}

export interface DismissableTooltipProps {
  /**
   * The control it points at. Put the tooltip right after that control in the page, so Tab moves from the control
   * to the close button.
   */
  triggerRef: RefObject<Element | null>;
  /** Whether it's showing (controlled). The app opens it; it closes itself. */
  isOpen?: boolean;
  /**
   * Whether it's showing at first (uncontrolled).
   * @default true
   */
  defaultOpen?: boolean;
  /** Called when it opens or closes: the close button, Escape, or (with `closeOnInteractOutside`) a click or focus elsewhere. */
  onOpenChange?: (isOpen: boolean) => void;
  /**
   * The hint, as text. With `showCloseButton={false}` it also holds the buttons that close it (such as "Got it"),
   * under the text.
   */
  children: ReactNode;
  /** Optional short heading above the text, in bold. */
  title?: ReactNode;
  /**
   * Side of the control it appears on. If there isn't room, it flips to the other side.
   * @default 'top'
   */
  placement?: TooltipPlacement;
  /**
   * Show the close button in the top-right corner. Hide it only when the content has its own way to close the tip,
   * such as "Got it" or "Next" buttons in a step-by-step tour (they set `isOpen`), or the app closes it by itself.
   * Escape still closes it.
   * @default true
   */
  showCloseButton?: boolean;
  /**
   * Also close on a click outside the tooltip and its control, or when focus moves out of both. Off, it stays until
   * the close button or Escape.
   * @default false
   */
  closeOnInteractOutside?: boolean;
  /**
   * Accessible name of the close button.
   * @default 'Close'
   */
  closeLabel?: string;
  /** The close button's icon, in place of the x. Use an Icon. */
  closeIcon?: ReactNode;
  /** Layout-only StyleX overrides. Do not restyle colors, type or size. */
  xstyle?: stylex.StyleXStyles;
}

/**
 * A tooltip with a close button in its top-right corner, for a hint that stays until it's dismissed, such as pointing
 * out a new feature. The app opens it next to a control; the close button or Escape closes it. It isn't a hover
 * tooltip: it's rendered where you put it, so put it right after its control for the Tab order.
 */
export function DismissableTooltip({
  triggerRef,
  isOpen: isOpenProp,
  defaultOpen = true,
  onOpenChange,
  children,
  title,
  placement = 'top',
  closeOnInteractOutside = false,
  showCloseButton = true,
  closeLabel = 'Close',
  closeIcon,
  xstyle,
}: DismissableTooltipProps) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const isOpen = isOpenProp ?? ownOpen;
  const ref = useRef<HTMLDivElement>(null);
  const arrowRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const textId = useId();
  const { edge, crossOffset } = useArrowGeometry(ref, triggerRef, placement);
  const { overlayProps, arrowProps, placement: side } = useOverlayPosition({
    targetRef: triggerRef,
    overlayRef: ref,
    arrowRef,
    placement,
    offset: ARROW_OUT + GAP,
    crossOffset,
    containerPadding: 16,
    arrowBoundaryOffset: edge,
    isOpen,
  });

  const latest = useRef({ setOwnOpen, onOpenChange, triggerRef });
  latest.current = { setOwnOpen, onOpenChange, triggerRef };
  const close = useRef((restoreFocus: boolean) => {
    const { setOwnOpen, onOpenChange, triggerRef } = latest.current;
    const hadFocus = !!ref.current?.contains(document.activeElement);
    setOwnOpen(false);
    onOpenChange?.(false);
    if (restoreFocus && hadFocus && triggerRef.current instanceof HTMLElement) triggerRef.current.focus();
  }).current;

  // The control is described by the hint, as with a Tooltip.
  useEffect(() => {
    const trigger = triggerRef.current;
    if (!isOpen || !trigger) return;
    const ids = [title != null ? titleId : '', textId].filter(Boolean);
    const before = trigger.getAttribute('aria-describedby');
    trigger.setAttribute('aria-describedby', [before, ...ids].filter(Boolean).join(' '));
    // Escape on the control closes it too.
    const onKey = (e: Event) => {
      if ((e as globalThis.KeyboardEvent).key === 'Escape' && !e.defaultPrevented) close(false);
    };
    trigger.addEventListener('keydown', onKey);
    return () => {
      trigger.removeEventListener('keydown', onKey);
      if (before == null) trigger.removeAttribute('aria-describedby');
      else trigger.setAttribute('aria-describedby', before);
    };
  }, [isOpen, triggerRef, title, titleId, textId, close]);

  const isOutside = (target: EventTarget | null) =>
    target instanceof Node && !ref.current?.contains(target) && !triggerRef.current?.contains(target);
  useInteractOutside({
    ref,
    isDisabled: !isOpen || !closeOnInteractOutside,
    onInteractOutside: (e) => {
      if (isOutside(e.target)) close(false);
    },
  });
  // Focus moving out of both the tooltip and its control.
  useEffect(() => {
    const trigger = triggerRef.current;
    const box = ref.current;
    if (!isOpen || !closeOnInteractOutside || !trigger || !box) return;
    const onFocusOut = (e: Event) => {
      const next = (e as globalThis.FocusEvent).relatedTarget;
      if (next && isOutside(next)) close(false);
    };
    trigger.addEventListener('focusout', onFocusOut);
    box.addEventListener('focusout', onFocusOut);
    return () => {
      trigger.removeEventListener('focusout', onFocusOut);
      box.removeEventListener('focusout', onFocusOut);
    };
  });

  if (!isOpen) return null;
  const at = side ?? 'top';
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close(true);
    }
  };
  return (
    <div
      ref={ref}
      role="group"
      aria-labelledby={title != null ? titleId : undefined}
      aria-label={title == null ? 'Tip' : undefined}
      data-placement={side ?? undefined}
      onKeyDown={onKeyDown}
      {...stylex.props(styles.tooltip, showCloseButton && styles.dismissable, side != null && enter[at], xstyle)}
      style={overlayProps.style}
    >
      <div
        ref={arrowRef}
        {...arrowProps}
        {...stylex.props(styles.arrow, arrowAt[at])}
        style={{
          position: 'absolute',
          transform: at === 'top' || at === 'bottom' ? 'translateX(-50%)' : 'translateY(-50%)',
          ...arrowProps.style,
          // After React Aria's style, which always has `left` and `top` (undefined on the side the arrow sits on).
          ...(at !== 'center' ? { [at]: '100%' } : {}),
        }}
      >
        <Arrow side={at} />
      </div>
      <span aria-hidden="true" {...stylex.props(styles.cover)} />
      <div {...stylex.props(styles.dismissableContent, showCloseButton && styles.besideClose)}>
        {title != null && (
          <span id={titleId} {...stylex.props(styles.title)}>
            {title}
          </span>
        )}
        <div id={textId} {...stylex.props(styles.text)}>
          {children}
        </div>
      </div>
      {showCloseButton && (
        <IconButton size="micro" variant="subtle" tone="neutral" aria-label={closeLabel} onPress={() => close(true)} xstyle={styles.close}>
          {closeIcon ?? <Icon name="x" />}
        </IconButton>
      )}
    </div>
  );
}

/**
 * Drawn pointing down (tooltip above the trigger) and rotated for the other sides. Its fill covers the box's border
 * where they meet, and its sides carry on into the box (past y=0, the base), where the cover hides them. So they
 * join the border wherever they cross it, straight or curved: on a rounded corner, the outline bends into the curve.
 */
function Arrow({ side }: { side: 'top' | 'bottom' | 'left' | 'right' | 'center' }) {
  const d = 'M-6.75 -9L9 12L24.75 -9';
  return (
    <svg width="18" height="12" viewBox="0 0 18 12" aria-hidden="true" {...stylex.props(styles.arrowSvg, rotate[side])}>
      <path d={`${d}Z`} {...stylex.props(styles.arrowFill)} />
      <path d={d} {...stylex.props(styles.arrowLine)} />
    </svg>
  );
}

const fadeIn = stylex.keyframes({ from: { opacity: 0 } });
const fadeOut = stylex.keyframes({ to: { opacity: 0 } });
const fromBelow = stylex.keyframes({ from: { opacity: 0, transform: `translateY(${GAP}px)` } });
const fromAbove = stylex.keyframes({ from: { opacity: 0, transform: `translateY(-${GAP}px)` } });
const fromRight = stylex.keyframes({ from: { opacity: 0, transform: `translateX(${GAP}px)` } });
const fromLeft = stylex.keyframes({ from: { opacity: 0, transform: `translateX(-${GAP}px)` } });

const styles = stylex.create({
  tooltip: {
    position: 'relative',
    zIndex: 300,
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.xs,
    // Figma: 320px at most; never closer than spacing.sm to the screen edges.
    maxWidth: `min(20rem, calc(100vw - 2 * ${spacing.sm}))`,
    // Figma's stroke is inside the box, so the border comes off the padding (40px tall for one line).
    paddingBlock: `calc(${spacing.xs} - ${borderWidth.widthMandatory})`,
    paddingInline: `calc(${spacing.sm} - ${borderWidth.widthMandatory})`,
    borderStyle: 'solid',
    borderWidth: borderWidth.widthMandatory,
    borderColor: color.border,
    borderRadius: radius.radiusMd,
    backgroundColor: color.background,
    color: color.text,
    boxShadow: `${dropShadow.xDefault} ${dropShadow.yDefault} ${dropShadow.blurDefault} ${dropShadow.colorDefault}`,
    fontFamily: fontTheme.familyBody,
    outline: 'none',
    animationDuration: duration.base,
    animationTimingFunction: easing.standard,
  },
  exit: { animationName: fadeOut, animationFillMode: 'forwards' },
  // Figma "dismissable": the text and the close button side by side, the button spacing.xs from the top and end.
  dismissable: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 0,
    paddingInlineEnd: `calc(${spacing.xs} - ${borderWidth.widthMandatory})`,
  },
  dismissableContent: {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.xs,
    minWidth: 0,
    flexGrow: 1,
  },
  besideClose: { paddingInlineEnd: spacing.xs },
  close: { position: 'relative', flexShrink: 0 },
  // The inside of the box (inside the border, with the inner radius), over the arrow and under the text.
  cover: {
    position: 'absolute',
    inset: 0,
    borderRadius: `max(0px, calc(${radius.radiusMd} - ${borderWidth.widthMandatory}))`,
    backgroundColor: color.background,
    pointerEvents: 'none',
  },
  // Figma type/label/base. Positioned, to sit over the cover.
  title: { position: 'relative', fontSize: font.sizeLabel, lineHeight: font.lineHeightLabel, fontWeight: font.weightSemibold },
  // Figma type/body/base.
  text: { position: 'relative', fontSize: font.sizeSm, lineHeight: font.lineHeightSm, fontWeight: font.weightRegular },
  arrow: { display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' },
  arrowSvg: { display: 'block', flexShrink: 0, overflow: 'visible' },
  arrowFill: { fill: color.background },
  arrowLine: {
    fill: 'none',
    stroke: color.border,
    strokeWidth: borderWidth.widthMandatory,
    strokeLinejoin: 'miter',
  },
});

/** Slides 4px away from the trigger as it fades in; fades only with reduced motion. */
const enter = stylex.create({
  top: { animationName: { default: fromBelow, '@media (prefers-reduced-motion: reduce)': fadeIn } },
  bottom: { animationName: { default: fromAbove, '@media (prefers-reduced-motion: reduce)': fadeIn } },
  left: { animationName: { default: fromRight, '@media (prefers-reduced-motion: reduce)': fadeIn } },
  right: { animationName: { default: fromLeft, '@media (prefers-reduced-motion: reduce)': fadeIn } },
  center: { animationName: fadeIn },
});

/*
 * React Aria positions the arrow element from the inside of the border (e.g. `top: 100%` for a tooltip above the
 * trigger), but measures where it should point from the outside. These margins move its base to 4px inside the
 * box's outer edge, as in Figma, and take the border back off the cross axis so it points at the trigger's middle.
 */
const ARROW_IN = 4;
const inset = `calc(${borderWidth.widthMandatory} - ${ARROW_IN}px)`;
const unborder = `calc(-1 * ${borderWidth.widthMandatory})`;
const arrowAt = stylex.create({
  top: { width: '18px', height: '12px', marginTop: inset, marginLeft: unborder },
  bottom: { width: '18px', height: '12px', marginBottom: inset, marginLeft: unborder },
  left: { width: '12px', height: '18px', marginLeft: inset, marginTop: unborder },
  right: { width: '12px', height: '18px', marginRight: inset, marginTop: unborder },
  center: {},
});

const rotate = stylex.create({
  top: {},
  bottom: { transform: 'rotate(180deg)' },
  left: { transform: 'rotate(-90deg)' },
  right: { transform: 'rotate(90deg)' },
  center: {},
});
