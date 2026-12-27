import { useEffect, useState, useRef, useSyncExternalStore } from 'react'
import { Mark } from './Marks'
import { palette, byId, words, byCat, artFor, titles } from './catalog'
import type { Tile } from './questions'
import {
  prompt,
  fx,
  replayAnswer,
  enableNarration,
  narrationOff,
  playLabel,
  voiceActive,
  followVoice,
} from './audio'
export function Owl({ pose = 0 }: { pose?: number }) {
  return (
    <span
      key={pose}
      aria-hidden
      className={'owl mood' + pose}
      style={{ backgroundPosition: (pose % 3) * 50 + '% ' + Math.floor(pose / 3) * 50 + '%' }}
    />
  )
}
const shapes = [
  <circle cx="50" cy="50" r="43" />,
  <rect x="10" y="10" width="80" height="80" />,
  <path d="M50 6 96 90H4Z" />,
  <rect x="3" y="20" width="94" height="60" />,
  <path d="M50 3 64 35 98 37 72 59 81 94 50 74 19 94 28 59 2 37 36 35Z" />,
  <path d="M50 93Q-15 46 12 19Q32 1 50 24Q68 1 88 19Q115 46 50 93" />,
  <path d="M50 4 86 50 50 96 14 50Z" />,
  <ellipse cx="50" cy="50" rx="46" ry="30" />,
  <g>
    <path d="M50 4 92 25 50 46 8 25Z" fill="#64dfff" />
    <path d="M8 25 50 46V95L8 74Z" />
    <path d="M92 25 50 46V95L92 74Z" fill="#233ab4" />
  </g>,
  null,
]
export function Art({ code }: { code: string }) {
  const n = +code.slice(1)
  if (code[0] === 'o') code = '17-' + n
  if (code[0] === 'd')
    return (
      <span className="calendar">
        {n < 7 ? '☀' : n < 19 ? '▦' : '◷'}
        <b>{n < 7 ? [7, 1, 2, 3, 4, 5, 6][n] : n < 19 ? n - 6 : ['●', '→', '←'][n - 19]}</b>
      </span>
    )
  if (code[0] === 'h')
    code = [
      '14-13',
      '15-0',
      '15-2',
      '15-3',
      '14-17',
      '14-15',
      '14-18',
      '14-23',
      '14-20',
      '14-15',
      '14-16',
      '14-24',
      '14-24',
      '14-21',
      '14-22',
      '14-19',
      '14-20',
      '13-10',
    ][n]
  if (code[0] === 'q') code = ['16-7', '15-13', '5-15', '6-13', '14-12', '16-10', '0-6', 'c2'][n]
  if (code[0] === 'a')
    return (
      <span className="apples">
        {!n ? '∅' : Array.from({ length: n }, (_, i) => <Art key={i} code="0-0" />)}
      </span>
    )
  if (code[0] === 'c')
    return (
      <span
        className="swatch"
        style={{
          background:
            (n === 11 || n === 12
              ? 'linear-gradient(135deg,#fff9,transparent 40%,#fff8 58%,transparent),'
              : '') +
            '#' +
            palette[n],
        }}
      />
    )
  if (code[0] === 's')
    return n === 9 ? (
      <span className="sphere" />
    ) : (
      <svg className="art" viewBox="0 0 100 100" fill="#3079ed">
        {shapes[n]}
      </svg>
    )
  if (code[0] === 'l' || code[0] === 'n')
    return (
      <strong className="symbol" dir="ltr">
        {code.slice(1)}
      </strong>
    )
  const [sheet, i] = code.split('-').map(Number)
  return (
    <span
      className="art"
      style={{
        backgroundImage: 'url(/lammah/g/' + sheet + '.webp?v=cup)',
        backgroundPosition: (i % 5) * 25 + '% ' + Math.floor(i / 5) * 25 + '%',
      }}
    />
  )
}
export const Icon = ({ n }: { n: number }) => (
  <span className="icon">
    <Art code={'16-' + n} />
  </span>
)
export function TileView({ tile }: { tile: Tile }) {
  // Bound the size by the longest unbroken word in its own answer tile.
  const longest = Math.max(1, ...(tile.text || '').split(/\s+/).map((part) => part.length))
  const fit = longest > 6 ? ({ '--fit': 148 / longest + 'cqw' } as React.CSSProperties) : undefined
  return (
    <>
      {tile.art && <Art code={tile.art} />}
      {tile.text && (
        <bdi style={fit} dir={/[a-z]/i.test(tile.text) ? 'ltr' : 'auto'}>
          {tile.text}
        </bdi>
      )}
    </>
  )
}
export function Worlds({
  select,
  stats,
  active = -1,
}: {
  select: (i: number) => void
  stats: any
  active?: number
}) {
  const [filter, setFilter] = useState(0)
  return (
    <>
      <div className="filters" role="group" aria-label="تصفية العوالم">
        {['الكل', 'المفردات', 'التحدّيات'].map((label, i) => (
          <button key={i} aria-pressed={i === filter} onClick={() => setFilter(i)}>
            {label}
          </button>
        ))}
      </div>
      <div className="worlds categories">
        {titles.map((name, i) => {
          const pool = byCat[i]
          if ((filter === 1 && !pool.length) || (filter === 2 && pool.length)) return null
          const seen = pool.filter((w) => stats.seen[w.id]).length
          return (
            <button key={i} className={active === i ? 'selected' : ''} onClick={() => select(i)}>
              <span>
                <Art code={artFor[i]} />
              </span>
              {name}
              {pool.length ? (
                <>
                  <small dir="ltr">
                    {seen} / {pool.length}
                  </small>
                  <progress max={pool.length} value={seen} aria-label={name} />
                </>
              ) : (
                <small>تحدٍّ</small>
              )}
            </button>
          )
        })}
      </div>
    </>
  )
}
export function Board({
  card,
  token,
  feedback,
  onPick,
  onFlip,
  urgent = false,
  attempt,
  free = false,
  online = true,
}: any) {
  const [chain, chainSet] = useState<number[]>([]),
    [first, setFirst] = useState(-1)
  const sent = useRef(''),
    prev = useRef('')
  const speaking = useSyncExternalStore(followVoice, voiceActive)
  const [pending, setPending] = useState<{ token: string; index: number }>()
  useEffect(() => {
    if (!online) {
      sent.current = ''
      setPending(undefined)
    }
  }, [online])
  const [hint, Hint] = useState(false)
  const match = card.kind === 'match',
    order = card.kind === 'order',
    memory = card.kind === 'memory'
  const w = byId.get(feedback?.word)
  useEffect(() => {
    if (prev.current === attempt || feedback) return
    prev.current = attempt
    if (!memory || !card.options.some((t: Tile) => t.art || t.text)) prompt(card, false, true)
  }, [attempt])
  const selected = feedback?.pick || chain
  function hit(i: number) {
    if (!online || !token || feedback || sent.current === token) return
    if (memory) {
      if (card.options[i].text || card.options[i].art) return
      sent.current = token
      setPending({ token, index: i })
      onFlip(i)
      return
    }
    if (!order && !match) {
      sent.current = token
      setPending({ token, index: i })
      onPick([i])
      return
    }
    if (match && first === -1) return
    let next = chain.slice()
    if (match) {
      const prev = next.indexOf(i)
      if (prev !== -1) delete next[prev]
      next[first] = i
      setFirst(-1)
    } else next = next.includes(i) ? next.filter((j) => j !== i) : [...next, i]
    chainSet(next)
    fx()
    if (next.filter(Number.isInteger).length === card.options.length) {
      sent.current = token
      setPending({ token, index: i })
      onPick(next)
    }
  }
  const onlyAudio = card.voice && !card.stem.art && !card.stem.text
  const muted = narrationOff()
  const tallWords = card.options.some((x: Tile) => (x.text?.length || 0) > 10)
  const binary =
    card.kind === 'pick' &&
    card.options.length === 2 &&
    card.options.every((x: Tile) => ['نعم', 'لا', 'صح', 'خطأ'].includes(x.text || ''))
  const gap = !!card.stem.art && card.stem.text?.includes(' _ ')
  const state = feedback ? (feedback.ok ? 'correct' : 'wrong') : ''
  function replay(slow: boolean) {
    enableNarration()
    if (feedback && w) replayAnswer(w.say, feedback.explain, slow)
    else prompt(card, slow)
  }
  return (
    <div
      className={[
        'board',
        card.kind,
        state,
        speaking ? 'speaking' : '',
        onlyAudio ? 'audioQuestion' : '',
        card.stem.art ? 'illustrated' : '',
        card.stem.text?.length > 26 ? 'readClue' : '',
        gap ? 'fillGap' : '',
      ].join(' ')}
    >
      <div className="instruction">
        <Owl pose={feedback ? (feedback.ok ? 3 : 4) : urgent ? 6 : match ? 8 : 1} />
        <div>
          {feedback ? (
            <b aria-live="polite">
              {feedback.ok
                ? ['✓ ممتاز يا بطل', '✓ يا سلام عليك', '✓ أحسنت', '✓ رائع يا عبقري'][
                    feedback.id.charCodeAt(0) % 4
                  ]
                : '✕ محاولة جميلة'}
              {feedback.earned > 0 && (
                <em className="cupEarned" dir="ltr">
                  +{feedback.earned}
                </em>
              )}
            </b>
          ) : (
            <span className="taskLabel">{card.title}</span>
          )}
          {feedback && w && (
            <div className="correction">
              <Art code={w.art} />
              <span>
                <bdi dir="ltr">{feedback.explain || w.en}</bdi> · {w.ar}
              </span>
            </div>
          )}
        </div>
        <button
          className="listen"
          aria-label={playLabel(onlyAudio && !feedback ? 'اسمع ببطء' : 'اسمع مرة ثانية')}
          onClick={() => replay(!!onlyAudio && !muted && !feedback)}
        >
          <Mark name={muted ? 'mute' : 'phones'} size={24} />
          {onlyAudio && !muted && !feedback && <small>ببطء</small>}
        </button>
      </div>
      {(!feedback || gap) && (card.stem.text || card.stem.art || onlyAudio) && (
        <button
          type="button"
          aria-label={!onlyAudio && !card.stem.text ? playLabel('اسمع السؤال') : undefined}
          className={'stem' + (onlyAudio && muted ? ' mutedVoice' : '')}
          onClick={() => replay(false)}
        >
          {gap ? (
            <>
              <Art code={card.stem.art!} />
              <span className="gapRack" dir="ltr">
                {[...card.stem.text!.replaceAll(' ', '')].map((c, i) => (
                  <span key={i} className={c === '_' ? (feedback ? 'revealed' : 'blank') : 'ink' + (i % 4)}>
                    {c === '_' ? (feedback ? (card.options[feedback.key?.[0]]?.text ?? '?') : '?') : c}
                  </span>
                ))}
              </span>
            </>
          ) : (
            <TileView tile={card.stem} />
          )}
          {onlyAudio && (
            <>
              {hint || muted ? (
                <bdi dir="auto">{words.find((w) => w.say === card.voice)?.ar}</bdi>
              ) : (
                <i className="bars" aria-hidden="true">
                  {[1, 3, 5, 2, 4, 1, 5, 3, 1].map((j, i) => (
                    <i key={i} style={{ height: 10 + j * 6 + '%', animationDelay: i * 0.07 + 's' }} />
                  ))}
                </i>
              )}
              <span className="listenText">
                <Mark name="sound" size={21} />
                {playLabel('اسمع مرة ثانية')}
              </span>
            </>
          )}
        </button>
      )}
      {muted && (!onlyAudio || feedback) && (
        <button className="minor" onClick={() => replay(false)}>
          {playLabel('')}
        </button>
      )}
      {free && onlyAudio && !feedback && (
        <button className="minor" onClick={() => Hint(true)}>
          تلميح
        </button>
      )}
      {order && (
        <div dir="ltr" className="chain">
          {selected.map((i: number) => card.options[i].text).join(' ') || '· · ·'}
        </div>
      )}
      <div
        className={
          'answers ' +
          (memory ? 'memory' : match ? 'match' : '') +
          ' len' +
          card.options.length +
          (tallWords ? ' long' : '') +
          (binary ? ' binary' : '')
        }
      >
        {match && (
          <div>
            {card.left.map((a: Tile, i: number) => (
              <button
                key={i}
                disabled={!!feedback || !token}
                className={i === first ? 'lit' : Number.isInteger(selected[i]) ? 'linked' : ''}
                aria-pressed={i === first}
                onClick={() => setFirst(i === first ? -1 : i)}
              >
                <small>{i + 1}</small>
                <TileView tile={a} />
              </button>
            ))}
          </div>
        )}
        <div>
          {card.options.map((a: Tile, i: number) => {
            const waiting = !!token && pending?.token === token && !feedback
            const picked = selected.indexOf(i),
              right = feedback?.key?.indexOf(i) ?? -1
            const shown = !!a.art || !!a.text
            const cls = memory
              ? card.pairs.includes(i)
                ? 'good'
                : shown
                  ? feedback
                    ? 'bad'
                    : 'lit'
                  : 'back'
              : feedback
                ? right >= 0 && (picked === right || (!match && !order))
                  ? 'good'
                  : picked >= 0
                    ? 'bad'
                    : ''
                : picked >= 0
                  ? 'lit'
                  : ''
            return (
              <button
                className={waiting && pending?.index === i ? 'pending' : cls}
                key={i}
                aria-label={a.text || 'البطاقة ' + (i + 1)}
                disabled={waiting || !token || !!feedback}
                onClick={() => hit(i)}
              >
                {binary && <Mark name={a.text === 'صح' || a.text === 'نعم' ? 'check' : 'close'} />}
                {memory && !shown ? <span className="mystery">?</span> : <TileView tile={a} />}
                {(match || order) && (picked >= 0 || right >= 0) && (
                  <small>{(right >= 0 ? right : picked) + 1}</small>
                )}
                {cls === 'good' && <i>✓</i>}
                {cls === 'bad' && <i>✕</i>}
              </button>
            )
          })}
        </div>
      </div>
      {feedback?.ok && <span className="starFlight">★</span>}
    </div>
  )
}
