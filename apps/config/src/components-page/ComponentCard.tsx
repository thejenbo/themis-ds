import * as stylex from '@stylexjs/stylex';
import { Component, memo, type ReactNode, useState } from 'react';
import { Button, Heading, Select, SelectItem, Switch, Text, TextInput } from 'themis-ds';

import { color } from '../../../../src/tokens/colorTheme.stylex';
import { border as radius } from '../../../../src/tokens/radius.stylex';
import { spacing } from '../../../../src/tokens/spacing.stylex';
import { isColor } from './adjustments';
import type { ComponentEntry, Control } from './registry';
import { Sandbox } from './Sandbox';

/** Shown under a component that takes an error message while its Invalid switch is on. */
const EXAMPLE_ERROR = 'An example error message.';

/**
 * One component on the components page: what it's for, the component itself on a stage, and controls for its design
 * props. The card and controls are in the config tool's style; the component is in a sandbox with the theme being
 * edited. Memoized: a theme change re-renders only the sandbox.
 */
export const ComponentCard = memo(function ComponentCard({ entry }: { entry: ComponentEntry }) {
  const [values, setValues] = useState<Record<string, unknown>>(() => Object.fromEntries(entry.controls.map((c) => [c.prop, c.initial])));
  const [overlayOpen, setOverlayOpen] = useState(false);
  const { Story, adjustment } = entry;
  const set = (prop: string, value: unknown) =>
    setValues((v) => {
      const next = { ...v, [prop]: value };
      return adjustment?.onChange ? adjustment.onChange(next, prop) : next;
    });
  // Invalid on its own only changes a text field's border; with a message it shows what the person would see.
  const shown = {
    ...values,
    ...adjustment?.props?.(values),
    ...(values.isInvalid && entry.hasErrorMessage ? { errorMessage: EXAMPLE_ERROR } : {}),
  };
  const story = <Story key={adjustment?.resetKey?.(values)} {...shown} />;

  return (
    <div {...stylex.props(styles.body)}>
      <div {...stylex.props(styles.intro)}>
        <Heading level={3} size="sm">
          {entry.name}
        </Heading>
        <Text variant="body-base" xstyle={styles.summary}>
          {entry.summary}
        </Text>
      </div>
      <Sandbox name={entry.name}>
        <StoryBoundary name={entry.name} values={values}>
          {entry.isOverlay ? (
            <>
              <Button onPress={() => setOverlayOpen(true)}>Open {entry.name.toLowerCase()}</Button>
              <Story {...shown} isOpen={overlayOpen} onOpenChange={setOverlayOpen} />
            </>
          ) : adjustment?.isInverse?.(values) ? (
            // Made for a dark or brand surface, so it's shown on one.
            <div {...stylex.props(styles.inverse)}>{story}</div>
          ) : (
            story
          )}
        </StoryBoundary>
      </Sandbox>
      {entry.controls.length > 0 && (
        <div {...stylex.props(styles.controls)} role="group" aria-label={`${entry.name} properties`}>
          {entry.controls.map((control) => (
            <ControlField key={control.prop} control={control} value={values[control.prop]} onChange={(v) => set(control.prop, v)} />
          ))}
        </div>
      )}
    </div>
  );
});

function ControlField({ control, value, onChange }: { control: Control; value: unknown; onChange: (value: unknown) => void }) {
  if (control.kind === 'boolean') {
    return (
      <Switch size="micro" isSelected={Boolean(value)} onChange={onChange} xstyle={styles.switch}>
        {control.label}
      </Switch>
    );
  }
  if (control.kind === 'text') {
    return <TextInput label={control.label} value={String(value ?? '')} onChange={onChange} />;
  }
  if (control.kind === 'color') return <ColorControl control={control} value={String(value ?? '')} onChange={onChange} />;
  // A select for every set of values. Options are keyed by their label (values can be undefined or numbers).
  const keyOf = (v: unknown) => control.options.find((o) => o.value === v)?.label ?? 'none';
  const valueOf = (key: unknown) => control.options.find((o) => o.label === key)?.value;
  return (
    <Select label={control.label} value={keyOf(value)} onChange={(k) => onChange(valueOf(k))}>
      {control.options.map((o) => (
        <SelectItem key={o.label} id={o.label}>
          {o.label}
        </SelectItem>
      ))}
    </Select>
  );
}

/** A color typed as text. It reaches the component once it's a whole color, so typing "#7A1F" on the way is fine. */
function ColorControl({ control, value, onChange }: { control: Control; value: string; onChange: (value: unknown) => void }) {
  const [text, setText] = useState(value);
  const valid = isColor(text);
  return (
    <TextInput
      label={control.label}
      value={text}
      onChange={(next) => {
        setText(next);
        if (isColor(next)) onChange(next);
      }}
      isInvalid={!valid}
      errorMessage="Enter a color, like #7A1FEB."
    />
  );
}

/**
 * A story that throws (e.g. a combination of props it doesn't support) shows a note instead of taking the page down,
 * and tries again when a control changes.
 */
class StoryBoundary extends Component<{ name: string; values: unknown; children: ReactNode }, { error: Error | null }> {
  override state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  override componentDidUpdate(previous: { values: unknown }) {
    if (this.state.error && previous.values !== this.props.values) this.setState({ error: null });
  }
  override render() {
    if (this.state.error)
      return (
        <Text variant="caption">
          {this.props.name} can’t show these settings: {this.state.error.message}
        </Text>
      );
    return this.props.children;
  }
}

const styles = stylex.create({
  body: { display: 'flex', flexDirection: 'column', gap: spacing.md },
  intro: { display: 'flex', flexDirection: 'column', gap: spacing['2xs'] },
  summary: { maxWidth: '40rem' },
  controls: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(12rem, 1fr))',
    gap: `${spacing.sm} ${spacing.md}`,
    alignItems: 'end',
  },
  switch: { alignSelf: 'center' },
  // Inside the sandbox, so these are the theme's.
  inverse: { display: 'inline-flex', padding: spacing.md, borderRadius: radius.radiusMd, backgroundColor: color.backgroundInverse },
});
