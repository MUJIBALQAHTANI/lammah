import { Example } from './Example'
import { useMemo, useState, useEffect } from 'react'
import { Art } from './Board'
import { Difficulty } from './Cup'
import { difficulty } from './challenges'
import { dayKey, makeHunt, bands, assist, keysFor } from './daily'
import { Mark } from './Marks'
import { fx, hush, replayWord, teach, treasureCue, playLabel, prefs } from './audio'

function initial() {
  return Math.min(3, Math.max(0, parseInt(localStorage.genHuntLevel ?? localStorage.genLevel) || 0))
}
function Keys({ count }: { count: number }) {
  return (
    <div className="huntKeys" aria-label={count + ' من خمسة مفاتيح'}>
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className={i < count ? 'found' : ''}>
          <i className="relic key" />
        </span>
      ))}
    </div>
  )
}
export function TreasureBanner({ stats, onClick }: { stats: any; onClick: () => void }) {
  const n = keysFor(stats, dayKey(), initial())
  return (
    <button className="treasureBanner" onClick={onClick}>
      <span>
        <strong>كنز اليوم</strong>
        <small>{n === 5 ? 'فتحت الصندوق!' : n ? 'معك ' + n + ' من ٥ مفاتيح' : 'رتّب حروف ٥ كلمات'}</small>
      </span>
      <i className="relic key" aria-hidden="true" />
    </button>
  )
}
export function Treasure({
  name,
  stats,
  log,
  go,
}: {
  name: string
  stats: any
  log: (e: any) => void
  go: (page: string) => void
}) {
  const [day, Day] = useState(() => dayKey()),
    [level, Level] = useState(initial)
  const [index, Index] = useState(-1),
    [picks, Pick] = useState<number[]>([])
  const [replay, Replay] = useState(false),
    [helped, Help] = useState(false)
  const hunt = useMemo(() => makeHunt(day, level), [day, level])
  const saved = keysFor(stats, day, level)
  const intro = index < 0,
    done = index === hunt.length
  const { word: w, tiles, target } = hunt[intro || done ? 0 : index]
  const guess = picks.map((i) => tiles[i]).join('')
  const solved = guess === target,
    wrong = !solved && guess.length === target.length
  const count = intro ? saved : done ? 5 : index + Number(solved)
  const [lo, hi] = bands[level]
  function jump(i: number) {
    hush()
    Pick([])
    Help(false)
    Index(i)
    window.scrollTo(0, 0)
    if (i < 0) {
      Day(dayKey())
      return
    }
    if (i === 5) {
      void fx('win')
      treasureCue('chest', name)
    } else {
      void fx('pick')
      if (i === 0 && prefs[1]) treasureCue('arrange')
      else teach(hunt[i].word.say)
    }
  }
  useEffect(() => {
    if (!intro) return
    const timer = setInterval(() => Day(dayKey()), 30000)
    return () => clearInterval(timer)
  }, [intro])
  function answer(next: number[]) {
    if (solved || next.length > target.length) return
    Pick(next)
    if (next.length < target.length) {
      void fx('pick')
      return
    }
    const id = 'hunt:' + day + ':' + level + ':' + index
    if (next.map((i) => tiles[i]).join('') === target) {
      if (!replay) log({ word: w.id, id, treasure: { level, index, day } })
      hush()
      void fx('bell')
      if (index % 2 === 0 && prefs[2]) treasureCue('solved')
      else teach(w.say)
    } else {
      if (!replay) log({ word: w.id, id: id + ':miss', reviewOnly: true })
      void fx('soft')
      teach(w.say, true)
    }
  }
  return (
    <div className={'hunt panel ' + (intro ? 'huntStart' : done ? 'huntEnd' : 'huntPlay')}>
      {intro ? (
        <>
          <div className="huntHero">
            <h1>كنز اليوم</h1>
            <small>مغامرة جديدة كل يوم</small>
          </div>
          <p>
            رتّب حروف خمس كلمات وافتح صندوقك.
            <br />
            اسمع الكلمة وخذ تلميحًا متى ما احتجت.
          </p>
          <Difficulty
            level={level}
            select={(v) => {
              Level(v)
              localStorage.genHuntLevel = String(v)
            }}
          />
          <div className="huntInfo">
            <b>
              من {lo} إلى {hi} أحرف
            </b>
            <span>{['كل الحروف مطلوبة', 'حرف زائد', 'حرفان زائدان', '٣ حروف زائدة'][level]}</span>
          </div>
          <Keys count={count} />
          <button
            className="gold startHunt"
            onClick={() => {
              Replay(saved === 5)
              jump(saved === 5 ? 0 : saved)
            }}
          >
            <Mark name="play" />
            {saved === 5 ? 'العب للتدريب' : saved ? 'أكمل الرحلة' : 'ابدأ الرحلة'}
          </button>
          <small>
            {saved === 5
              ? 'جمعت نجوم هذا المستوى. جرّب مستوى ثانيًا!'
              : 'كل مفتاح بنجمة · يتجدّد عند منتصف الليل بتوقيت الرياض'}
          </small>
        </>
      ) : done ? (
        <>
          <div className="prize">
            <i className="relic open" />
            <i className="relic medal" />
          </div>
          <h1>فتحت كنز اليوم!</h1>
          <h2>
            {replay ? 'اكتمل التدريب' : '٥ مفاتيح · ٥ نجوم'} · {difficulty[level]}
          </h2>
          <div className="loot">
            {hunt.map(({ word: v }) => (
              <button key={v.id} onClick={() => replayWord(v.say)}>
                <Art code={v.art} />
                <bdi dir="ltr">{v.en}</bdi>
                <small>{v.ar}</small>
                <Mark name="sound" size={17} />
              </button>
            ))}
          </div>
          <div className="row">
            <button className="gold" onClick={() => jump(-1)}>
              تغيير المستوى
            </button>
            <button
              onClick={() => {
                Replay(true)
                jump(0)
              }}
            >
              أعد التدريب
            </button>
          </div>
          <button className="minor" onClick={() => go('review')}>
            كلماتي التي أراجعها
          </button>
        </>
      ) : (
        <>
          <div className="huntTitle">
            <button onClick={() => jump(-1)}>كنز اليوم · {difficulty[level]}</button>
            <span>الكلمة {index + 1} من ٥</span>
          </div>
          <Keys count={count} />
          <div className="puzzle" key={index}>
            <button
              className="picture"
              aria-label={playLabel('اسمع الكلمة')}
              onClick={() => replayWord(w.say)}
            >
              <Art code={w.art} />
              <span>
                <strong>{w.ar}</strong>
                <small>
                  <Mark name="sound" size={19} />
                  {playLabel('اسمع الكلمة')}
                </small>
              </span>
            </button>
            <div
              className={'slots' + (solved ? ' success' : wrong ? ' miss' : '')}
              dir="ltr"
              aria-label={guess}
            >
              {[...target].map((_, i) => (
                <span className={'ink' + (i % 4) + (i === picks.length ? ' cursor' : '')} key={i}>
                  {guess[i] || ''}
                </span>
              ))}
            </div>
            {solved ? (
              <div className="gotKey" role="status">
                <strong>
                  <i className="relic key" />
                  {replay ? 'أحسنت!' : helped ? 'تعلّمت كلمة!' : 'أحسنت! مفتاح جديد'}
                </strong>
                <button className="example" onClick={() => replayWord(w.id, false, true)}>
                  <Example word={w} />
                  <Mark name="sound" size={20} />
                </button>
                <button className="gold nextWord" onClick={() => jump(index + 1)}>
                  {index === 4 ? 'افتح الصندوق' : 'الكلمة التالية'}
                  <Mark name="next" />
                </button>
              </div>
            ) : (
              <>
                <div className="orderHint" aria-live="polite">
                  {wrong
                    ? 'قريب! اسمعها وحاول من جديد'
                    : helped
                      ? 'ثبّتنا لك الحرف، كمّل!'
                      : 'رتّب الحروف من اليسار إلى اليمين'}
                </div>
                <div className="scramble" dir="ltr">
                  {tiles.map((v, i) => (
                    <button
                      key={i}
                      className={'ink' + (i % 4)}
                      disabled={wrong || picks.includes(i)}
                      onClick={() => {
                        Help(false)
                        answer([...picks, i])
                      }}
                    >
                      {v}
                    </button>
                  ))}
                </div>
                <div className="row assists">
                  {wrong ? (
                    <button
                      className="gold"
                      onClick={() => {
                        Help(false)
                        Pick(assist(tiles, target, picks, false))
                      }}
                    >
                      حاول مجددًا
                    </button>
                  ) : (
                    <button
                      disabled={!picks.length}
                      onClick={() => {
                        Help(false)
                        Pick(picks.slice(0, -1))
                      }}
                    >
                      تراجع
                    </button>
                  )}
                  <button
                    onClick={() => {
                      Help(true)
                      answer(assist(tiles, target, picks, true))
                    }}
                  >
                    <Mark name="star" size={18} />
                    تلميح
                  </button>
                  <button onClick={() => replayWord(w.say, true)}>ببطء</button>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  )
}
