import type { CSSProperties } from 'react'
import { Portrait } from '../app/Portrait'
import { CUP, levelName, cupMax } from './challenges'
import { Steps } from './Cup'
import { byId, modes, titles } from './catalog'
import { mastered } from './stats'
import { Owl } from './Board'
import { Mark } from './Marks'
import type { Config } from './questions'

export const colors = ['#49efdd', '#ffca55', '#ff8fc3', '#97abff']
type Seat = { id: string; name: string; pic: number; online: boolean; loaded: boolean }
type Score = {
  id: string
  name: string
  pic: number
  right: number
  points?: number
  splits?: number[]
  stage?: number
  wrong: number
  place: number
  ms: number
  accuracy: number
  best: number
  moves: number
}
type Room = {
  config: Config
  level?: number
  scores: Score[]
  seats: Seat[]
  me: string
  end: number
  phase: string
  watching: number
  solo: boolean
}
const tint = (index: number) => ({ '--t': colors[index] }) as CSSProperties

export function Stage({ room, seconds }: { room: Room; seconds: number }) {
  const loading = room.phase === 'load'
  const loaded = room.seats.filter((p) => p.loaded).length
  return (
    <div className={'panel countdown ' + (loading ? 'loading' : '')}>
      {room.config.mode === CUP ? (
        <div className="startCup">
          <Steps />
        </div>
      ) : (
        <Owl pose={loading ? 5 : 2} />
      )}
      <h1>{loading ? 'نجهّز السباق' : 'استعدّ للتحدّي'}</h1>
      <p>
        {titles[room.config.cat]} · {modes[room.config.mode]}
      </p>
      {loading ? (
        <>
          <progress aria-label="اللاعبون المستعدون" max={room.seats.length} value={loaded} />
          <small>مهلة التجهيز المتبقية {seconds} ث</small>
        </>
      ) : (
        <div className="digits" key={seconds}>
          {seconds > 3 ? '✦' : seconds || 'انطلق!'}
        </div>
      )}
      <div className="gridStart">
        {room.seats.map((p, i) => (
          <div key={p.id} style={tint(i)}>
            <Portrait n={p.pic} />
            <bdi>{p.name}</bdi>
            {loading && <small>{p.loaded ? 'جاهز' : 'نحمّل…'}</small>}
          </div>
        ))}
      </div>
    </div>
  )
}
function Dial({ left, total }: { left: number; total: number }) {
  const tint =
    !total || left > total / 2 ? '#53ecd2' : left > 10 ? '#ffdf6d' : left > 5 ? '#ffa653' : '#ff758a'
  const ratio = total ? Math.max(0, Math.min(1, left / total)) : 1
  return (
    <div
      className={'dial' + (total && left <= 5 ? ' urgent' : '')}
      role="timer"
      aria-label={total ? left + ' ثانية' : 'بدون توقيت'}
      style={{ color: tint }}
    >
      <svg aria-hidden="true" viewBox="0 0 80 80">
        <circle cx="40" cy="40" r="35" fill="#14133e" stroke="#4a4681" strokeWidth="5" />
        <circle
          cx="40"
          cy="40"
          r="35"
          fill="none"
          pathLength="100"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray="100"
          strokeDashoffset={100 - ratio * 100}
          transform="rotate(-90 40 40)"
        />
      </svg>
      <strong>{total ? left : '∞'}</strong>
      {!!total && <small>ثانية</small>}
    </div>
  )
}
export function RaceHud({ s, second }: { s: Room; second: number }) {
  const c = s.config
  const me = s.scores.find((p) => p.id === s.me)
  const first = s.scores[0]
  // A fixed target gives a linear race. Open-ended rounds use a score-only curve.
  const cup = c.mode === CUP
  const stage = me ? (s.level ?? 0) : (first?.stage ?? 0)
  const goal = cup ? cupMax : c.mode === 3 ? 3 + c.level : c.mode === 0 || c.mode === 2 ? c.count : 0
  const remaining = me ? c.count - me.right : 0
  const status =
    cup && me
      ? me.right + me.wrong >= 12
        ? 'أنهيت البطولة'
        : 'أجبت عن ' + (me.right + me.wrong) + ' من 12'
      : c.mode === 0 && me && remaining > 0 && remaining <= 2
        ? remaining === 1
          ? 'إجابة واحدة للتاج!'
          : 'إجابتان للتاج!'
        : c.mode === 0
          ? 'الهدف ' + c.count + ' إجابات صحيحة'
          : c.mode === 2 && me
            ? 'أجبت عن ' + (me.right + me.wrong) + ' من ' + c.count
            : c.mode === 3 && me
              ? me.moves + ' محاولة'
              : s.scores.length > 1 && first.right
                ? first.place === s.scores[1].place
                  ? 'تعادل في الصدارة'
                  : first.id === s.me
                    ? 'أنت في الصدارة!'
                    : 'يتقدّم ' + first.name
                : c.mode === 5
                  ? 'تدرّب على مهلك'
                  : s.solo
                    ? 'حطّم رقمك الشخصي'
                    : s.watching + ' يشاهدون'
  return (
    <div className={cup ? 'scorePanel cupScore' : 'scorePanel'}>
      <div className="metrics">
        <div className="topic">
          <strong>{cup ? (me ? levelName(stage) : 'الكأس') : titles[c.cat]}</strong>
          <small>
            {cup ? (me ? 'المرحلة ' + (stage + 1) + ' من 3' : 'مباشر') : levelName(s.level ?? c.level)}
          </small>
        </div>
        <Dial left={second} total={s.end ? c.seconds : 0} />
        <div className="points">
          {me ? (
            <>
              <strong key={me.right}>
                <Mark name={cup ? 'trophy' : 'star'} size={24} />
                {me.points ?? me.right}
              </strong>
              <small>
                {!cup && <Mark name="check" size={15} />}
                {cup ? 'من 24 نقطة' : c.mode === 3 ? 'أزواج صحيحة' : 'إجابات صحيحة'}
              </small>
            </>
          ) : (
            <>
              <strong>
                <Mark name="eye" />
                {s.watching}
              </strong>
              <small>مشاهدة مباشرة</small>
            </>
          )}
        </div>
      </div>
      {cup && me && <Steps stage={stage} />}
      <div className="track">
        <div className="raceLabel">
          <span>
            <Mark name="flag" size={19} />
            {modes[c.mode]}
          </span>
          <small>{status}</small>
        </div>
        {s.seats.map((p, i) => {
          const r = s.scores.find((q) => q.id === p.id)
          if (!r) return null
          return (
            <div
              key={p.id}
              className={'runner' + (p.id === s.me ? ' mine' : '') + (!p.online ? ' away' : '')}
              style={tint(i)}
            >
              <span className="position">{r.place}</span>
              <bdi title={p.name}>{p.id === s.me ? 'أنت' : p.name}</bdi>
              <div
                className="lane"
                style={
                  {
                    '--distance':
                      (goal ? Math.min(1, (r.points ?? r.right) / goal) : r.right / (r.right + 6)) * 100 +
                      '%',
                  } as CSSProperties
                }
              >
                <span>
                  <i key={r.right}>
                    <Portrait n={p.pic} />
                  </i>
                </span>
              </div>
              <span className="finish" aria-hidden="true" />
              <strong>{r.points ?? r.right}</strong>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function Results({ s, send, go, again, stats, previous }: any) {
  const list: Score[] = s.scores
  const me = list.find((r) => r.id === s.me)
  const tied = list.filter((r) => r.place === 1).length > 1
  const solo = list.length === 1
  const cup = s.config.mode === CUP
  const training = s.config.mode === 5
  const leader = s.leader === s.me
  const hasSeat = s.seats.some((p: Seat) => p.id === s.me)
  const known = mastered(stats),
    due = Object.keys(stats.due)
  const headline = training
    ? solo
      ? 'أكملت التدريب!'
      : 'أكملتم التدريب!'
    : solo
      ? cup
        ? me && me.right + me.wrong === 12
          ? 'أكملت الكأس!'
          : 'انتهى الوقت'
        : 'أكملت الجولة!'
      : tied
        ? 'تعادل الأبطال'
        : cup
          ? 'بطل الكأس'
          : 'عبقري الجولة'
  return (
    <div className="panel results">
      <div className="rain">
        {Array.from({ length: 32 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 29) % 100) + '%',
              animationDelay: i * 0.065 + 's',
              background: colors[i % 4],
            }}
          />
        ))}
      </div>
      <div className="panelTitle">
        <Owl pose={7} />
        <div>
          <h1>{headline}</h1>
          <small>
            {titles[s.config.cat]} · {modes[s.config.mode]}
          </small>
        </div>
      </div>
      {!solo && !training && (
        <div className="podium">
          {list.map((r, i) => (
            <div className={r.place === 1 ? 'winner' : ''} key={r.id} style={{ order: [2, 1, 3, 4][i] }}>
              {r.place === 1 && <Mark name="crown" size={36} />}
              <Portrait n={r.pic} />
              <bdi>{r.name}</bdi>
              <strong style={{ '--p': r.place } as CSSProperties}>{r.place}</strong>
            </div>
          ))}
        </div>
      )}
      {cup && me && (
        <div className="cupSummary">
          <strong>
            <Mark name="trophy" size={29} />
            رصيدك <bdi dir="ltr">{me.points} / 24</bdi>
          </strong>
          <Steps splits={me.splits} />
        </div>
      )}
      {me && (
        <div className="myResult">
          <div>
            <Mark name="star" size={23} />
            <b>{me.right}</b>
            <small>نجومك</small>
          </div>
          <div>
            <b>{me.accuracy}٪</b>
            <small>دقّتك</small>
          </div>
          <div>
            <b>{me.best}</b>
            <small>أفضل سلسلة</small>
          </div>
        </div>
      )}
      {me && !training && (
        <p className="record">
          {(me.points ?? me.right) > previous && <strong>رقم جديد!　</strong>}أفضل رقم سابق {previous}
        </p>
      )}
      <div className="resultActions">
        {leader ? (
          <>
            <button className="gold" onClick={again}>
              <Mark name="retry" />
              العب مرة أخرى
            </button>
            <button onClick={() => send('again')}>{s.solo ? 'تغيير التحدّي' : 'تبديل اللاعبين'}</button>
          </>
        ) : hasSeat ? (
          <>
            <small>بانتظار القائد للجولة التالية</small>
            <button onClick={() => send('watch')}>اترك مقعدي</button>
          </>
        ) : (
          <button className="gold" onClick={() => send(s.queue ? 'watch' : 'seat')}>
            {s.queue ? 'إلغاء الانتظار · ' + s.queue : 'المشاركة في الجولة القادمة'}
          </button>
        )}
      </div>
      <div className="scoreList">
        {list.map((r) => (
          <details className="rowScore" key={r.id} open={solo}>
            <summary>
              <span>{r.place}</span>
              <Portrait n={r.pic} />
              <bdi>{r.name}</bdi>
              <strong aria-label={cup ? r.points + ' نقطة' : r.right + ' صحيحة'}>
                <Mark name={cup ? 'trophy' : 'check'} size={17} />
                {r.points ?? r.right}
              </strong>
              <strong aria-label={r.wrong + ' أخطاء'}>
                <Mark name="close" size={16} />
                {r.wrong}
              </strong>
              <Mark name="next" size={17} />
            </summary>
            <small>
              {cup && r.right + ' صحيحة · '}دقة {r.accuracy}٪ · {(r.ms / 1000).toFixed(1)} ث · سلسلة {r.best}{' '}
              · {r.right} نجمة {r.moves ? ' · ' + r.moves + ' محاولة' : ''}
            </small>
          </details>
        ))}
      </div>
      {me && (
        <details className="wordSummary">
          <summary>
            أتقنت {known.length} كلمة　·　للمراجعة {due.length}
          </summary>
          <p>
            متقنة　
            <bdi dir="ltr">
              {known
                .slice(-6)
                .map((w) => w.en)
                .join(' · ') || '—'}
            </bdi>
          </p>
          <p>
            للمراجعة　
            <bdi dir="ltr">
              {due
                .slice(-6)
                .map((k) => byId.get(k)?.en)
                .join(' · ') || '—'}
            </bdi>
          </p>
        </details>
      )}
      <div className="row">
        <button onClick={() => go('review')}>راجع أخطاءك</button>
        <button onClick={() => go('learn')}>تعلّم معي</button>
        <button onClick={() => go('home')}>القائمة</button>
      </div>
    </div>
  )
}
