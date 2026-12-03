// url=https://www.figma.com/design/tRoAewIghL1YbnTio6fkkw/Themis-Design-System?node-id=2559-202
// source=src/components/GradientTrack/GradientTrack.tsx
// component=GradientTrack
import figma from 'figma'
const instance = figma.selectedInstance

// Figma draws three stops (pink, violet, teal). `focused` is interaction; `selected` picks the starting selection.
const disabled = instance.getEnum('state', { default: false, focused: false, disabled: true })
const selected = instance.getEnum('selected', { middle: 1, end: 0, none: 0 })
// Compact: no label row (the variants have none) and no space kept for the remove button.
const compact = instance.getEnum('reserveRemoveSpace', { true: false, false: true })
const showLabel = !compact && instance.getBoolean('showLabel')
const showValue = instance.getBoolean('showValue')
const label = instance.getString('Label')

export default {
  example: figma.code`<GradientTrack${showLabel ? ` label="${label}"` : ` aria-label="${label}"`}${showLabel && !showValue ? ' showValue={false}' : ''}
  defaultValue={[
    { offset: 0, color: 'hsl(330, 90%, 70%)' },
    { offset: 0.45, color: 'hsl(270, 85%, 60%)' },
    { offset: 1, color: 'hsl(190, 85%, 45%)' },
  ]}${selected ? ' defaultSelectedStop={1}' : ''}${compact ? ' reserveRemoveSpace={false}' : ''}${disabled ? ' isDisabled' : ''}
/>`,
  imports: ['import { GradientTrack } from "themis-ds"'],
  id: 'gradient-track',
  metadata: { nestable: true },
}
