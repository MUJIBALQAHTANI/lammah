import { closeChannel } from './connection'
import { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Portrait, portraits } from '../app/Portrait'
import { Mark } from './Marks'
import { Icon, Owl } from './Board'
import { Race, send, endpoint } from './Race'
import { Achievements, Learn } from './Learn'
import { read, record } from './stats'
import {
  change,
  channels,
  call,
  demo,
  fx,
  hush,
  prefs,
  unlock,
  replayWord,
  playLabel,
  narrationOff,
} from './audio'
import './style.css'
import './play.css'
import { CupIntro, Gem } from './Cup'
import './cup.css'
import { bank } from './names'
import { NameStudio } from './NameStudio'
import { Treasure, TreasureBanner } from './Treasure'
import './spark.css'
const presets = [...bank.slice(0, 3), bank[8], ...bank.slice(3, 8), ...bank.slice(9)]
const autoName = (pic: number) =>
  bank.slice(0, 8).find((n) => n.pic === pic)?.name ?? portraits[pic] ?? bank[0].name
const art = ['book', 'rocket', 'flag', 'eye', 'help', 'trophy'] as const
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
    [cup, Cup] = useState<boolean>(!!saved?.cup),
    [cat, C] = useState(saved?.cat ?? 29),
    [notice, S] = useState(''),
    [pop, D] = useState(''),
    [presence, V] = useState<any>(),
    [award, A] = useState('')
  const [competing, setCompeting] = useState(false)
  const modal = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = modal.current
    if (!el || !pop) return
    el.showModal()
    return () => el.close()
  }, [pop])
  useEffect(() => {
    if (!competing && pop === 'leave') D('')
  }, [competing, pop])
  const [, refresh] = useState(0),
    first = useRef(true)
  const id = profile(name.trim() || autoName(pic))
  const [stats, Stats] = useState(() => read(id))
  const homeStats = page === 'home' ? read(id) : stats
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
    clearTimeout(timeout.current)
    S('')
    if (page !== 'race') {
      sessionStorage.removeItem('activeG')
      setCompeting(false)
    }
    if (page === 'home' || page === 'review' || (page === 'learn' && join)) hush()
    D('')
    Page(page)
    scrollTo(0, 0)
  }
  function validPlayer(nickname: string) {
    return /^[\p{L}\p{M}\p{N} ]{1,14}$/u.test(nickname) && /\p{L}/u.test(nickname)
  }
  function remember(nickname: string) {
    N(nickname)
    localStorage.genName = nickname
    localStorage.lammaAvatar = String(pic)
    localStorage['genPic:' + profile(nickname)] = String(pic)
    Stats(read(profile(nickname)))
  }
  function choose(i: number, category = 29, competition = false) {
    if (i === 4) {
      D('help')
      return
    }
    const nickname = name.trim() || autoName(pic)
    if (!validPlayer(nickname)) return notify('اختر اسمًا قصيرًا من حروف')
    remember(nickname)
    fx('launch')
    if (i === 6) go('treasure')
    else if (i === 0 || i === 5) go(i ? 'stats' : 'learn')
    else {
      Cup(competition)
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
      closeChannel(sock)
    }
  }, [page])
  useEffect(() => {
    let awardTimer = 0
    const won = (e: any) => {
      A(e.detail)
      clearTimeout(awardTimer)
      awardTimer = window.setTimeout(() => A(''), 2100)
    }
    window.addEventListener('award', won)
    const restore = (e: PageTransitionEvent) => {
      if (e.persisted) location.reload()
    }
    window.addEventListener('pageshow', restore)
    return () => {
      window.removeEventListener('award', won)
      window.removeEventListener('pageshow', restore)
      clearTimeout(awardTimer)
    }
  }, [])
  useEffect(() => {
    const update = () => refresh((v) => v + 1)
    window.addEventListener('geniusSound', update)
    return () => window.removeEventListener('geniusSound', update)
  }, [])
  function studio() {
    if (!validPlayer(name.trim() || autoName(pic))) {
      D('')
      return notify('اختر اسمًا قصيرًا من حروف')
    }
    first.current = false
    D('studio')
    if (!prefs[0] && prefs[2]) demo(name.trim() || autoName(pic), 'hey')
  }
  function rename(n: string) {
    N(n)
    const p = localStorage['genPic:' + profile(n)]
    if (p != null) P(Number(p))
  }
  return (
    <div
      className="genius"
      onTouchEndCapture={unlock}
      onPointerDownCapture={unlock}
      onClickCapture={(e) => {
        unlock()
        if (first.current && page === 'home' && !(e.target as HTMLElement).closest('nav,dialog,.identity')) {
          first.current = false
          call('أهلًا يا عبقري، مستعدّ للتحدّي؟', name.trim())
        }
      }}
    >
      <nav>
        {page === 'home' ? (
          <a href="/lammah/">
            <Mark name="back" size={18} />
            عرش التحدّي
          </a>
        ) : (
          <button onClick={() => (competing ? D('leave') : go('home'))}>
            <Mark name="back" size={18} />
            القائمة
          </button>
        )}
        {page !== 'home' && (
          <span>
            <Mark name="crown" size={20} />
            سباق العباقرة
          </span>
        )}
        <button
          className="speaker"
          onClick={() => D('sound')}
          aria-label={narrationOff() ? 'إعدادات الصوت، النطق متوقف' : 'إعدادات الصوت'}
        >
          {!prefs[0] && !prefs[1] && <b aria-hidden="true">!</b>}
          <Mark name={prefs[0] ? 'mute' : 'sound'} />
        </button>
      </nav>
      <div className="wrap">
        {page === 'home' ? (
          <div className="welcome">
            <section>
              <img className="mascot" src="/lammah/g/owl.webp?v=cup" alt="البومة الملكية وكتابها السحري" />
              <div>
                <h1>سباق العباقرة</h1>
                <h2>تعلّم الإنجليزية وتحدَّ أصحابك</h2>
              </div>
            </section>
            <div className="startMenu">
              <div className="identity">
                <button onClick={() => D('avatar')} aria-label="تغيير الصورة">
                  <Portrait n={pic} />
                  <i>
                    <Mark name="edit" size={12} />
                  </i>
                </button>
                <input
                  aria-label="اسم اللاعب"
                  maxLength={14}
                  autoComplete="off"
                  value={name}
                  dir="auto"
                  placeholder="اسمك هنا"
                  onChange={(e) => rename(e.target.value)}
                />
                <button className="sayName" onClick={studio} aria-label="نطق اسمي">
                  <Mark name="phones" size={22} />
                  <span>نطق اسمي</span>
                </button>
                <button onClick={() => D('names')}>أسماء</button>
              </div>
              <div className="presence">
                {presence ? (
                  <>
                    <span>
                      <i />
                      {presence.total} متصل
                    </span>
                    <span>
                      <Mark name="people" size={16} />
                      {presence.players} في الساحة
                    </span>
                    <span>
                      <Mark name="eye" size={17} />
                      {presence.watchers} يشاهدون
                    </span>
                  </>
                ) : (
                  'نتصل بالساحة…'
                )}
              </div>
              <div className="featured">
                <TreasureBanner stats={homeStats} onClick={() => choose(6)} />
                {presence?.cupAvailable && (
                  <button
                    className="cupBanner"
                    onClick={() => {
                      void fx('pick')
                      D('cup')
                    }}
                  >
                    <span className="cupGems">
                      {[0, 1, 2].map((i) => (
                        <Gem key={i} i={i} />
                      ))}
                    </span>
                    <span>
                      <strong>كأس العباقرة</strong>
                      <small>سهل · متوسط · صعب</small>
                    </span>
                    <span className="playCup">
                      <Mark name="play" size={22} />
                    </span>
                  </button>
                )}
              </div>
              <div className="choices">
                {tiles.map((x, i) => (
                  <button key={x} onClick={() => choose(i)}>
                    <Mark name={art[i]} size={32} />
                    <span>{x}</span>
                    {i === 2 && <Mark name="next" size={22} />}
                  </button>
                ))}
              </div>
              <small>✦　ألعاب معجب　✦</small>
            </div>
          </div>
        ) : page === 'treasure' ? (
          <Treasure {...{ stats, log, name, go }} />
        ) : page === 'stats' ? (
          <Achievements stats={stats} go={go} />
        ) : page === 'race' ? (
          <Race {...{ id, name, pic, join, cat, cup, stats, go, log, notify, setCompeting }} />
        ) : (
          <Learn
            initial={page === 'review' ? -2 : -1}
            {...{ stats, log, go, name }}
            choose={(i: number) => choose(1, i)}
          />
        )}
      </div>
      {pop && (
        <dialog
          ref={modal}
          className="shade"
          aria-label={
            pop === 'studio'
              ? 'نطق اسمي'
              : pop === 'cup'
                ? 'كأس العباقرة'
                : pop === 'sound'
                  ? 'إعدادات الصوت'
                  : pop === 'avatar'
                    ? 'تغيير الصورة'
                    : pop === 'leave'
                      ? 'مغادرة السباق'
                      : pop === 'names'
                        ? 'اختر اسمًا'
                        : 'كيف ألعب؟'
          }
          onCancel={() => D('')}
          onClick={() => D('')}
        >
          <div className="panel popup" onClick={(e) => e.stopPropagation()}>
            <button className="close" aria-label="إغلاق" onClick={() => D('')}>
              <Mark name="close" size={19} />
            </button>
            {pop === 'studio' ? (
              <NameStudio
                name={name.trim() || autoName(pic)}
                done={(msg) => {
                  if (page === 'home') remember(name.trim() || autoName(pic))
                  D('')
                  notify(msg)
                }}
              />
            ) : pop === 'cup' ? (
              <CupIntro
                best={homeStats.cupBest}
                players={presence?.players || 0}
                join={(i) => {
                  D('')
                  choose(i, 29, true)
                }}
              />
            ) : pop === 'leave' ? (
              <>
                <h2>تغادر السباق؟</h2>
                <p>إذا خرجت الآن بتترك مقعدك. الوقت يستمر وأنت هنا.</p>
                <div className="row">
                  <button className="gold" onClick={() => D('')}>
                    أكمل اللعب
                  </button>
                  <button onClick={() => go('home')}>مغادرة</button>
                </div>
              </>
            ) : pop === 'avatar' ? (
              <>
                <h2>اختر صورتك</h2>
                <div className="avatars">
                  {portraits.map((a, i) => (
                    <button
                      key={i}
                      aria-label={a}
                      aria-pressed={pic === i}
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
                <div className="nicknames">
                  {presets.map(({ name: n, pic: photo }) => (
                    <button
                      key={n}
                      className={n.length >= 8 ? 'longName' : ''}
                      onClick={() => {
                        P(photo)
                        rename(n)
                        hush()
                        first.current = false
                        call('أهلًا', n, 'hey')
                        D('')
                      }}
                    >
                      <Portrait n={Number(localStorage['genPic:' + profile(n)] ?? photo)} />
                      {n}
                    </button>
                  ))}
                </div>
              </>
            ) : pop === 'sound' ? (
              <>
                <div className="soundHero">
                  <Owl pose={2} />
                  <div>
                    <h2>صوت المغامرة</h2>
                    <button className="owlDemo" onClick={() => demo('', 'owl')}>
                      <Mark name="play" size={14} />
                      {prefs[0] || !prefs[2] ? 'شغّل صوت البومة' : 'اسمع البومة'}
                    </button>
                  </div>
                </div>
                {channels.map((title, i) => (
                  <label className="channel" key={title}>
                    <span>{title}</span>
                    <input type="checkbox" checked={prefs[i]} onChange={() => change(i)} />
                  </label>
                ))}
                {narrationOff() && (
                  <p className="mutedNote">{prefs[0] ? 'كل الأصوات مكتومة' : 'نطق الأسئلة متوقف'}</p>
                )}
                <button className="gold testVoice" onClick={() => replayWord('apple')}>
                  <Mark name="phones" size={21} />
                  {playLabel('جرّب النطق')} · <bdi>Apple</bdi>
                </button>
                <div className="previewPlayer">
                  تجربة بصوت البومة · <bdi dir="auto">{name.trim() || autoName(pic)}</bdi>
                </div>
                <button className="owlDemo" onClick={studio}>
                  ضبط نطق اسمي
                </button>
                <div className="tryVoices">
                  <button className="cheerDemo" onClick={() => demo(name.trim() || autoName(pic))}>
                    <Mark name="star" size={20} />
                    {prefs[0] || !prefs[2] ? 'شغّل التشجيع' : 'جرّب التشجيع'}
                  </button>
                  <button className="winDemo" onClick={() => demo(name.trim() || autoName(pic), 'win')}>
                    <Mark name="trophy" size={20} />
                    {prefs[0] || !prefs[2] ? 'شغّل التتويج' : 'جرّب التتويج'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <Owl pose={8} />
                <h1>كيف ألعب؟</h1>
                <p>
                  في «كنز اليوم» اختر المستوى ورتّب حروف خمس كلمات من اليسار. لكل كلمة مفتاح، ولكل مستوى صندوق
                  جديد كل يوم. اضغط السماعة عند اسمك لاختيار نداء خاص.
                </p>
                <p>
                  <strong>كأس العباقرة</strong> فيه ١٢ سؤالًا. كل ٤ أسئلة يرتفع المستوى. الإجابة الصحيحة بنقطة
                  في السهل، ونقطتين في المتوسط، و٣ في الصعب. أعلى رصيد يفوز، وعند التعادل نحسب الأكثر إجابات
                  صحيحة ثم الأقل أخطاء ثم الأسبق في الإنهاء.
                </p>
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
        </dialog>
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
