import { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Portrait, portraits } from '../app/Portrait'
import { Icon, Art, Owl } from './Board'
import { Race, send, endpoint } from './Race'
import { Achievements, Learn } from './Learn'
import { read, record } from './stats'
import { change, channels, call, fx, hush, prefs, unlock, replayWord, playLabel, narrationOff } from './audio'
import './style.css'
const names = ['معجب', 'ريان', 'نايف', 'نورة', 'سارة', 'ليان', 'سلمان', 'فارس']
const tiles = ['تعلّم معي', 'العب بمفردك', 'تحدَّ أصحابك', 'شاهد المنافسة', 'كيف ألعب؟', 'إنجازاتي']
const identity = localStorage.playerId || crypto.randomUUID()
localStorage.playerId = identity
const profile = (name: string) => identity + '-' + name.trim().normalize().toLowerCase()
const saved = sessionStorage.activeG ? JSON.parse(sessionStorage.activeG) : null
function Genius() {
  const [page, Page] = useState(saved ? 'race' : 'home'),
    [name, N] = useState<string>(
      saved?.name ?? localStorage.genName ?? localStorage.wormName ?? localStorage.viewerName ?? '',
    ),
    [pic, P] = useState(saved?.pic ?? Number(localStorage.lammaAvatar || 4))
  const [join, J] = useState(saved?.join),
    [cat, C] = useState(saved?.cat ?? 29),
    [notice, S] = useState(''),
    [pop, D] = useState(''),
    [presence, V] = useState<any>(),
    [award, A] = useState('')
  const [, refresh] = useState(0),
    first = useRef(true)
  const id = profile(name || names[pic % 8])
  const [stats, Stats] = useState(() => read(id))
  const timeout = useRef(0)
  const notify = (msg: string) => {
    S(msg)
    clearTimeout(timeout.current)
    timeout.current = window.setTimeout(() => S(''), 3400)
  }
  function log(event: any) {
    Stats(record(id, event))
  }
  function go(page: string) {
    if (page !== 'race') sessionStorage.removeItem('activeG')
    if (page === 'home' || page === 'review' || (page === 'learn' && join)) hush()
    D('')
    Page(page)
    scrollTo(0, 0)
  }
  function choose(i: number, category = 29) {
    if (i === 4) {
      D('help')
      return
    }
    const nickname = name.trim() || names[pic % 8]
    if (!/^[\p{L}\p{M}\p{N} ]{1,14}$/u.test(nickname) || !/[\p{L}]/u.test(nickname))
      return notify('اختر اسمًا قصيرًا من حروف')
    N(nickname)
    localStorage.genName = nickname
    localStorage.lammaAvatar = String(pic)
    localStorage['genPic:' + profile(nickname)] = String(pic)
    Stats(read(profile(nickname)))
    fx('launch')
    if (i === 0 || i === 5) go(i ? 'stats' : 'learn')
    else {
      C(category)
      J(['', 'solo', 'seat', 'watch'][i])
      go('race')
    }
  }
  useEffect(() => {
    if (page !== 'home') return
    let killed = false,
      sock: WebSocket,
      timer = 0
    const connect = () => {
      sock = new WebSocket(endpoint)
      sock.onopen = () => send(sock, { op: 'presence' })
      sock.onmessage = (e) => V(JSON.parse(e.data).presence)
      sock.onclose = () => {
        if (!killed) {
          V(undefined)
          timer = window.setTimeout(connect, 3500)
        }
      }
    }
    connect()
    return () => {
      killed = true
      clearTimeout(timer)
      sock.close()
    }
  }, [page])
  useEffect(() => {
    const won = (e: any) => {
      A(e.detail)
      setTimeout(() => A(''), 2350)
    }
    window.addEventListener('award', won)
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) location.reload()
    })
  }, [])
  useEffect(() => {
    const update = () => refresh((v) => v + 1)
    window.addEventListener('geniusSound', update)
    return () => window.removeEventListener('geniusSound', update)
  }, [])
  function rename(n: string) {
    N(n)
    const p = localStorage['genPic:' + profile(n)]
    if (p != null) P(Number(p))
  }
  return (
    <div
      className="genius"
      onTouchEndCapture={unlock}
      onClickCapture={unlock}
      onPointerDownCapture={(e) => {
        unlock()
        if (first.current && page === 'home' && !(e.target as HTMLElement).closest('.speaker')) {
          first.current = false
          call('أهلًا يا عبقري، مستعدّ للتحدّي؟', name.trim())
        }
      }}
    >
      <nav>
        {page === 'home' ? (
          <a href="/lammah/">‹ عرش التحدّي</a>
        ) : (
          <button onClick={() => go('home')}>‹ القائمة</button>
        )}
        {page !== 'home' && <span>سباق العباقرة</span>}
        <button
          className="speaker"
          onClick={() => D('sound')}
          aria-label={narrationOff() ? 'إعدادات الصوت، النطق متوقف' : 'إعدادات الصوت'}
        >
          {!prefs[0] && !prefs[1] && <b aria-hidden="true">!</b>}
          <svg viewBox="0 0 24 24" width="22" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 9h4l5-5v16l-5-5H3Z" fill="currentColor" />
            <path d={prefs[0] ? 'M16 9l6 6m0-6-6 6' : 'M16 8q4 4 0 8m3-11q7 7 0 14'} />
          </svg>
        </button>
      </nav>
      <div className="wrap">
        {page === 'home' ? (
          <div className="welcome">
            <section>
              <img className="mascot" src="/lammah/g/owl.webp" alt="البومة الملكية وكتابها السحري" />
              <h1>سباق العباقرة</h1>
              <h2>تعلّم الإنجليزية وتحدَّ أصحابك</h2>
            </section>
            <div className="startMenu">
              <div className="identity">
                <button onClick={() => D('avatar')} aria-label="تغيير الصورة">
                  <Portrait n={pic} />
                  <i>＋</i>
                </button>
                <input
                  aria-label="اسم اللاعب"
                  maxLength={14}
                  autoComplete="off"
                  value={name}
                  placeholder="اسمك أو اختر اسمًا"
                  onChange={(e) => rename(e.target.value)}
                />
                <button onClick={() => D('names')}>أسماء</button>
              </div>
              <div className="presence">
                {presence
                  ? '● ' +
                    presence.total +
                    ' متصل　·　' +
                    presence.players +
                    ' لاعبين　·　' +
                    presence.watchers +
                    ' مشاهدين'
                  : 'نتصل بالساحة…'}
              </div>
              <div className="choices">
                {tiles.map((x, i) => (
                  <button key={x} onClick={() => choose(i)}>
                    <Icon n={[4, 2, 3, 6, 7, 0][i]} />
                    {x}
                  </button>
                ))}
              </div>
              <small>✦　ألعاب معجب　✦</small>
            </div>
          </div>
        ) : page === 'stats' ? (
          <Achievements stats={stats} go={go} />
        ) : page === 'race' ? (
          <Race {...{ id, name, pic, join, cat, stats, go, log, notify }} />
        ) : (
          <Learn
            initial={page === 'review' ? -2 : -1}
            {...{ stats, log, go }}
            choose={(i: number) => choose(1, i)}
          />
        )}
      </div>
      {pop && (
        <div className="shade" onClick={() => D('')}>
          <div role="dialog" aria-modal className="panel popup" onClick={(e) => e.stopPropagation()}>
            <button className="close" aria-label="إغلاق" onClick={() => D('')}>
              ×
            </button>
            {pop === 'avatar' ? (
              <>
                <h2>اختر صورتك</h2>
                <div className="avatars">
                  {portraits.map((a, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        P(i)
                        D('')
                      }}
                    >
                      <Portrait n={i} />
                    </button>
                  ))}
                </div>
              </>
            ) : pop === 'names' ? (
              <>
                <h2>اختر اسمًا</h2>
                <div className="choices">
                  {names.map((n, i) => (
                    <button
                      key={n}
                      onClick={() => {
                        P([4, 7, 8, 2, 0, 1, 5, 11][i])
                        rename(n)
                        D('')
                      }}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </>
            ) : pop === 'sound' ? (
              <>
                <h2>صوت المغامرة</h2>
                {channels.map((title, i) => (
                  <label className="channel" key={title}>
                    {title}
                    <input type="checkbox" checked={prefs[i]} onChange={() => change(i)} />
                  </label>
                ))}
                <button className="gold testVoice" onClick={() => replayWord('apple')}>
                  {playLabel('جرّب النطق')} · <bdi>Apple</bdi>
                </button>
              </>
            ) : (
              <>
                <Owl pose={8} />
                <h1>كيف ألعب؟</h1>
                <p>في «تعلّم معي» اختر عالمًا واستمع للكلمة ثم جرّب خمس بطاقات، من دون وقت أو خسارة.</p>
                <p>
                  اختر اللعب بمفردك أو شارك الرابط مع أصدقائك. أوّل لاعب يضبط التحدّي ويبدأ بعد استعداد الباقين.
                  تقدر تبدأ لوحدك.
                </p>
                <p>
                  اضغط الجواب مرة واحدة. في التوصيل اضغط الصورة ثم الكلمة. في الذاكرة اقلب بطاقتين، وفي الجمل
                  اضغط الكلمات بالترتيب.
                </p>
                <p>
                  السرعة للوصول إلى الهدف أولًا، والوقت والمختلط لأكبر رصيد ثم أقل أخطاء ثم الأسبق. الدقة على
                  كامل المجموعة، والذاكرة بأقل محاولات ثم الزمن. التدريب بلا مؤقت.
                </p>
                <p>
                  النجوم للتعلّم فقط. ارجع لكلمات المراجعة لتتقنها. احفظ لكل طفل اسمًا مختلفًا على هذا الجهاز.
                </p>
                <button className="gold" onClick={() => D('')}>
                  فهمت، يلا!
                </button>
              </>
            )}
          </div>
        </div>
      )}
      {notice && <aside role="status">{notice}</aside>}
      {award && (
        <aside className="award">
          <Icon n={1} />
          وسام جديد · {award}
        </aside>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<Genius />)
