import { useEffect, useState, useRef } from 'react'
import { Portrait } from '../app/Portrait'
import { levels, titles, modes, words, byId } from './catalog'
import { defaults } from './questions'
import { Art, Board, Icon, Owl, Worlds } from './Board'
import { say, teach, fx, call, count, hush, theme, warm } from './audio'
import { read, mastered } from './stats'
export const send = (ws: WebSocket | undefined, body: any) => {
  if (ws?.readyState === 1) ws.send(JSON.stringify({ path: 'genius', body }))
}
export const endpoint = API.replace(/^http/, 'ws') + '/ws'
const link = 'https://mujibalqahtani.github.io/lammah/genius/'
const colors = ['#34efcf', '#ffc25a', '#fc75be', '#8abaff']
const now = () => performance.now()
const images = new Map<number, Promise<boolean>>()
async function launch(i: number) {
  if (!images.has(i))
    images.set(
      i,
      (async () => {
        for (let tries = 0; tries < 3; tries++) {
          const im = new Image()
          im.src = '/lammah/g/' + i + '.webp'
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
function Results({ s, send, go, again, stats, previous }: any) {
  const list = s.scores,
    winners = list.filter((r: any) => r.place === 1)
  const me = list.find((r: any) => r.id === s.me)
  const solo = list.length === 1
  const leader = s.leader === s.me
  const improved = me && me.right > previous
  return (
    <div className="panel results">
      <div className="rain">
        {Array.from({ length: 34 }, (_, i) => (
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
      <Owl pose={7} />
      <h1>
        {s.config.mode === 5
          ? 'أكملتم التدريب!'
          : solo
            ? 'أكملت الجولة!'
            : winners.length > 1
              ? 'تعادل الأبطال'
              : 'عبقري الجولة'}
      </h1>
      <div className="podium">
        {list.map((r: any, i: number) => (
          <div key={r.id} style={{ order: [2, 1, 3, 4][i] }}>
            {r.place === 1 && <img className="goldCrown" src="/lammah/icon-192.png" alt="تاج الجولة" />}
            <Portrait n={r.pic} />
            <bdi>{r.name}</bdi>
            <strong style={{ height: Math.max(38, 90 - r.place * 13) }}>{r.place}</strong>
          </div>
        ))}
      </div>
      {me && (
        <p>
          {improved ? 'رقم شخصي جديد!' : 'أفضل رقم سابق'}　{previous}　·　★ {me.right} نجمة
        </p>
      )}
      {list.map((r: any) => (
        <div className="rowScore" key={r.id}>
          <Portrait n={r.pic} />
          <div>
            <bdi>{r.name}</bdi> · {r.place}　★ {r.right}　✓ {r.right}　✕ {r.wrong}
            <small>
              دقّة {r.accuracy}٪ · {(r.ms / 1000).toFixed(1)} ث · سلسلة {r.best}
              {r.moves ? ' · ' + r.moves + ' محاولة' : ''}
            </small>
          </div>
        </div>
      ))}
      {me && (
        <p>
          أتقنت {mastered(stats).length} كلمة · للمراجعة {Object.keys(stats.due).length}
        </p>
      )}
      {leader && (
        <button className="gold" onClick={again}>
          العب مرة أخرى
        </button>
      )}
      {!me && !s.queue && <button onClick={() => send('seat')}>المشاركة في الجولة القادمة</button>}
      {s.queue > 0 && <p>دورك في الانتظار {s.queue}</p>}
      {leader && (
        <button onClick={() => send('again')}>
          {s.solo ? 'تحدٍّ جديد · تغيير القسم' : 'تبديل اللاعبين وتغيير القسم'}
        </button>
      )}
      {!leader && me && <button onClick={() => send('watch')}>اترك مقعدي</button>}
      {me && (
        <div className="row">
          <small>
            متقنة ·{' '}
            {mastered(stats)
              .slice(-6)
              .map((w) => w.en)
              .join(' · ') || 'واصل التدريب'}
          </small>
          <small>
            مراجعة ·{' '}
            {Object.keys(stats.due)
              .slice(-6)
              .map((k) => byId.get(k)?.en)
              .join(' · ') || 'أحسنت!'}
          </small>
        </div>
      )}
      <div className="row">
        <button onClick={() => go('review')}>راجع أخطاءك</button>
        <button onClick={() => go('learn')}>تعلّم معي</button>
        <button onClick={() => go('home')}>القائمة</button>
      </div>
    </div>
  )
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
  const edit = (patch: any, adapt = s.adapt) => {
    const config = { ...c, ...patch }
    if ('level' in patch) localStorage.genLevel = String(config.level)
    if (patch.mode !== undefined && patch.mode !== 3 && c.cat === 26) config.cat = 29
    if (patch.mode === 4) config.cat = 29
    if (patch.cat !== undefined && c.mode === 4 && patch.cat !== 29) config.mode = 1
    act('settings', { config, adapt })
  }
  const join = () => act('seat')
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
        <button onClick={() => W(false)}>رجوع</button>
        <Worlds
          stats={stats}
          active={c.cat}
          select={(i) => {
            cap ? edit({ cat: i }) : act('suggest', { cat: i })
            W(false)
          }}
        />
      </div>
    )
  return (
    <div className="panel lobby">
      <Owl pose={s.solo ? 2 : 5} />
      <h1>{s.solo ? 'تحدّي نفسك' : 'ساحة العباقرة'}</h1>
      {!s.solo && (
        <>
          <small>
            {s.seats.length} لاعبين · {s.watching} يشاهدون · {s.waiting} ينتظرون
          </small>
          <div className="seats">
            {[0, 1, 2, 3].map((i) => {
              const p = s.seats[i]
              return (
                <button
                  key={i}
                  data-seat={i}
                  style={{ borderColor: colors[i] }}
                  disabled={!!p || !!me}
                  onClick={join}
                >
                  {p ? (
                    <>
                      <Portrait n={p.pic} />
                      <div>
                        <bdi>{p.name}</bdi>
                        {p.id === s.me ? ' · أنت' : ''}
                        <small>
                          {!p.online
                            ? 'يعود قريبًا'
                            : p.id === s.leader
                              ? '♛ القائد · متصل'
                              : p.ready
                                ? '✓ جاهز'
                                : '● متصل'}
                        </small>
                        {p.suggest != null && <small>يرشّح {titles[p.suggest]}</small>}
                      </div>
                    </>
                  ) : (
                    <>＋ انضم للتحدّي</>
                  )}
                </button>
              )
            })}
          </div>
        </>
      )}
      <button className="chooseCat" disabled={!me} onClick={() => W(true)}>
        {cap ? 'القسم' : me ? 'اقترح قسمًا' : 'القسم'} · {titles[c.cat]}　◀
      </button>
      {cap ? (
        <div className="settings">
          <Setting
            title="نمط السباق"
            options={modes}
            value={c.mode}
            update={(mode: number) => edit({ mode })}
          />
          <Setting
            title="المستوى"
            options={levels}
            value={c.level}
            update={(level: number) => edit({ level })}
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
          {s.solo && c.mode !== 3 && (
            <label>
              <input type="checkbox" checked={s.adapt} onChange={() => edit({}, !s.adapt)} /> مستوى تلقائي
            </label>
          )}
        </div>
      ) : (
        <p>
          {modes[c.mode]} · {levels[c.level]} {c.mode !== 5 && ' · ' + c.seconds + ' ث'}
          {[0, 2].includes(c.mode) && ' · ' + c.count + ' أسئلة'}
        </p>
      )}
      {cap ? (
        <button
          className="gold start"
          disabled={s.seats.some((a: any) => a.id !== s.me && (!a.ready || !a.online))}
          onClick={() => act('start')}
        >
          بدء الجولة
        </button>
      ) : me ? (
        <button className="gold ready" onClick={() => act('ready', { value: !me.ready })}>
          {me.ready ? 'إلغاء الاستعداد' : 'جاهز'}
        </button>
      ) : (
        <button className="gold" onClick={() => act(s.queue ? 'watch' : 'seat')}>
          {s.queue ? 'إلغاء الانتظار · ' + s.queue : 'انضم للتحدّي'}
        </button>
      )}
      {!s.solo && (
        <div className="row">
          {me && <button onClick={() => act('watch')}>مغادرة المقعد</button>}
          <button onClick={copy}>نسخ الرابط</button>
          <button
            onClick={() =>
              navigator.share
                ? navigator.share({ url: link, title: 'سباق العباقرة' }).catch(() => {})
                : copy()
            }
          >
            دعوة الأصدقاء
          </button>
        </div>
      )}
    </div>
  )
}
export function Race({ name, pic, id, join, cat, go, stats, log, notify }: any) {
  const [s, State] = useState<any>(),
    [online, Online] = useState(false),
    [clock, Clock] = useState(0)
  const sock = useRef<WebSocket | undefined>(undefined),
    prev = useRef(0),
    restart = useRef(false),
    waiting = useRef(false),
    heard = useRef(''),
    lastComment = useRef(0)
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
          config: {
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
        sessionStorage.activeG = JSON.stringify({ name, pic, join, id, cat })
        attempt = 0
        resume = true
        Online(true)
        a.received = now()
        State(a)
        Clock(a.now)
        if (restart.current && a.phase === 'lobby') {
          restart.current = false
          if (a.leader === a.me && a.solo) act('start')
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
    const tick = window.setInterval(() => Clock((n: number) => n + 125), 125)
    function visible() {
      if (!document.hidden && sock.current?.readyState === 1) act('sync')
    }
    document.addEventListener('visibilitychange', visible)
    return () => {
      stop = true
      clearInterval(tick)
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', visible)
      act('leave')
      sock.current?.close()
      hush()
      theme(false)
    }
  }, [])
  const phase = s?.phase,
    c = s?.config,
    me = s?.seats.find((a: any) => a.id === s.me)
  const second = s
    ? Math.ceil(Math.max(0, (phase === 'count' ? s.start : phase === 'load' ? s.due : s.end) - clock) / 1000)
    : 0
  const score = s?.scores.find((a: any) => a.id === s.me)
  const code = c ? [c.mode, c.level, c.cat, c.seconds, c.count].join(':') : ''
  const feedback = s?.feedback
  const batch = s?.upcoming?.join('|')
  useEffect(() => {
    if (batch) void warm(batch.split('|').map((k: string) => 'g/en/' + k + '.mp3'))
  }, [batch])
  useEffect(() => {
    if (!s || !online) return
    if (phase === 'load' && me) {
      let off = false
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
        'fx/one.wav',
        'fx/two.wav',
        'fx/three.wav',
        'fx/bell.mp3',
        ...(s.warmup || []).map((k: string) => 'g/en/' + k + '.mp3'),
      ]).then((ok) => {
        if (!off && ok) act('loaded', { round: s.round })
      })
      return () => {
        off = true
      }
    }
    if (phase === 'play') {
      fx('launch')
      theme(true)
    } else theme(false)
    if (phase === 'result') {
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
      if (s.scores.length === 1 || c.mode === 5) call('أحسنت يا بطل، نلعب مرة ثانية؟')
      else if (winners.length === 1) call('مبروك يا', winners[0].name, 'win')
      else call('تعادل الأبطال')
    }
  }, [phase, s?.round, online])
  useEffect(() => {
    if (!feedback || heard.current === feedback.id) return
    heard.current = feedback.id
    log({ ...feedback, memory: c.mode === 3 })
    if (phase === 'result') return
    const w = byId.get(feedback.word)
    hush()
    if (w) teach(w.say, false, false, true)
    fx(feedback.ok ? 'bell' : 'pick')
  }, [feedback?.id])
  useEffect(() => {
    if (phase === 'count' && second <= 3 && second > 0) count(second)
    if (phase === 'play' && second <= 5 && second > 0) fx('pick')
    if (phase === 'play' && second === 10) call('باقي عشر ثوانٍ')
  }, [second, phase])
  const front = s?.scores[0]
  useEffect(() => {
    if (phase === 'play' && front?.right && now() - lastComment.current > 7500 && s.scores.length > 1) {
      lastComment.current = now()
      call('يتقدّم الآن', front.name, 'up')
    }
  }, [phase, front?.id, front?.right])
  useEffect(() => {
    if (phase === 'play' && c?.mode === 0 && score?.right === c.count - 1) call('إجابة واحدة وتفوز!')
  }, [phase, score?.right])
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
      {phase === 'play' && clock - s.start < 750 && <div className="goCue">انطلق!</div>}
      {phase === 'lobby' ? (
        <Lobby {...{ s, act, stats, notify }} />
      ) : phase === 'load' || phase === 'count' ? (
        <div className="panel">
          <Owl pose={phase === 'load' ? 5 : 2} />
          <h2>{phase === 'load' ? 'نجهّز السباق معًا' : 'استعدّوا يا عباقرة'}</h2>
          <div className="digits" key={second}>
            {phase === 'load' ? second + ' ث' : second > 3 ? '✦' : second || 'انطلق!'}
          </div>
          {phase === 'load' &&
            s.seats.map((x: any) => (
              <p key={x.id}>
                {x.name} {x.loaded ? '✓' : '…'}
              </p>
            ))}
        </div>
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
        <div className="contest">
          <div className="metrics">
            <span>
              {titles[c.cat]}
              <small>{levels[s.level ?? c.level]}</small>
            </span>
            <strong
              className={second <= 5 && s.end ? 'pulse' : ''}
              style={{
                color:
                  !s.end || second > c.seconds / 2
                    ? '#68ffcf'
                    : second > 10
                      ? '#ffdc59'
                      : second > 5
                        ? '#ffa451'
                        : '#ff677f',
              }}
            >
              {s.end ? second + ' ث' : '∞'}
            </strong>
            <b>
              ✓ {score?.right ?? 0}　★ {score?.right ?? 0}
            </b>
          </div>
          <div className="track">
            {s.seats.map((p: any, i: number) => {
              const r = s.scores.find((q: any) => q.id === p.id)!
              const goal =
                c.mode === 3
                  ? 3 + c.level
                  : c.mode === 0 || c.mode === 2
                    ? c.count
                    : Math.max(10, front.right + 1)
              return (
                <div key={p.id} style={{ '--t': colors[i] } as any}>
                  <bdi>
                    {r.place} · {p.id === s.me ? 'أنت' : p.name}
                  </bdi>
                  <div className="lane">
                    <span style={{ left: Math.min(1, r.right / goal) * 92 + '%' }}>
                      <i key={r.right}>
                        <Portrait n={p.pic} />
                      </i>
                    </span>
                  </div>
                  <strong>{r.right}</strong>
                </div>
              )
            })}
            <small>
              {c.mode === 0 && c.count - score?.right <= 2
                ? 'باقي لك ' + (c.count - score.right) + ' على التاج'
                : s.scores.length > 1 && front.right
                  ? front.place === s.scores[1].place
                    ? 'التحدّي متقارب!'
                    : 'يتقدّم ' + front.name
                  : modes[c.mode]}
            </small>
          </div>
          {!me ? (
            <div className="panel">
              <Owl pose={5} />
              <h2>تشاهد السباق مباشرة</h2>
              <button onClick={() => act(queued ? 'watch' : 'seat')}>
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
                urgent: !!s.end && second <= 5,
                onPick: (pick: number[]) => act('answer', { round: s.round, token: s.token, pick }),
                onFlip: (flip: number) => act('answer', { round: s.round, token: s.token, flip }),
              }}
            />
          ) : (
            <h2>أحسنت! ننتظر بقية اللاعبين</h2>
          )}
          {c.mode === 5 && s.leader === s.me && <button onClick={() => act('finish')}>إنهاء التدريب</button>}
        </div>
      )}
    </>
  )
}
