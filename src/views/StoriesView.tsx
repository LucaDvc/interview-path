import { useEffect, useRef, useState } from 'react'
import { ITEMS } from '../content/library'
import { loadRecording, saveRecording } from '../lib/recordings'
import { getState, setEntry, useStore, type Rating } from '../lib/store'
import {
  STORY_FIELDS,
  allStories,
  daysSince,
  isWritten,
  lastRehearsal,
  needsRehearsal,
  newStoryId,
  storyById,
  withRehearsal,
  type StoryData,
} from '../lib/stories'
import { buzz, useWakeLock } from '../lib/useWakeLock'
import { formatClock, useNow } from '../lib/useNow'
import { useToday } from '../lib/useToday'
import { RATING_LABEL } from '../lib/ratings'
import { Markdown, RatingPicker, SavedTextArea } from './common'

const TELL_MS = 3 * 60_000

function storyLink(id: string): string {
  return `#/story/${encodeURIComponent(id)}`
}

function rehearsalText(data: StoryData, today: Date): string {
  const last = lastRehearsal(data)
  if (!last) return 'Never rehearsed'
  const days = daysSince(last.date, today)
  return `${days === 0 ? 'Rehearsed today' : `Rehearsed ${days}d ago`}, ${RATING_LABEL[last.rating].toLowerCase()}`
}

export function StoriesView() {
  const store = useStore()
  const today = useToday()
  const stories = allStories(store)
  const addStory = () => {
    const id = newStoryId(new Date())
    setEntry(id, { title: 'New story', rehearsals: [] })
    window.location.hash = storyLink(id)
  }
  return (
    <div className="view">
      <p className="muted small">Write each story in four parts, then rehearse it out loud in 3 minutes. Stories you have not told in three weeks come up for rehearsal.</p>
      <ul className="item-list">
        {stories.map((story) => (
          <li key={story.id}>
            <a href={storyLink(story.id)} className="weak-row">
              <span>
                {story.code ? `${story.code} ` : ''}
                {story.title}
              </span>
              {!isWritten(story.data) ? (
                <span className="chip chip-muted">Not written</span>
              ) : needsRehearsal(story.data, today) ? (
                <span className="chip chip-warn">Rehearse</span>
              ) : (
                <span className="chip chip-good">{rehearsalText(story.data, today)}</span>
              )}
            </a>
          </li>
        ))}
      </ul>
      <button type="button" className="secondary wide" onClick={addStory}>
        Add a story
      </button>
    </div>
  )
}

function Rehearsal({ storyId }: { storyId: string }) {
  const today = useToday()
  const [startedAt, setStartedAt] = useState<number>()
  const [finished, setFinished] = useState(false)
  const [record, setRecord] = useState(true)
  const [audioUrl, setAudioUrl] = useState<string>()
  const [problem, setProblem] = useState<string>()
  const [recording, setRecording] = useState(false)
  const recorder = useRef<MediaRecorder | undefined>(undefined)
  const buzzed = useRef(false)
  const now = useNow(startedAt !== undefined)
  const remaining = startedAt === undefined ? TELL_MS : TELL_MS - (now - startedAt)

  useEffect(() => {
    let url: string | undefined
    void loadRecording(storyId).then((blob) => {
      if (!blob) return
      url = URL.createObjectURL(blob)
      setAudioUrl(url)
    })
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
  }, [storyId])

  useEffect(() => {
    if (startedAt !== undefined && remaining <= 0 && !buzzed.current) {
      buzzed.current = true
      buzz([300, 150, 300])
    }
  }, [remaining, startedAt])

  const start = async () => {
    setProblem(undefined)
    setFinished(false)
    buzzed.current = false
    if (record) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        const chunks: Blob[] = []
        const media = new MediaRecorder(stream)
        media.ondataavailable = (e) => chunks.push(e.data)
        media.onstop = () => {
          stream.getTracks().forEach((track) => track.stop())
          const blob = new Blob(chunks, { type: media.mimeType })
          void saveRecording(storyId, blob)
          setAudioUrl(URL.createObjectURL(blob))
        }
        media.start()
        recorder.current = media
        setRecording(true)
      } catch (error) {
        setProblem(`Recording is off: ${error instanceof Error ? error.message : String(error)}`)
      }
    }
    setStartedAt(Date.now())
  }

  const stop = () => {
    recorder.current?.stop()
    recorder.current = undefined
    setRecording(false)
    setStartedAt(undefined)
    setFinished(true)
  }

  const log = (rating: Rating) => {
    const story = storyById(getState(), storyId)
    if (story) setEntry(storyId, withRehearsal(story.data, rating, today))
    setFinished(false)
  }

  return (
    <section className="panel">
      <h2 className="label">Rehearse, 3 minutes</h2>
      <div className={`timer ${remaining < 0 ? 'over' : ''}`}>{formatClock(remaining)}</div>
      {startedAt === undefined ? (
        <>
          <label className="check-row">
            <input type="checkbox" checked={record} onChange={(e) => setRecord(e.target.checked)} />
            Record myself (stays on this device)
          </label>
          <button type="button" className="primary wide" onClick={() => void start()}>
            Start telling it
          </button>
        </>
      ) : (
        <>
          {recording && <p className="recording mono">Recording</p>}
          <button type="button" className="primary wide" onClick={stop}>
            Stop
          </button>
        </>
      )}
      {problem && <p className="small">{problem}</p>}
      {finished && <RatingPicker prompt="How was that telling?" onPick={log} />}
      {audioUrl && (
        <div className="saved-field">
          <span className="field-label">Last recording</span>
          <audio controls src={audioUrl} />
        </div>
      )}
    </section>
  )
}

export function StoryView({ id }: { id: string }) {
  useWakeLock()
  const store = useStore()
  const today = useToday()
  const story = storyById(store, id)
  if (!story) return <div className="view">Story not found.</div>
  const save = (patch: Partial<StoryData>) => {
    const current = storyById(getState(), id)
    if (current) setEntry(id, { ...current.data, ...patch })
  }
  const prompt = story.code ? ITEMS[story.code] : undefined
  return (
    <div className="view">
      <h1>
        {story.code ? `${story.code} ` : ''}
        {story.title}
      </h1>
      <p className="mono dim">{rehearsalText(story.data, today)}</p>
      {prompt && (
        <section className="panel">
          <details>
            <summary>What this story is for</summary>
            <Markdown source={prompt.body} />
          </details>
        </section>
      )}
      <section className="panel">
        {!story.code && (
          <SavedTextArea id={`${id}-title`} label="Title" rows={1} value={story.data.title} onSave={(title) => save({ title })} />
        )}
        {STORY_FIELDS.map((field) => (
          <SavedTextArea
            key={field.key}
            id={`${id}-${field.key}`}
            label={field.label}
            rows={field.rows}
            value={story.data[field.key]}
            onSave={(value) => save({ [field.key]: value })}
          />
        ))}
      </section>
      <Rehearsal key={id} storyId={id} />
    </div>
  )
}
