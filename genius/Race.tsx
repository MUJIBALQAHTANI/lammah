import { closeChannel } from './connection'
import { useEffect, useLayoutEffect, useState, useRef } from 'react'
import { Portrait } from '../app/Portrait'
import { titles, modes, words, byId, artFor } from './catalog'
import { CUP, cupConfig, cupTimes, levelName } from './challenges'
import { Difficulty, Steps, difficultyNote } from './Cup'
import { defaults } from './questions'
import { Mark } from './Marks'
import { RaceHud, Results, Stage, colors } from './RaceView'
import { Art, Board, Owl, Worlds } from './Board'
import { respond, finishSolo, fx, call, count, hush, theme, warm, warmCheers } from './audio'
import { read } from './stats'
export const send = (ws: WebSocket | undefined, body: any) => {
  if (ws?.readyState === 1) ws.send(JSON.stringify({ path: 'genius', body }))
}
export const endpoint = API.replace(/^http/, 'ws') + '/ws'
const link = 'https://mujibalqahtani.github.io/lammah/genius/'
const now = () => performance.now()
const images = new Map<number, Promise<boolean>>()
async function launch(i: number) {
  if (!images.has(i))
    images.set(
      i,
      (async () => {
        for (let tries = 0; tries < 3; tries++) {
          const im = new Image()
          im.src = '/lammah/g/' + i + '.webp?v=cup'
          try {
            await im.decode()
            return true
          } catch {
            await new Promise((resolve) => setTimeout(resolve, (tries + 1) * 120))
          }
        }
        images.delete(i)
        return false
      })(),
    )
  return images.get(i)!
}
async function prepare(packs: number[], sounds: string[]) {
  const jobs = [
    ...packs.map((i) => () => launch(i)),
    ...sounds.map((k) => async () => {
      await warm([k])
      return true
    }),
  ]
  const ready = await Promise.all(
    Array.from({ length: 3 }, async () => {
      while (jobs.length) if (!(await jobs.shift()!())) return false
      return true
    }),
  )
  return ready.every(Boolean)
}
function Setting({ title, options, value, update }: any) {
  return (
    <label>
      {title}
      <select value={value} onChange={(e) => update(+e.target.value)}>
        {options.map((a: any, i: number) => (
          <option key={i} value={typeof a === 'number' ? a : i}>
            {a}
          </option>
        ))}
      </select>
    </label>
  )
}
function Lobby({ s, act, stats, notify }: any) {
  const [worlds, W] = useState(false)
  const c = s.config,
    me = s.seats.find((m: any) => m.id === s.me),
    cap = s.leader === s.me
  const inCup = c.mode === CUP
  const lastRound = useRef<any>(null)
  const toggleCup = (toCup: boolean) => {
    if (toCup === inCup) return
    void fx('pick')
    if (toCup) lastRound.current = { config: c, adapt: s.adapt }
    act(
      'settings',
      toCup
        ? { config: cupConfig, adapt: false }
        : (lastRound.current ?? {
            config: { ...defaults, level: Math.min(3, Math.max(0, parseInt(localStorage.genLevel) || 0)) },
          }),
    )
  }
  const edit = (patch: any, adapt = s.adapt) => {
    const config = { ...c, ...patch }
    if ('level' in patch) localStorage.genLevel = String(config.level)
    if (patch.mode !== undefined && patch.mode !== 3 && c.cat === 26) config.cat = 29
    if (patch.mode === 4) config.cat = 29
    if (patch.cat !== undefined && c.mode === 4 && patch.cat !== 29) config.mode = 1
    act('settings', { config, adapt: 'level' in patch || [3, 5].includes(config.mode) ? false : adapt })
  }
  const pending = s.seats.filter((p: any) => p.id !== s.leader && (!p.ready || !p.online))
  const description = [
    'أول من يصل إلى ' + c.count + ' إجابات صحيحة يفوز.',
    'اجمع أكبر عدد من الإجابات الصحيحة قبل انتهاء الوقت.',
    'أجب عن ' + c.count + ' سؤالًا بأعلى دقة ممكنة.',
    'اكتشف الأزواج بأقل عدد من المحاولات.',
    'أسئلة متنوعة من أكثر من عالم في سباق واحد.',
    'جرّب وأعد المحاولة بلا وقت ولا خسارة.',
    '٤ أسئلة بكل مرحلة. أعلى رصيد من ٢٤ نقطة يفوز.',
  ][c.mode]
  const join = () => act('seat')
  const showWorlds = (open: boolean) => {
    W(open)
    window.scrollTo(0, 0)
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      notify('نُسخ الرابط')
    } catch {
      notify(link)
    }
  }
  if (worlds)
    return (
      <div className="panel">
        <h1>{cap ? 'اختر عالمك' : 'اقترح عالمًا'}</h1>
        <button onClick={() => showWorlds(false)}>رجوع</button>
        <Worlds
          stats={stats}
          active={c.cat}
          select={(i) => {
            cap ? edit({ cat: i }) : act('suggest', { cat: i })
            showWorlds(false)
          }}
        />
      </div>
    )
  return (
    <div className={'panel lobby' + (s.solo ? ' soloLobby' : '')}>
      <div className="panelTitle">
        <Owl pose={s.solo ? 2 : 5} />
        <div>
          <h1>{s.solo ? 'تحدَّ نفسك' : 'ساحة العباقرة'}</h1>
          <small>
            {s.solo ? (
              'اختر عالمك واضبط التحدّي'
            ) : (
              <>
                <bdi dir="ltr">{s.seats.length} / 4</bdi> مقاعد · {s.watching} يشاهدون · {s.waiting} ينتظرون
              </>
            )}
          </small>
        </div>
      </div>
      {!s.solo && (
        <>
          <div className="seats">
            {[0, 1, 2, 3].map((i) => {
              const p = s.seats[i]
              return (
                <button
                  key={i}
                  data-seat={i}
                  className={p ? 'occupied' + (p.id === s.me ? ' self' : '') : 'empty'}
                  style={{ '--t': colors[i] } as React.CSSProperties}
                  disabled={!!p || !!me}
                  onClick={join}
                >
                  {p ? (
                    <>
                      <Portrait n={p.pic} />
                      <div>
                        <bdi>{p.name}</bdi>
                        {p.id === s.me && <em>أنت</em>}
                        <small className={p.online && (p.ready || p.id === s.leader) ? 'isReady' : ''}>
                          {!p.online ? (
                            'يعود قريبًا'
                          ) : p.id === s.leader ? (
                            <>
                              <Mark name="crown" size={16} /> القائد
                            </>
                          ) : p.ready ? (
                            '✓ جاهز'
                          ) : (
                            'بانتظار الجاهزية'
                          )}
                        </small>
                        {p.suggest != null && <small>يرشّح {titles[p.suggest]}</small>}
                      </div>
                    </>
                  ) : (
                    <>
                      <Mark name="plus" size={16} />
                      {me ? 'مقعد متاح' : 'انضم للتحدّي'}
                    </>
                  )}
                </button>
              )
            })}
          </div>
        </>
      )}
      <div className="matchSetup">
        {s.cupAvailable && cap && (
          <div className="formatSwitch" role="group" aria-label="نوع المسابقة">
            <button aria-pressed={!inCup} onClick={() => toggleCup(false)}>
              <Mark name="flag" size={20} />
              جولة واحدة
            </button>
            <button aria-pressed={inCup} onClick={() => toggleCup(true)}>
              <Mark name="trophy" size={20} />
              كأس العباقرة
            </button>
          </div>
        )}
        {inCup ? (
          <div className="ladderConfig">
            <div className="cupCover">
              <strong>كأس العباقرة</strong>
              <span>٣ مراحل · ١٢ سؤالًا</span>
              {stats.cupBest > 0 && <small>أفضل رصيد لك {stats.cupBest} من ٢٤</small>}
            </div>
            <Steps />
            <div className="cupTime">
              <strong>وقت البطولة</strong>
              {cupTimes.map((sec) => (
                <button
                  key={sec}
                  disabled={!cap}
                  aria-pressed={sec === c.seconds}
                  onClick={() => {
                    if (sec !== c.seconds) edit({ seconds: sec })
                  }}
                >
                  {sec} ث
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <Difficulty level={c.level} select={cap ? (level) => edit({ level }) : undefined} />
            <button className="chooseCat" disabled={!me} onClick={() => showWorlds(true)}>
              <span className="worldMark">
                <Art code={artFor[c.cat]} />
              </span>
              <span>
                <small>{cap ? 'اختر القسم' : me ? 'اقترح قسمًا' : 'القسم'}</small>
                {titles[c.cat]}
              </span>
              {me && <Mark name="next" size={20} />}
            </button>
            {cap ? (
              <div className="settings">
                <Setting
                  title="نمط السباق"
                  options={modes.slice(0, CUP)}
                  value={c.mode}
                  update={(mode: number) => edit({ mode })}
                />

                {c.mode !== 5 && (
                  <Setting
                    title="المدة بالثواني"
                    options={[30, 60, 90, 120]}
                    value={c.seconds}
                    update={(seconds: number) => edit({ seconds })}
                  />
                )}
                {(c.mode === 0 || c.mode === 2) && (
                  <Setting
                    title={c.mode === 0 ? 'هدف الإجابات' : 'عدد الأسئلة'}
                    options={c.mode === 0 ? [5, 10, 15, 20] : [10, 15, 20]}
                    value={c.count}
                    update={(count: number) => edit({ count })}
                  />
                )}
                {s.solo && c.mode !== 3 && c.mode !== 5 && (
                  <label className="autoLevel">
                    <input type="checkbox" checked={s.adapt} onChange={() => edit({}, !s.adapt)} /> مستوى
                    تلقائي
                  </label>
                )}
              </div>
            ) : (
              <p>
                {modes[c.mode]} · {levelName(c.level)} {c.mode !== 5 && ' · ' + c.seconds + ' ث'}
                {[0, 2].includes(c.mode) && ' · ' + c.count + ' أسئلة'}
              </p>
            )}
          </>
        )}
      </div>
      <p className="goalText">
        {cap && pending.length
          ? 'ننتظر جاهزية ' + pending.map((p: any) => p.name).join('، ')
          : inCup
            ? description
            : difficultyNote(c.level, c.mode, c.cat) + ' · ' + description}
      </p>
      {cap ? (
        <button className="gold start" disabled={!!pending.length} onClick={() => act('start')}>
          <Mark name="play" size={18} /> {inCup ? 'ابدأ البطولة' : 'بدء الجولة'}
        </button>
      ) : me ? (
        <button className="gold ready" onClick={() => act('ready', { value: !me.ready })}>
          {me.ready ? 'إلغاء الاستعداد' : 'جاهز'}
        </button>
      ) : (
        <button className="gold" onClick={() => act(s.queue ? 'watch' : 'seat')}>
          {s.queue ? 'إلغاء الانتظار · ' + s.queue : s.seats.length === 4 ? 'انتظر مقعدًا' : 'انضم للتحدّي'}
        </button>
      )}
      {!s.solo && (
        <div className="roomLinks">
          {me && <button onClick={() => act('watch')}>مغادرة المقعد</button>}
          <button onClick={copy}>
            <Mark name="copy" size={16} />
            نسخ الرابط
          </button>
          <button
            onClick={() =>
              navigator.share
                ? navigator.share({ url: link, title: 'سباق العباقرة' }).catch(() => {})
                : copy()
            }
          >
            <Mark name="share" size={16} />
            دعوة الأصدقاء
          </button>
        </div>
      )}
    </div>
  )
}
export function Race({ name, pic, id, join, cat, cup, go, stats, log, notify, setCompeting }: any) {
  const [s, State] = useState<any>(),
    [online, Online] = useState(false),
    [clock, Clock] = useState(0)
  const sock = useRef<WebSocket | undefined>(undefined),
    prev = useRef(0),
    restart = useRef(false),
    resultsId = useRef(''),
    timeBase = useRef({ stamp: 0, received: 0 }),
    heard = useRef(''),
    streak = useRef(0),
    lastComment = useRef(-Infinity),
    previousLead = useRef('')
  const act = (op: string, body = {}) => send(sock.current, { op, ...body })
  useEffect(() => {
    const key = 'raceSession:' + id
    const secret = localStorage[key] || crypto.randomUUID()
    localStorage[key] = secret
    let stop = false,
      timer = 0,
      resume =
        !!sessionStorage.activeG &&
        (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming)?.type === 'reload',
      attempt = 0
    function dial() {
      if (stop) return
      const ws = (sock.current = new WebSocket(endpoint))
      ws.onopen = () => {
        send(ws, {
          op: 'hello',
          name,
          pic,
          secret,
          join,
          resume,
          config: cup
            ? cupConfig
            : {
                ...defaults,
                cat,
                mode: join === 'solo' && cat !== 29 ? (cat === 26 ? 3 : 5) : defaults.mode,
                level: Math.min(3, Math.max(0, Number(localStorage.genLevel) || 0)),
              },
        })
      }
      ws.onmessage = (e) => {
        if (stop || ws !== sock.current) return
        const a = JSON.parse(e.data)
        if (a.duplicate) {
          stop = true
          notify('هذا اللاعب موجود في تبويب آخر')
          go('home')
          return
        }
        if (a.notice) {
          notify(a.notice)
          if (!sessionStorage.activeG) go('home')
          return
        }
        if (!a.phase) return
        sessionStorage.activeG = JSON.stringify({ name, pic, join, id, cat, cup: a.config.mode === CUP })
        attempt = 0
        resume = true
        Online(true)
        timeBase.current = { stamp: a.now, received: now() }
        State(a)
        Clock(a.now)
        if (restart.current && a.phase === 'lobby') {
          restart.current = false
          if (a.leader === a.me && a.seats.length === 1) act('start')
        }
      }
      ws.onclose = () => {
        if (!stop) {
          Online(false)
          timer = window.setTimeout(dial, Math.min(3000, 450 * ++attempt))
        }
      }
    }
    dial()
    function visible() {
      if (!document.hidden && sock.current?.readyState === 1) act('sync')
    }
    document.addEventListener('visibilitychange', visible)
    return () => {
      stop = true
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', visible)
      act('leave')
      closeChannel(sock.current)
      hush()
      theme(false)
    }
  }, [])
  const phase = s?.phase,
    c = s?.config,
    me = s?.seats.find((a: any) => a.id === s.me)
  const playing = phase === 'play' || phase === 'count' || phase === 'load'
  useEffect(() => {
    setCompeting(playing && !!me)
  }, [playing, !!me, setCompeting])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [phase])
  const deadline = phase === 'count' ? s.start : phase === 'load' ? s.due : s?.end || 0
  const second = Math.max(0, Math.ceil((deadline - clock) / 1000))
  const launchCue = phase === 'play' && clock - s.start < 750
  // Use the last server timestamp between messages. Wake only on a visible change.
  useEffect(() => {
    if (!playing || (!second && !launchCue)) return
    const { stamp, received } = timeBase.current
    const serverNow = () => stamp + now() - received
    const boundary = second ? deadline - (second - 1) * 1000 : Infinity
    const target = launchCue ? Math.min(s.start + 750, boundary) : boundary
    const timer = window.setTimeout(() => Clock(serverNow()), Math.max(1, target - serverNow() + 1))
    return () => window.clearTimeout(timer)
  }, [playing, second, deadline, launchCue, s?.start, clock])
  const score = s?.scores.find((a: any) => a.id === s.me)
  const code = c ? [c.mode, c.level, c.cat, c.seconds, c.count].join(':') : ''
  const feedback = s?.feedback
  const batch = s?.upcoming?.join('|')
  const stage = phase === 'play' && c?.mode === CUP && me ? s.level : undefined
  const previousStage = useRef<number | undefined>(undefined)
  useEffect(() => {
    if (stage !== undefined && previousStage.current !== undefined && stage > previousStage.current)
      void fx('launch')
    previousStage.current = stage
  }, [stage])
  useEffect(() => {
    if (phase !== 'lobby' || !me) return
    const timer = window.setTimeout(() => call('جاهزين يا عباقرة؟'), 3400)
    return () => window.clearTimeout(timer)
  }, [phase, !!me])
  useLayoutEffect(() => {
    if (!launchCue) return
    // A listening challenge needs its first word at the starting signal.
    const audioFirst = s.card?.voice && !s.card.stem.art && !s.card.stem.text
    if (audioFirst) void fx('launch')
    else count(0)
  }, [phase, s?.round])
  useEffect(() => {
    if (batch) void warm(batch.split('|').map((k: string) => 'g/en/' + k + '.mp3'))
  }, [batch])
  useEffect(() => {
    if (!s || !online) return
    if (phase === 'load' && me) {
      let off = false
      warmCheers(name)
      streak.current = 0
      lastComment.current = -Infinity
      previousLead.current = ''
      void warm(['g/ar/go.mp3', 'g/sfx/hoot.mp3', 'g/sfx/flap.mp3', 'g/sfx/soft.mp3', 'g/sfx/award.mp3'])
      const packs =
        c.cat === 29 || c.mode === 4 || c.cat >= 22 || c.cat === 3
          ? Array.from({ length: 18 }, (_, i) => i)
          : [
              ...new Set([
                16,
                0,
                ...(c.cat >= 19 ? [14, 15, 5, 6, 13] : []),
                ...words
                  .filter((w) => w.cat === c.cat)
                  .map((w) => (w.art.startsWith('o') ? 17 : Number(w.art.split('-')[0])))
                  .filter(Number.isInteger),
              ]),
            ]
      prepare(packs, [
        'g/ar/count1.mp3',
        'g/ar/count2.mp3',
        'g/ar/count3.mp3',
        ...(s.warmup || []).map((k: string) => 'g/en/' + k + '.mp3'),
      ]).then((ok) => {
        if (!off && ok) act('loaded', { round: s.round })
      })
      return () => {
        off = true
      }
    }
    if (phase === 'play') {
      theme(true)
    } else theme(false)
    if (phase === 'result' && resultsId.current !== s.round) {
      resultsId.current = s.round
      const winners = s.scores.filter((a: any) => a.place === 1)
      hush()
      fx('win')
      if (score) {
        prev.current = read(id).best[code] || 0
        log({
          id: s.round,
          result: score,
          rivals: s.scores.length - 1,
          tied: winners.length > 1,
          training: c.mode === 5,
          code,
        })
      }
      if (s.scores.length === 1 || c.mode === 5) {
        const player = score ?? s.scores[0]
        if (player)
          finishSolo(
            player.name,
            player.right,
            player.wrong,
            !!score && prev.current > 0 && (player.points ?? player.right) > prev.current,
            c.mode === 5,
          )
      } else if (winners.length === 1) call('مبروك يا', winners[0].name, 'win')
      else call('تعادل الأبطال')
    }
  }, [phase, s?.round, online])
  useEffect(() => {
    if (!feedback || heard.current === feedback.id) return
    heard.current = feedback.id
    log({ ...feedback, memory: c.mode === 3 })
    if (phase === 'result') return
    const w = byId.get(feedback.word)
    const run = (streak.current = feedback.ok ? streak.current + 1 : 0)
    const finalStep = c.mode === 0 && score?.right === c.count - 1
    const praise =
      feedback.ok && (score?.right === 1 || run === 3 || run % 5 === 0) && now() - lastComment.current > 6500
    const lead =
      feedback.ok &&
      s.scores.length > 1 &&
      s.scores[0]?.id === s.me &&
      !!previousLead.current &&
      previousLead.current !== s.me &&
      now() - lastComment.current > 7500
    const mastered = feedback.ok && !!w && stats.known[w.id] === 2 && now() - lastComment.current > 4500
    if (praise || mastered || finalStep || lead) lastComment.current = now()
    respond({
      ok: feedback.ok,
      key: w?.say,
      name,
      streak: run,
      praise,
      mastered,
      explain: feedback.explain,
      finalStep,
      lead,
      free: c.mode === 5,
    })
  }, [feedback?.id])
  useEffect(() => {
    if (phase === 'count' && second <= 3 && second > 0) count(second)
    if (phase === 'play' && second <= 5 && second > 0) fx('pick')
    if (phase === 'play' && second === 10) call('باقي عشر ثوانٍ')
  }, [second, phase])
  const front = s?.scores[0]
  useEffect(() => {
    if (phase !== 'play' || !front?.right || previousLead.current === front.id) return
    previousLead.current = front.id
    if (front.id !== s.me && now() - lastComment.current > 7500 && s.scores.length > 1) {
      lastComment.current = now()
      call('يتقدّم الآن', front.name, 'up')
    }
  }, [phase, front?.id, front?.right])
  if (!s)
    return (
      <div className="panel">
        <Owl pose={5} />
        <h2>نتصل بالساحة…</h2>
      </div>
    )
  const queued = s.queue > 0
  return (
    <>
      {!online && <div className="offline">نستعيد اتصالك…</div>}
      {launchCue && <div className="goCue">انطلق!</div>}
      {phase === 'lobby' ? (
        <div className="roomWrap" inert={!online}>
          <Lobby {...{ s, act, stats, notify }} />
        </div>
      ) : phase === 'load' || phase === 'count' ? (
        <Stage room={s} seconds={second} />
      ) : phase === 'result' ? (
        <Results
          {...{
            s,
            send: act,
            go,
            stats,
            previous: prev.current,
            again: () => {
              restart.current = true
              act('again')
            },
          }}
        />
      ) : (
        <div className={'contest' + (c.mode === 5 && s.leader === s.me ? ' practice' : '')} inert={!online}>
          <RaceHud s={s} second={second} />
          {!me ? (
            <div className="panel spectate">
              <Owl pose={5} />
              <h2>تشاهد السباق مباشرة</h2>
              <button className="gold" onClick={() => act(queued ? 'watch' : 'seat')}>
                {queued ? 'أنت في الانتظار · ' + s.queue : 'المشاركة في الجولة القادمة'}
              </button>
            </div>
          ) : s.card ? (
            <Board
              key={c.mode === 3 ? s.round : s.token || s.feedback?.id}
              {...{
                card: s.card,
                token: s.token,
                feedback,
                attempt: s.token,
                online,
                urgent: !!s.end && second <= 5,
                onPick: (pick: number[]) => act('answer', { round: s.round, token: s.token, pick }),
                onFlip: (flip: number) => act('answer', { round: s.round, token: s.token, flip }),
              }}
            />
          ) : (
            <h2>أحسنت! ننتظر بقية اللاعبين</h2>
          )}
          {c.mode === 5 && s.leader === s.me && (
            <button className="endTraining" onClick={() => act('finish')}>
              إنهاء التدريب
            </button>
          )}
        </div>
      )}
    </>
  )
}
