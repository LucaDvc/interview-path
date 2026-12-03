const raw = import.meta.glob('./items/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

export type GroupId = 'plan' | 'coding' | 'patterns' | 'design' | 'java' | 'ai' | 'stories' | 'scripts'

export interface Item {
  code: string
  title: string
  body: string
  group: GroupId
}

export const GROUPS: { id: GroupId; name: string }[] = [
  { id: 'plan', name: 'The plan' },
  { id: 'coding', name: 'Coding exercises' },
  { id: 'patterns', name: 'Algorithm patterns' },
  { id: 'design', name: 'Design prompts' },
  { id: 'java', name: 'Java and Spring topics' },
  { id: 'ai', name: 'AI-native topics' },
  { id: 'stories', name: 'Story bank' },
  { id: 'scripts', name: 'Session scripts' },
]

const PLAN_ORDER = ['plan-overview', 'plan-roles', 'plan-rhythm', 'plan-phases', 'plan-resources']

function groupOf(code: string): GroupId {
  if (code.startsWith('plan-')) return 'plan'
  if (code.startsWith('script-')) return 'scripts'
  if (code === 'stuck' || /^L\d/.test(code)) return 'coding'
  if (/^P\d/.test(code)) return 'patterns'
  if (/^D\d/.test(code)) return 'design'
  if (code.startsWith('T3-')) return 'java'
  if (code.startsWith('T5-')) return 'ai'
  if (/^S\d/.test(code)) return 'stories'
  throw new Error(`No group for item ${code}`)
}

function parse(path: string, text: string): Item {
  const code = path.replace('./items/', '').replace('.md', '')
  const [first, ...rest] = text.split('\n')
  if (!first.startsWith('# ')) throw new Error(`Item ${code} must start with a "# Title" line`)
  return { code, title: first.slice(2).trim(), body: rest.join('\n').trim(), group: groupOf(code) }
}

function sortKey(item: Item): string {
  if (item.group === 'plan') return String(PLAN_ORDER.indexOf(item.code)).padStart(3, '0')
  if (item.code === 'stuck') return 'zzz'
  return item.code.replace(/\d+/g, (n) => n.padStart(3, '0'))
}

export const ITEMS: Record<string, Item> = Object.fromEntries(
  Object.entries(raw).map(([path, text]) => {
    const item = parse(path, text)
    return [item.code, item]
  }),
)

export function itemsInGroup(group: GroupId): Item[] {
  return Object.values(ITEMS)
    .filter((item) => item.group === group)
    .sort((a, b) => sortKey(a).localeCompare(sortKey(b)))
}

export function itemLabel(item: Item): string {
  const titled = item.group === 'plan' || item.group === 'scripts' || item.code === 'stuck'
  return titled ? item.title : `${item.code} ${item.title}`
}

export function requireItem(code: string): Item {
  const item = ITEMS[code]
  if (!item) throw new Error(`Unknown item ${code}`)
  return item
}
