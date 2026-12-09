// url=https://www.figma.com/design/tRoAewIghL1YbnTio6fkkw/Themis-Design-System?node-id=2064-17480
// source=src/components/Tooltip/Tooltip.tsx
// component=Tooltip
import figma from 'figma'
const instance = figma.selectedInstance

// Figma `position` is `placement`, with the same values. Top is the default, so it's left out.
const placement = instance.getEnum('position', {
  top: undefined,
  bottom: 'bottom',
  left: 'left',
  right: 'right',
  'top start': 'top start',
  'top end': 'top end',
  'bottom start': 'bottom start',
  'bottom end': 'bottom end',
})
const hasHeading = instance.getEnum('heading', { true: true, false: false })

// The "Tooltip Content" slot holds the heading and text layers; the code takes them as `title` and children.
const headingLayer = instance.findText('Tooltip Heading')
const title = headingLayer.type === 'TEXT' ? headingLayer.textContent : 'Tooltip heading'
const textLayer = instance.findText('Some extra info')
const text = textLayer.type === 'TEXT' ? textLayer.textContent : 'Tooltip text'

// `dismissable` is the DismissableTooltip component. The "Close" slot holds an IconButton; its icon becomes
// `closeIcon` when it isn't the x, and anything else in the slot needs writing by hand.
const isDismissable = instance.getBoolean('dismissable')
let closeIcon = ''
if (isDismissable) {
  const button = instance.findInstance('Close Button', { traverseInstances: true })
  if (button.type !== 'INSTANCE') {
    closeIcon = ' closeIcon={/* the Close slot */}'
  } else {
    const icons = button.findConnectedInstances((node) => node.codeConnectId() === 'icon', { traverseInstances: true })
    const meta = icons[0] && icons[0].type === 'INSTANCE' ? icons[0].executeTemplate().metadata : undefined
    const name = meta && meta.props && typeof meta.props.name === 'string' ? meta.props.name : undefined
    if (!name) closeIcon = ' closeIcon={/* the close button\'s icon */}'
    else if (name !== 'x') closeIcon = ` closeIcon={<Icon name="${name}" />} closeLabel="Close"`
  }
}

const shared = `${placement ? ` placement="${placement}"` : ''}${hasHeading ? ` title="${title}"` : ''}`

export default {
  example: isDismissable
    ? figma.code`<DismissableTooltip triggerRef={triggerRef}${shared}${closeIcon}>${text}</DismissableTooltip>`
    : figma.code`<Tooltip${shared}>${text}</Tooltip>`,
  imports: isDismissable
    ? [closeIcon.includes('<Icon') ? 'import { DismissableTooltip, Icon } from "themis-ds"' : 'import { DismissableTooltip } from "themis-ds"']
    : ['import { Tooltip } from "themis-ds"'],
  id: 'tooltip',
  metadata: { nestable: true },
}
