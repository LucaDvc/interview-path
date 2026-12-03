import { GROUPS, ITEMS, itemLabel, itemsInGroup } from '../content/library'
import { storyId } from '../lib/stories'
import { CardAnswers } from './CardAnswers'
import { Markdown } from './common'

export function LibraryView() {
  return (
    <div className="view">
      {GROUPS.map((group) => (
        <section key={group.id}>
          <h2 className="label">{group.name}</h2>
          <ul className="item-list">
            {itemsInGroup(group.id).map((item) => (
              <li key={item.code}>
                <a href={`#/item/${item.code}`}>{itemLabel(item)}</a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

export function ItemView({ code }: { code: string }) {
  const item = ITEMS[code]
  if (!item) return <div className="view">Not found.</div>
  return (
    <div className="view">
      <h1>{itemLabel(item)}</h1>
      {item.group === 'stories' && (
        <a className="button-link primary-link" href={`#/story/${encodeURIComponent(storyId(item.code))}`}>
          Write it in the story bank
        </a>
      )}
      <section className="panel">
        <Markdown source={item.body} />
      </section>
      {(item.group === 'java' || item.group === 'ai') && <CardAnswers topic={item.code} />}
    </div>
  )
}
