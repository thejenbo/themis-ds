import * as stylex from '@stylexjs/stylex';
import type { ReactNode, Ref } from 'react';
import {
  Button as AriaButton,
  type ButtonProps as AriaButtonProps,
  type ButtonRenderProps,
  composeRenderProps,
  ProgressBar,
} from 'react-aria-components';
import { usePressMotion } from './use-press-motion';

import { spacing } from '../../tokens/spacing.stylex';
import { focusRing } from '../../utils/focus-ring';
import { interactiveCursor } from '../../utils/interactive-cursor';
import { pressMotion } from '../../utils/press-motion';
import { touchTarget } from '../../utils/touch-target';
import { racStyles } from '../../utils/stylex-rac';
import {
  baseStyles as styles,
  blockPadding,
  type ButtonSize,
  type ButtonTone,
  type ButtonVariant,
  disabledSurfaces,
  layers,
  surfaces,
} from './button-base';

export type { ButtonSize, ButtonTone, ButtonVariant };

export interface ButtonProps extends Omit<AriaButtonProps, 'className' | 'style'> {
  /** The `<button>` element, e.g. for a DismissableTooltip's `triggerRef`. */
  ref?: Ref<HTMLButtonElement>;
  /**
   * Visual emphasis.
   * `default`: filled, for the main action in a region.
   * `outline`: bordered, for secondary actions next to a `default` button.
   * `subtle`: no fill or border until hovered, for low-priority or repeated actions.
   * @default 'default'
   */
  variant?: ButtonVariant;
  /**
   * Vertical padding. All sizes share the same label size, so height follows the typography
   * tokens: 24/32/40px on every screen.
   * @default 'small'
   */
  size?: ButtonSize;
  /**
   * Color family.
   * `brand`: the theme's brand color, for most actions.
   * `neutral`: black and white (inverted in dark themes), for actions that shouldn't draw on the brand color.
   * `danger`: the error color, for destructive actions such as deleting.
   * `warning`, `success`: the status colors, for actions inside a matching status message such as a Toast.
   * @default 'brand'
   */
  tone?: ButtonTone;
  /** Icon shown before the label. Decorative: it is hidden from screen readers, so the label must make sense alone. */
  iconLeft?: ReactNode;
  /** Icon shown after the label. Decorative: it is hidden from screen readers, so the label must make sense alone. */
  iconRight?: ReactNode;
  /**
   * Text announced to screen readers while `isPending` is true.
   * @default 'Loading'
   */
  pendingLabel?: string;
  /** Layout-only StyleX overrides (margin, flex, grid placement). Do not restyle colors or type. */
  xstyle?: stylex.StyleXStyles;
  /**
   * StyleX overrides for the Surface while the button is disabled, applied on top of the standard disabled look.
   * Leave unset: the system's disabled colors are the default and cover almost every case. Use it only when a
   * product has a disabled look of its own (say, one that keeps a user-chosen color). You then own its contrast:
   * the system disabled pairs are no longer what is shown. Has no effect while enabled.
   */
  disabledXstyle?: stylex.StyleXStyles;
}

/**
 * Triggers an action or event, such as submitting a form, opening a dialog or saving a change.
 * Built on React Aria `Button`. For navigation, use `Link` instead.
 *
 * Structure: the `<button>` element is the clickable area, focus ring and touch target, and never
 * changes size. Inside it, the Surface span is the visible button: it carries the fill, the State Layer
 * (hover and press overlay) and the pressed shrink.
 */
export function Button({
  variant = 'default',
  size = 'small',
  tone = 'brand',
  iconLeft,
  iconRight,
  pendingLabel = 'Loading',
  xstyle,
  disabledXstyle,
  children,
  ...props
}: ButtonProps) {
  const { isHeld, pressHandlers } = usePressMotion(props);
  return (
    <AriaButton
      {...props}
      {...pressHandlers}
      data-themis-touch-target=""
      {...racStyles<ButtonRenderProps>((s) => [
        styles.root,
        touchTarget.area,
        focusRing.base,
        s.isFocusVisible && focusRing.visible,
        s.isDisabled ? interactiveCursor.disabled : s.isPending ? interactiveCursor.pending : interactiveCursor.enabled,
        xstyle,
      ])}
    >
      {composeRenderProps(children, (children, s) => {
        const active = (s.isHovered || s.isPressed) && !s.isDisabled;
        return (
          <span
            data-themis-part="surface"
            {...stylex.props(
              styles.surface,
              label.surface,
              pressMotion.base,
              blockPadding[size],
              surfaces[tone][variant],
              layers[tone][variant],
              active && styles.stateLayerOn,
              // Shrink only while actually held, not while a menu it opened is open.
              isHeld && s.isPressed && !s.isDisabled && pressMotion.pressed,
              s.isDisabled && disabledSurfaces[variant],
              s.isDisabled && disabledXstyle,
            )}
          >
            {iconLeft != null && (
              <span aria-hidden="true" {...stylex.props(styles.slot, s.isPending && styles.hidden)}>
                {iconLeft}
              </span>
            )}
            <span {...stylex.props(styles.slot, s.isPending && styles.hidden)}>{children}</span>
            {iconRight != null && (
              <span aria-hidden="true" {...stylex.props(styles.slot, s.isPending && styles.hidden)}>
                {iconRight}
              </span>
            )}
            {s.isPending && (
              <ProgressBar aria-label={pendingLabel} isIndeterminate {...stylex.props(styles.spinnerWrap)}>
                <span {...stylex.props(styles.spinner)} />
              </ProgressBar>
            )}
          </span>
        );
      })}
    </AriaButton>
  );
}

const label = stylex.create({
  surface: { paddingInline: spacing.sm },
});
