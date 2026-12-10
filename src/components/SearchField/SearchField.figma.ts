// url=https://www.figma.com/design/tRoAewIghL1YbnTio6fkkw/Themis-Design-System?node-id=2478-2802
// source=src/components/SearchField/SearchField.tsx
// component=SearchField
import figma from 'figma'
const instance = figma.selectedInstance

// Focused comes from interaction, not props.
const state = instance.getEnum('state', { default: 'default', focused: 'default', errored: 'errored', disabled: 'disabled' })
const hasDescription = instance.getEnum('description', { true: true, false: false })
const isEmpty = instance.getEnum('empty', { true: true, false: false })

// Label, help text and error are in the nested "Input Base"; the text and the search icon are in its "Search Box".
const base = instance.findInstance('Input Base')
function readText(layerName: string, fallback: string): string {
  if (base.type !== 'INSTANCE') return fallback
  const layer = base.findText(layerName, { traverseInstances: true })
  return layer.type === 'TEXT' ? layer.textContent : fallback
}
function attr(name: string, value: string): string {
  return value.includes('"') ? ` ${name}={${JSON.stringify(value)}}` : ` ${name}="${value}"`
}
const box = base.type === 'INSTANCE' ? base.findInstance('Search Box', { traverseInstances: true }) : undefined
const hideIcon = box && box.type === 'INSTANCE' ? box.getBoolean('searchIcon') === false : false

// The "Icon" and "Clear" slots. Slot contents are found by Code Connect id (getSlot is empty once nested), and the
// Icon component's own template gives each icon's name. The Icon slot comes first in layer order.
const icons =
  box && box.type === 'INSTANCE'
    ? box.findConnectedInstances((node) => node.codeConnectId() === 'icon', { traverseInstances: true })
    : []
const names = icons.map((layer) => {
  const meta = layer.type === 'INSTANCE' ? layer.executeTemplate().metadata : undefined
  return meta && meta.props && typeof meta.props.name === 'string' ? meta.props.name : undefined
})
const clear = box && box.type === 'INSTANCE' ? box.findInstance('Clear Button', { traverseInstances: true }) : undefined
const clearIsDefault = !!clear && clear.type === 'INSTANCE'

// The last Icons belong to the Clear slot: inside the default button's own "Icon" slot (the x, another Icon or a
// drawing), or an Icon put straight into the Clear slot.
const rest = names.slice()
let clearIconName: string | undefined
let clearIsDrawing = false
if (clearIsDefault && clear && clear.type === 'INSTANCE') {
  const inButton = clear.findConnectedInstances((node) => node.codeConnectId() === 'icon', { traverseInstances: true }).length
  if (inButton === 0) clearIsDrawing = true
  else clearIconName = rest.splice(rest.length - inButton)[0]
} else if (rest.length > 1) {
  clearIconName = rest.pop()
}
const startName = rest[0]

let icon = ''
if (!hideIcon) {
  if (!startName) icon = ' icon={/* the Icon slot\'s drawing */}'
  else if (startName !== 'search') icon = ` icon={<Icon name="${startName}" size="medium" />}`
}

let clearContent = ''
if (clearIsDefault) {
  // The default round button: only a different icon or drawing in its Icon slot changes the code.
  if (clearIsDrawing) clearContent = ' clearContent={/* the clear button\'s drawing */} clearLabel="Clear"'
  else if (clearIconName && clearIconName !== 'x') clearContent = ` clearContent={<Icon name="${clearIconName}" size="xsmall" />} clearLabel="Clear"`
} else {
  // Something else in the Clear slot: an Icon goes in the round button; anything else (e.g. "Clear" text) needs
  // writing by hand: clearContent="Clear" for a text button.
  clearContent = clearIconName
    ? ` clearContent={<Icon name="${clearIconName}" size="xsmall" />} clearLabel="Clear"`
    : ' clearContent={/* the Clear slot */}'
}

const label = readText('label', 'Search')
const content = readText('input content', '')
const description = hasDescription ? readText('here’s some helpful context!', '') : ''
const errorMessage = state === 'errored' ? readText('a helpful error message :-)', '') : ''

export default {
  example: figma.code`<SearchField${attr('label', label)}${isEmpty && content ? attr('placeholder', content) : ''}${
    !isEmpty && content ? attr('defaultValue', content) : ''
  }${description ? attr('description', description) : ''}${hideIcon ? ' hideIcon' : ''}${icon}${clearContent}${state === 'errored' ? ' isInvalid' : ''}${
    errorMessage ? attr('errorMessage', errorMessage) : ''
  }${state === 'disabled' ? ' isDisabled' : ''} />`,
  imports: icon.includes('<Icon') || clearContent.includes('<Icon') ? ['import { Icon, SearchField } from "themis-ds"'] : ['import { SearchField } from "themis-ds"'],
  id: 'search-field',
  metadata: { nestable: true },
}
