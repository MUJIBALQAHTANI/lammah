import { createRoot } from 'react-dom/client'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import qrcode from 'qrcode-generator'
import {
  asset,
  direct,
  fx,
  line,
  unlock,
  soundPrefs,
  config,
  nameCall,
  music,
  screenSound,
  warning,
  callIndex,
} from './sound'
import { Whisper } from './voice'
import { getReading, storeReading, validSpelling } from '../genius/names'
import { Portrait, portraits } from '../app/Portrait'
import { playable,registry,levels as difficulty, clean, cast, categories, modes, phases, results, unknown, verdict, type Q } from './core'
import './style.css'
import {Director,Consent,Profile,Podium,genderRole} from './stage'
import {tier} from './titles'
import './stage.css'
declare const API: string
type State = any
type Player = {female:boolean
  id: string
  name: string
  pic: number
  online: boolean
  ready: boolean
  watch: boolean
  tv: boolean
  wait: boolean
  total: number
}
const url = new URL(location.href),
  share = (code: string) => location.origin + location.pathname + '?room=' + code
const rehearsal = 0
const sessionKey = (code: string) => 'stories3:' + rehearsal + ':' + code
function recovery(code: string) {
  try {
    const d = JSON.parse(localStorage[sessionKey(code)] || 'null')
    return d?.until > Date.now() ? d : null
  } catch {
    return null
  }
}
const chars = ['أبو ناصر', 'فهد', 'نورة']
const glyphs: Record<string, string> = {
  plus: 'M12 4v16M4 12h16',
  door: 'M13 3h7v18h-7M3 12h13m-5-5 5 5-5 5',
  audio: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 4q7 8 0 16',
  help: 'M9 9a3 3 0 1 1 4 3q-1 0-1 3M12 18h.1M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
  folder: 'M2 19V5h7l2 3h11v11zM3 11h18',
  lens: 'M15 15l6 6M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  close: 'M5 5l14 14M5 19 19 5',
  star: 'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z',
  tick: 'M3 12l6 6L21 5',
  qr: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h2v2h-2zM20 14v7h-6',
}
function I({ g }: { g: string }) {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={glyphs[g]} />
    </svg>
  )
}
function Title() {
  return (
    <div className="logo">
      <span>تحت التحقيق</span>
      <h1>وحّدوا أقوالكم</h1>
    </div>
  )
}
function Art({ n, kind = 'cast' }: { n: number; kind?: string }) {
  const [cols, rows] = ['cast', 'full', 'profile'].includes(kind)
    ? [4, 3]
    : kind === 'faces'
      ? [3, 3]
      : kind === 'locations'
        ? [4, 4]
        : [2, 2]
  return (
    <i
      className={'art art-' + kind}
      role="img"
      aria-label={['cast', 'full', 'profile'].includes(kind) ? cast[n] : 'صورة الملف'}
      style={{
        backgroundImage: 'url(' + asset + kind + '.webp)',
        backgroundSize: cols * 100 + '% ' + rows * 100 + '%',
        backgroundPosition:
          ((n % cols) * 100) / (cols - 1) + '% ' + (Math.floor(n / cols) * 100) / (rows - 1) + '%',
      }}
    />
  )
}
function Actor({
  actor,
  phase,
  reaction,
  step,
}: {
  actor: number
  phase: string
  reaction: number
  step: number
}) {
  const [face, F] = useState(0)
  useEffect(() => {
    if (actor !== 0 || soundPrefs.light || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // Distinct illustrated cels. No image warping.
    const timeline =
      phase === 'ask'
        ? [
            [1100, 0],
            [2230, 7],
            [2370, 1],
            [5200, 6],
            [6350, 1],
          ]
        : reaction === 4
          ? [
              [120, 1],
              [840, 4],
              [2370, 2],
              [2940, 1],
            ]
          : reaction === 3
            ? [
                [100, 1],
                [880, 3],
                [2570, 5],
                [4100, 0],
              ]
            : [
                [160, 1],
                [800, 6],
                [2700, 8],
              ]
    const timers = timeline.map(([t, id]) => setTimeout(() => F(id), t))
    return () => timers.forEach(clearTimeout)
  }, [step, actor, phase, reaction])
  return actor === 0 ? (
    soundPrefs.light?<Art kind="faces" n={phase === 'reveal'?reaction:1}/>:<Director {...{phase,reaction,step}}/>
  ) : (
    <Art n={actor} kind={phase === 'ask' ? 'profile' : 'cast'} />
  )
}
function Modal({ close, children }: { close: () => void; children: ReactNode }) {
  const el = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    el.current?.showModal()
  }, [])
  return (
    <dialog ref={el} onCancel={close}>
      <button className="close" aria-label="إغلاق" onClick={close}>
        <I g="close" />
      </button>
      {children}
    </dialog>
  )
}
function QR({ code }: { code: string }) {
  const link = share(code),
    [label, L] = useState('نسخ رابط الدعوة')
  const qr = qrcode(0, 'M')
  qr.addData(link)
  qr.make()
  return (
    <div className="center">
      <h2>لمّوا المجلس</h2>
      <div className="qr" dangerouslySetInnerHTML={{ __html: qr.createSvgTag(5, 20) }} />
      <h2 dir="ltr">{code}</h2>
      <button
        className="primary"
        onClick={() =>
          navigator.clipboard
            ?.writeText(link)
            .then(() => L('تم النسخ'))
            .catch(() => L('انسخ الرابط من الخانة'))
        }
      >
        {label}
      </button>
      {!!navigator.share && (
        <button onClick={() => navigator.share({ title: 'وحّدوا أقوالكم', url: link }).catch(() => {})}>
          مشاركة
        </button>
      )}
      <input dir="ltr" readOnly value={link} onClick={(e) => e.currentTarget.select()} />
      <p>للتلفزيون افتح الرابط واختر الشاشة المشتركة.</p>
    </div>
  )
}
function submit(text: string, f: (x: string) => void) {
  if (clean(text, 150)) f(clean(text, 150))
}
function Entry({ label, send, limit = 100 }: { label: string; send: (s: string) => void; limit?: number }) {
  const [v, V] = useState('')
  return (
    <form
      className="line"
      onSubmit={(e) => {
        e.preventDefault()
        submit(v, (t) => {
          send(t)
          V('')
        })
      }}
    >
      <input
        aria-label={label}
        maxLength={limit}
        placeholder={label}
        value={v}
        onChange={(e) => V(e.target.value)}
      />
      <button disabled={!clean(v, limit)}>إرسال</button>
    </form>
  )
}
const how = (
  <>
    <h2>دليل القضية</h2>
    <ol>
      <li>العبوا من ٢ إلى ١٢. شارك الرمز مع أصحابك وخلي الكل يضغط «جاهز».</li>
      <li>لاعبان؟ اختاروا «واحد ضد واحد» وتبادلوا التحقيق أو تعاونوا ضد أبو ناصر. في التحدي التعاوني راجعوا تفاصيل الدفتر قبل قفله. تجنّبوا التناقض مع سجلّ الموقع.</li>
      <li>ثلاثة؟ اختاروا «المحقق الوحيد» وتبادلوا الدور في ثلاث جولات أو جرّبوا التحقيق السريع.</li>
      <li>في المسار الجماعي يدخل اثنان في غرفة سرّية. البريء يتذكّر اللي شافه، والمذنب يحاول يقنع المجلس بحجّته. ممكن واحد فقط مسؤول.</li>
      <li>الباقون يرشحون سؤال فخ ويتوقعون الحكم. كل متهم يجاوب لحاله، وبعدها نقلب البطاقتين معًا.</li>
      <li>احفظ تفاصيل معاينة العصر. أبو ناصر يقدر يرجع لإجابتك بعد عدة أسئلة، وقد يظهر محضر يختبر دقّة روايتك.</li>
      <li>أحكام المجلس اختيارية. لازم كل لاعب يوافق، وإذا ما ودّك تقدر تسحب موافقتك، تستبدل الحكم مرة أو تتخطاه من دون خسارة نقاط.</li>
      <li>افحص الأساور مع قراءات المكان والوقت. التطابق ما يثبت البراءة، وانتهاء الوقت ما يدين أحد.</li>
      <li>اطلب تفسيرًا، ثم صوّت سرًّا. بعد حكم المجلس نكشف الحقيقة ونحسب النقاط.</li>
    </ol>
    <p>
      المحقق يكسب من دقة الحكم وتحليل القرائن. البريء من صدق ذاكرته وإقناع المجلس، والمذنب من التماسك والإفلات.
      الحد ١٠٠ للجميع.
    </p>
  </>
)
const seasonNames = ['سوالف رمضان', 'فرحة العيد', 'ليالي الشتاء', 'دروب الكشتة']
import { levels, rank, frames, badges } from './honours.ts'
function Archive({ name }: { name: string }) {
  const rows = personal(name),
    bn = badges(rows),
    week = new Set(rows.filter((h: any) => Date.now() - h.at < 604800000).map((h: any) => h.file)).size
  return (
    <>
      <h2 style={{ borderRight: '5px solid ' + frames[rank(rows)], paddingRight: 10 }}>سجلّ {name}</h2>
      <p>
        {rows.length} جولة · {bn.filter((b) => b.n >= b.target).length} شارة · محفوظ على هذا الجهاز
      </p>
      <p className="gold">
        رتبتك · {levels[rank(rows)]}　·　أفضل نتيجة {Math.max(0, ...rows.map((h: any) => h.points))}
      </p>
      <Profile data={JSON.parse(localStorage[archiveKey(name)+':stats']||'null')} female={localStorage.storyGender==='f'}/>
      <small>ملف ضيف مرتبط بهذا المتصفح. بعد مسح بياناته أو تغيير الجهاز ما نضمن استرجاعه.</small>
      <p>تحدّي هذا الأسبوع · {Math.min(week, 3)} من ٣ قضايا مختلفة خلال آخر ٧ أيام</p>
      <progress max="3" value={week} />
      {rows.slice(0, 12).map((h: any) => (
        <p key={h.id}>
          {h.title} · {h.role} · {h.points} نقطة
        </p>
      ))}
      <div className="split">
        {bn.map((b, i) => (
          <small key={i} className={b.n >= b.target ? 'bright' : 'dim'}>
            {b.name}
            <br />
            {b.goal}{' '}
            <bdi>
              {b.n}/{b.target}
            </bdi>
          </small>
        ))}
      </div>
    </>
  )
}
const guestKey=(name:string)=>'s3-key-'+name.trim()
const archiveKey=(name:string)=>'s3-record-'+(localStorage[guestKey(name)]||'pending-'+name.trim())
const personal = (name: string) => JSON.parse(localStorage[archiveKey(name)] || localStorage['investigator:' + name] || '[]')
function remember(s: State) {
  const result = s.final.results.find((x: any) => x.id === s.id)
  if (!result) return
  const name = s.members.find((p: Player) => p.id === s.id).name,
    rows = personal(name)
  if (rows.some((h: any) => h.id === s.rid)) return
  const before = badges(rows)
  rows.unshift({
    at: Date.now(),
    id: s.rid,
    title: s.case.title,
    file: s.case.id,
    points: result.points,
    role: result.role,
    top: result.rating?.won??(result.points > 0 && result.points === s.final.results[0].points),
    correct: s.vote === s.final.truth,
    first: s.id === s.first,
  })
  localStorage[archiveKey(name)] = JSON.stringify(rows)
  return badges(rows)
    .filter((b, i) => b.n >= b.target && before[i].n < b.target)
    .map((b) => b.name)
}
function App() {
  const [state, S] = useState<State>(),
    [modal, M] = useState(''),
    [name, N] = useState(
      localStorage.storyName || localStorage.genName || localStorage.wormName || localStorage.viewerName || '',
    ),
    [code, C] = useState(url.searchParams.get('room') || ''),
    [female,G]=useState(localStorage.storyGender==='f'),
    [pic, P] = useState(() =>
      Math.min(15, Math.max(0, Number(localStorage.lammaAvatar ?? Math.floor(Math.random() * 12)) || 0)),
    ),
    [reportQuestion, RQ] = useState(-1),
    [spelling, H] = useState(''),
    [notice, E] = useState(''),
    [joining, J] = useState(false),
    [intro, A] = useState(!sessionStorage.storyIntro && !code),
    [count, T] = useState(0),
    [on, V] = useState(false),
    [online, O] = useState(true),
    [rev, D] = useState(0)
  const current = useRef<State>(null),
    ws = useRef<WebSocket | null>(null),
    mic = useRef<Whisper | null>(null),
    last = useRef(''),
    lastUpdate = useRef(0),
    leader = useRef(0),
    time = useRef(0),
    timeout = useRef(0),
    alive = useRef(true)
  function alert(text: string) {
    E(text)
    clearTimeout(timeout.current)
    timeout.current = window.setTimeout(() => E(''), 3900)
  }
  function send(op: string, x?: any, extra: any = {}) {
    const s = current.current
    if (!s || ws.current?.readyState !== 1) {
      alert('انتظر رجوع الاتصال')
      return
    }
    ws.current.send(
      JSON.stringify({
        path: 'stories',
        body: { op, x, rid: s.rid, code: s.code, step: s.step, uid: crypto.randomUUID(), ...extra },
      }),
    )
  }
  function closeMic() {
    mic.current?.close()
    mic.current = null
    V(false)
  }
  function tick() {
    const s = current.current
    if (!s) return
    const secs = Math.ceil(Math.max(0, (time.current - performance.now()) / 1000 / s.scale))
    T(secs)
    if(s.scale===1 && secs===10 && ['plan','vote'].includes(s.phase))warning(s)
    if ((s.phase === 'plan' || s.phase === 'vote') && secs > 0 && secs <= 10) music(7)
    else if (s.phase === 'plan' && secs > 10 && secs <= 30) music(5)
    if (s.deadline && secs === 0 && mic.current) closeMic()
  }
  function connect(data: any) {
    if (ws.current) ws.current.close()
    J(true)
    const socket = (ws.current = new WebSocket(API.replace(/^http/, 'ws') + (API.startsWith('https:')?'/ws?stories=3':'/ws')))
    socket.onopen = () => socket.send(JSON.stringify({ path: 'stories', body: { op: 'join', ...data } }))
    socket.onmessage = (e) => {
      if (socket !== ws.current) return
      const s = JSON.parse(e.data).stories
      if (!s) return
      if (s.joined) {
        if(s.guest&&data.name&&!data.tv)localStorage[guestKey(data.name)]=s.guest
        sessionStorage[sessionKey(s.joined)] = s.token
        if (!rehearsal && !data.tv)
          localStorage[sessionKey(s.joined)] = JSON.stringify({ token: s.token, until: Date.now() + 1800000 })
        url.searchParams.set('room', s.joined)
        history.replaceState(null, '', url)
        C(s.joined)
        return
      }
      if (s.error) {
        if (s.join) {
          J(false)
          delete sessionStorage[sessionKey(data.code)]
          if (data.token) delete localStorage[sessionKey(data.code)]
          socket.close(1000)
          current.current = null
          S(null)
        }
        alert(s.error)
        return
      }
      if (s.received) {
        alert('وصل تقييمك، يعطيك العافية')
        M('')
        return
      }
      if (s.rtc) {
        const st = current.current
        if (s.rid === st?.rid && s.step === st?.step)
          mic.current?.rx(s.rtc, st.id < s.from).catch(() => {
            closeMic()
            alert('تعذّر الصوت. استخدم الرسائل الخاصة.')
          })
        return
      }
      if (!s.phase) return
      const owner=s.members.find((p:Player)=>p.id===s.id)
      if(owner&&s.progress&&!rehearsal)localStorage[archiveKey(owner.name)+':stats']=JSON.stringify(s.progress)
      const prev = current.current
      current.current = s
      lastUpdate.current=performance.now()
      time.current = performance.now() + (s.deadline - s.now)
      tick()
      J(false)
      O(true)
      S(s)
      screenSound(!s.cfg.local || s.id === s.screen)
      const key = s.code + s.rid + s.step + (s.cfg.local ? s.screen : '')
      if (key !== last.current) {
        last.current = key
        RQ(-1)
        window.scrollTo({ top: 0, behavior: 'instant' })
        closeMic()
        M('')
        direct(s)
        if (s.phase === 'end' && !rehearsal) {
          const unlocked = remember(s)
          if (unlocked?.length)
            alert(
              'فتحت لقب ' +
                unlocked[0] +
                (unlocked.length > 1 ? ' و ' + (unlocked.length - 1) + ' ألقاب إضافية' : ''),
            )
        }
      } else if (prev && s.phase === 'lobby') {
        const newcomer = s.members.find(
          (p: Player) => p.online && !p.tv && !prev.members.some((o: Player) => o.id === p.id),
        )
        if (newcomer && Date.now() - leader.current > 3000) {
          leader.current = Date.now()
          nameCall(newcomer.name)
        }
      }
    }
    socket.onclose = (e) => {
      if (ws.current !== socket || !alive.current) return
      closeMic()
      if (e.code === 4001) {
        J(false)
        current.current = null
        S(null)
        alert('انتقلت الجلسة لتبويب آخر')
        return
      }
      if (e.code === 1000) return
      O(false)
      const retryCode = url.searchParams.get('room') || '',
        token = sessionStorage[sessionKey(retryCode)]
      if (!token) {
        J(false)
        alert('تعذّر الاتصال، جرّب من جديد')
        return
      }
      setTimeout(() => {
        if (ws.current === socket && alive.current) connect({ code: retryCode, token })
      }, 1100)
    }
  }
  function join(create = false, watch = false, tv = false) {
    unlock()
    A(false)
    const n = clean(name, 18),
      key = code.trim().toUpperCase()
    if (!tv && !n) {
      alert('اكتب اسمًا مناسبًا أولًا')
      return
    }
    if (!create && !/^[A-Z2-9]{6}$/.test(key)) {
      alert('رمز الغرفة ٦ أحرف أو أرقام إنجليزية')
      return
    }
    if (!tv) {
      localStorage.storyName = n
      localStorage.lammaAvatar = String(pic)
    }
    connect({ name: n, pic,female,guest:localStorage[guestKey(n)],testRoom:url.searchParams.get('check')==='1',code: key, newRoom: create, watch, tv })
  }
  function leave() {
    if (ws.current?.readyState === 1) send('bye')
    const k = url.searchParams.get('room')
    if (k) {
      delete sessionStorage[sessionKey(k)]
      delete localStorage[sessionKey(k)]
    }
    ws.current?.close()
    ws.current = null
    closeMic()
    current.current = null
    last.current = ''
    S(null)
    O(true)
    J(false)
    C('')
    M('')
    history.replaceState(null, '', location.pathname)
    url.search = ''
    direct(null)
  }
  function toggleMic() {
    if (on) {
      closeMic()
      return
    }
    const s = current.current,
      id = s.pair.find((id: string) => id !== s.id)
    const chan = (mic.current = new Whisper((x) => send('signal', x, { to: id })))
    chan.a.muted=!soundPrefs.chat
    V(true)
    chan.start().catch(() => {
      closeMic()
      alert('ما اشتغل الميكروفون. تقدر تستخدم الرسائل.')
    })
  }
  useEffect(() => {
    sessionStorage.storyIntro = '1'
    const token = sessionStorage[sessionKey(code)]
    if (code && token) connect({ code, token })
    const id = setInterval(tick, 220)
    const sync = setInterval(() => {
      if (!document.hidden && current.current && ws.current?.readyState === 1 &&
          performance.now()-lastUpdate.current >= 14000) send('sync')
    }, 5000)
    const hide = () => {
      closeMic()
      if (document.visibilityState === 'visible' && ws.current?.readyState === 1) send('sync')
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', closeMic)
    return () => {
      clearInterval(id)
      clearInterval(sync)
      alive.current = false
      ws.current?.close()
      closeMic()
      document.removeEventListener('visibilitychange', hide)
    }
  }, [])
  const s = state
  const invite = !!url.searchParams.get('room')
  const top = (
    <header>
      <button onClick={() => (s ? M('leave') : location.assign('/lammah/'))}>
        <I g="arrow" />
        {s ? 'خروج' : 'عرش التحدّي'}
      </button>
      <b>
        {s ? (
          <button onClick={() => M('qr')}>
            {s.code} <I g="qr" />
          </button>
        ) : (
          'ملفّات لمّة'
        )}
      </b>
      <div>
        <button aria-label="طريقة اللعب" onClick={() => M('how')}>
          <I g="help" />
        </button>
        <button aria-label="الصوت والعرض" onClick={() => M('audio')}>
          <I g="audio" />
        </button>
      </div>
    </header>
  )
  return (
    <div
      className={[
        'stage quality-'+soundPrefs.quality,
        soundPrefs.light ? 'light' : '',
        s?.members.find((x: Player) => x.id === s.id)?.tv ? 'tv' : '',
      ].join(' ')}
      onPointerDown={() => {
        unlock()
        if (!s && !intro) music(0)
      }}
    >
      {top}
      {intro && (
        <div
          className="intro"
          onClick={() => {
            unlock()
            A(false)
            fx(0)
            line(0)
            music(0)
          }}
        >
          <div className="drawer">
            <div className="dossier">
              <I g="folder" />
              <b>ســرّي</b>
            </div>
          </div>
          <Title />
          <button className="primary">افتح ملف الليلة</button>
          <button
            className="skip"
            onClick={(e) => {
              e.stopPropagation()
              A(false)
            }}
          >
            تخطَّ المقدمة
          </button>
        </div>
      )}
      {!s ? (
        <main className="welcome">
          <div className="poster">
            <img src={asset + 'hero.webp'} alt="أبو ناصر يرفع ملف القضية" />
            <div className="film">
              ملف ٠٠١<span>تحت التحقيق</span>
            </div>
          </div>
          <section className="desk">
            <Title />
            <p className="tag">ملفّات جديدة · أبو ناصر يتذكّر كلامكم!</p>
            <div className="profile">
              <button onClick={() => M('profile')} aria-label="تغيير الشخصية">
                <Portrait n={pic} />
                <small>تغيير</small>
              </button>
              <label>
                اسمك في التحقيق
                <input
                  value={name}
                  placeholder="اكتب اسمك"
                  autoComplete="nickname"
                  maxLength={18}
                  onChange={(e) => {
                    N(e.target.value)
                    H('')
                  }}
                />
              </label>
              <button
                aria-label="نطق الاسم"
                onClick={() => {
                  H(getReading(name))
                  M('name')
                }}
              >
                <I g="audio" />
              </button>
            </div>
            <div className="identity3" role="group" aria-label="صيغة المخاطبة"><span>طريقة المخاطبة</span>{['ذكر','أنثى'].map((x,i)=><button key={x} aria-pressed={female===!!i} onClick={()=>{G(!!i);localStorage.storyGender=i?'f':'m'}}>{x}</button>)}</div>
            {code && recovery(code) && (
              <button
                className="full"
                disabled={joining}
                onClick={() => connect({ code, token: recovery(code)?.token })}
              >
                استرجع مقعد هذا الجهاز
              </button>
            )}
            {!invite && (
              <button className="primary full" disabled={joining} onClick={() => join(true)}>
                <I g="plus" />
                إنشاء غرفة
              </button>
            )}
            <div className="line">
              <input
                dir="ltr"
                value={code}
                aria-label="رمز الغرفة"
                className="roomcode"
                maxLength={6}
                placeholder="رمز الغرفة"
                onChange={(e) => C(e.target.value.toUpperCase())}
              />
              <button className={invite ? 'primary' : ''} disabled={joining} onClick={() => join()}>
                <I g="door" />
                انضمام
              </button>
            </div>
            {code && (
              <div className="line">
                <button disabled={joining} onClick={() => join(false, true)}>
                  مشاهد
                </button>
                <button disabled={joining} onClick={() => join(false, true, true)}>
                  شاشة التلفزيون
                </button>
              </div>
            )}
            <div className="line small">
              <button onClick={() => M('archive')}>
                <I g="star" />
                سجلي وإنجازاتي
              </button>
              <button onClick={() => M('how')}>كيف نلعب؟</button>
            </div>
            <small>٢ – ١٢ لاعبًا　 ·　 حوالي ٥ – ٨ دقائق</small>
          </section>
        </main>
      ) : (
        <Play {...{ s, send, M, count, on, toggleMic, alert }} />
      )}
      {modal && (
        <Modal close={() => M('')}>
          {modal === 'how' && how}
          {modal === 'archive' && <Archive name={name} />}
          {modal === 'leave' && (
            <>
              <h2>تغادر الغرفة؟</h2>
              <p>الخروج ينهي حق العودة لهذا المقعد. تحديث الصفحة يحافظ عليه.</p>
              <button className="danger" onClick={leave}>
                تأكيد الخروج
              </button>
            </>
          )}
          {modal === 'qr' && s && <QR code={s.code} />}
          {modal === 'profile' && (
            <>
              <h2>اختر شخصيتك</h2>
              <div className="avatars">
                {portraits.map((n, i) => (
                  <button
                    key={n}
                    aria-label={n}
                    onClick={() => {
                      P(i)
                      M('')
                    }}
                  >
                    <Portrait n={i} />
                  </button>
                ))}
              </div>
            </>
          )}
          {modal === 'name' && (
            <>
              <h2>كيف ننطق اسمك؟</h2>
              <p>اختر تهجئة اسمك. النطق بصوت بسّام فقط، وإذا ما عندنا تسجيل لاسمك بنرحّب بك بدون اسم.</p>
              <input placeholder={name} value={spelling} maxLength={32} onChange={(e) => H(e.target.value)} />
              <div className="line">
                <button onClick={() => nameCall(name, spelling, true)}>{callIndex(name,spelling)>=0?'تجربة الاسم':'سماع الترحيب'}</button>
                <button
                  disabled={!clean(name, 18) || (!!spelling && !validSpelling(spelling))}
                  onClick={() => {
                    storeReading(name, spelling)
                    M('')
                  }}
                >
                  حفظ
                </button>
              </div>
            </>
          )}
          {modal === 'audio' && (
            <>
              <h2>الصوت والعرض</h2><button disabled={!soundPrefs.voice} onClick={()=>{unlock();line(306,true)}}>اسمع صوت أبو ناصر</button>
              {Object.entries({
                voice: 'أبو ناصر',characters:'تعليقات التطابق والاختلاف',chat:'صوت اللاعبين',
                music: 'الموسيقى',
                fx: 'المؤثرات',
                light: 'تقليل الحركة',
              }).map(([k, v]) => (
                <button
                  className="full"
                  key={k}
                  aria-pressed={soundPrefs[k]}
                  onClick={() => {
                    config(k)
                    if(k==='chat'&&mic.current)mic.current.a.muted=!soundPrefs.chat
                    D(rev + 1)
                    if (k === 'fx') fx(6, true)
                  }}
                >
                  {v} · {soundPrefs[k] ? 'مفعّل' : 'متوقف'}
                </button>
              ))}
              <label>جودة الحركة<select value={soundPrefs.quality} onChange={e=>{soundPrefs.quality=e.target.value;localStorage.storiesMixer=JSON.stringify(soundPrefs);D(rev+1)}}><option value="low">منخفضة</option><option value="medium">متوسطة</option><option value="high">عالية</option></select></label>
              <p>في وضع المجلس يخرج الصوت العام من التلفزيون أو جهاز صاحب الغرفة فقط.</p>
            </>
          )}
          {modal === 'feedback' && (
            <>
              <h2>وش رأيك بالجولة؟</h2>
              <select value={reportQuestion} onChange={(e) => RQ(+e.target.value)}>
                <option value={-1}>الجولة كاملة</option>
                {s?.history?.map((x: any, i: number) => (
                  <option key={i} value={i}>
                    {x.q.text}
                  </option>
                ))}
              </select>
              {[
                'القضية غير مفهومة','السؤال غير منطقي','اكتشفت خطأ في الحل','مشكلة في الصوت','مشكلة في التصميم','اللعبة علقت','لم تصلني الإجابة','مشكلة في الاتفاق','مشكلة في الاتصال','اقتراح تطوير','أخرى',
              ].map((x, i) => (
                <button key={x} onClick={() => send('report', i, { q: reportQuestion,device:innerWidth<600?'phone':'wide',browser:/Safari/.test(navigator.userAgent)&&!/Chrome/.test(navigator.userAgent)?'webkit':'other' })}>
                  {x}
                </button>
              ))}
            </>
          )}
        </Modal>
      )}
      {s&&!s.members.find((m:any)=>m.id===s.id)?.tv&&<button className="feedbackV2" onClick={()=>M('feedback')}>عندك ملاحظة؟</button>}
      {(notice || !online || joining) && (
        <aside role="status">{notice || (!online ? 'نعيد الاتصال…' : 'نفتح ملفك…')}</aside>
      )}
    </div>
  )
}

type Actions = {
  s: State
  send: (op: string, x?: any, m?: any) => void
  M: (v: string) => void
  count: number
  on: boolean
  toggleMic: () => void
  alert: (x: string) => void
}
function Play({ s, send, M, count, on, toggleMic, alert }: Actions) {
  const people: Player[] = s.members,
    person = (id: string) => people.find((p) => p.id === id)!,
    self = person(s.id)
  const seats = people.filter((p) => !p.watch),
    host = s.host === s.id,
    cfg = s.cfg,
    phase = s.phase
  const config = (k: string, v: any) => send('config', { [k]: v })
  const watcher =
    self.watch && !self.tv ? (
      <div className="ribbon">
        تشاهد الآن <button onClick={() => send('queue')}>{self.wait ? 'إلغاء الانتظار' : 'أبغى أشارك'}</button>
      </div>
    ) : null
  const grade = rank(personal(self.name))
  const personCard = (p: Player) => (
    <div
      style={p.id === s.id ? { borderColor: frames[grade] } : {}}
      className={'person ' + (p.ready ? 'yes' : '')}
      key={p.id}
    >
      <Portrait n={p.pic} />
      <b>
        {p.name}
        {s.id===p.id?(p.female?' · أنتِ · ':' · أنت · ')+tier(s.progress?.xp||0,p.female).title:''}
      </b>
      <small>
        {!p.online ? 'منقطع' : p.ready ? 'جاهز' : 'ينتظر'}
        {s.host === p.id ? ' · المضيف' : ''}
      </small>
      {p.total > 0 && <strong>{p.total} ن</strong>}
    </div>
  )
  const controls = (name: string, key: string, arr: number[]) => (
    <label>
      {name}
      <select
        value={cfg[key]}
        disabled={!host || (key === 'rounds' && !!s.tour)}
        onChange={(e) => config(key, Number(e.target.value))}
      >
        {arr.map((i) => (
          <option key={i}>{i}</option>
        ))}
      </select>
    </label>
  )
  const ready = seats.filter((p) => p.online && p.ready).length
  const all = seats.filter((p) => p.online).length
  if (phase === 'lobby')
    return (
      <main className="lobby">
        <section className="panel">
          <div className="row">
            <div>
              <small className="gold">غرفة الانتظار · V3</small>
              <h2>مجلس التحقيق</h2>
            </div>
            <button className="primary" onClick={() => M('qr')}>
              <I g="qr" />
              دعوة
            </button>
          </div>
          {watcher}
          <p>
            {ready} جاهز من {all} · {people.filter((p) => p.watch && p.online).length} مشاهد
          </p>
          <div className="modesV2">
            {registry.filter(m=>playable(m.id,Math.max(all,2))).map(m=><button key={m.id} aria-pressed={cfg.mode===m.id} disabled={!host||!!s.tour} onClick={()=>config('mode',m.id)}>{m.name}</button>)}
          </div>
          <div className="people">
            {seats.map(personCard)}
            {Array.from({ length: Math.max(0, Math.max(2,registry[cfg.mode].min) - seats.length) }, (_, i) => (
              <button className="empty" key={i} onClick={() => M('qr')}>
                <I g="plus" />
                دعوة لاعب
              </button>
            ))}
          </div>
          <Consent {...{s,self,host,send}}/>
          {!self.watch && (
            <div className="line">
              <button className={self.ready ? '' : 'primary'} onClick={() => send('ready', !self.ready)}>
                {self.ready ? 'إلغاء الاستعداد' : 'جاهز'}
              </button>
              <button onClick={() => send('watch')}>مشاهدة</button>
            </div>
          )}
          {host && (
            <button className="primary full" disabled={!playable(cfg.mode,all) || ready !== all} onClick={() => send('start')}>
              ابدأ التحقيق
            </button>
          )}
          {!playable(cfg.mode,all) ? (
            <p>تحتاجون لاعبًا آخر للبدء. شارك الرمز مع أصحابك.</p>
          ) : ready < all ? (
            <p>كل لاعب يضغط جاهز بعد تثبيت الإعدادات.</p>
          ) : (
            <p>بانتظار بدء التحقيق من المضيف.</p>
          )}
          {people.some((p) => p.watch && p.online) && (
            <small>
              المشاهدون　
              {people
                .filter((p) => p.watch && p.online)
                .map((p) => p.name + (p.wait ? ' (منتظر)' : ''))
                .join(' · ')}
            </small>
          )}
        </section>
        <section className="panel">
          <label>مدة الجولة<select value={cfg.minutes} aria-label="مدة الجولة" disabled={!host} onChange={e=>config('minutes',+e.target.value)}><option value={3}>خاطفة · ٣ دقائق</option><option value={5}>عادية · ٥ دقائق</option><option value={8}>مطوّلة · ٨ دقائق</option><option value={0}>تخصيص يدوي</option></select></label>
          <small>حتى {cfg.plan} ث للقراءة والاتفاق · {cfg.seconds} ث للسؤال · {cfg.defend} ث للدفاع. تنتهي المراحل مبكرًا عند الإجابة.</small>
          <h3>اختاروا المحقق المساعد</h3>
          <div className="detectives">
            {chars.map((n, i) => (
              <button
                key={n}
                aria-pressed={cfg.detective === i}
                disabled={!host||cfg.mode===7}
                onClick={() => config('detective', i)}
              >
                <Art n={i} />
                {n}
              </button>
            ))}
          </div>
          <div className="split">
            <label>
              النمط
              <select
                aria-label="النمط"
                disabled={!host || !!s.tour}
                value={cfg.mode}
                onChange={(e) => config('mode', +e.target.value)}
              >
                {modes.map((x, i) => (
                  <option value={i} key={x} disabled={all>=2&&!playable(i,all)}>
                    {x} · {registry[i].min}{registry[i].max===registry[i].min?'':'–'+registry[i].max}
                  </option>
                ))}
              </select>
            </label>
            <label>
              ملفات القضايا
              <select disabled={!host} value={cfg.pack} onChange={(e) => config('pack', +e.target.value)}>
                <option value={-1}>كل الملفات</option>
                {s.packs?.map((i: number) => (
                  <option key={i} value={i} disabled={cfg.mode === 4 && i >= 17}>
                    {categories[i]}
                  </option>
                ))}
                <optgroup label="مواسم لمّة">
                  {seasonNames.map((v, i) => (
                    <option key={i} value={20 + i}>
                      {v}
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>
          </div>
          <p>
            {
              [
                'متهمان وأربع نهايات محتملة',
                '٤٥ ثانية للاتفاق وخمسة أسئلة',
                'أكيد واحد من الاثنين يخفي الحقيقة',
                '١٢ سؤالًا مع دفتر مغلق',
                'مهلة أطول ودفتر مفتوح وقضايا عائلية',
                'ترتيب تراكمي وتدوير للأدوار',
                'تبادلوا الأدوار. محقق يختبر رواية متهم واحد ويحكم عليه.',
                'اتفقوا ثم جاوبوا بشكل منفصل. طابقوا '+(60+cfg.level*10)+'٪ على الأقل، مع إجابات صالحة في ٦٠٪ من الأسئلة وبدون مخالفة سجل الموقع.',
                'كل لاعب يحقق مرة في كل ثلاث جولات. اختر الفخ واربط القرائن ثم احكم.',
              ][cfg.mode]
            }
          </p>
          {cfg.mode===6&&controls('عدد الجولات','rounds',[2,4])}
          {cfg.mode===8&&controls('عدد الجولات','rounds',[3,6])}
          {cfg.mode===7&&<label>مستوى أبو ناصر<select aria-label="مستوى أبو ناصر" disabled={!host} value={cfg.level} onChange={e=>config('level',+e.target.value)}>{difficulty.map((l,i)=><option value={i} key={i}>{l} · {60+i*10}٪</option>)}</select></label>}
          {cfg.mode === 5 && controls('الجولات', 'rounds', [2, 3, 4, 5, 6, 7, 8])}
          <button className="full" disabled={!host} onClick={() => config('local', !cfg.local)}>
            {cfg.local ? 'حضوري · صوت عام واحد' : 'عن بُعد · صوت لكل جهاز'}
          </button>
          <details>
            <summary>الوقت والذاكرة　·　{cfg.count} أسئلة</summary>
            {!cfg.minutes&&![1,7].includes(cfg.mode) && (
              <div className="split">
                {controls('الاتفاق بالثواني', 'plan', cfg.mode===6?[45,60]:[45,60,90,120])}
                {cfg.mode !== 3 && controls('عدد الأسئلة', 'count', [8, 9, 10, 11, 12])}
                {![3, 4].includes(cfg.mode) && controls('مهلة السؤال', 'seconds', [8, 10, 12, 15])}
                {controls('الدفاع', 'defend', [30, 45, 55, 60, 90])}
                {controls('التصويت', 'vote', [15, 20, 25, 30, 45])}
              </div>
            )}
            <button disabled={!host || [3, 4].includes(cfg.mode)} onClick={() => config('memory', !cfg.memory)}>
              {cfg.memory ? 'إخفاء الدفتر أثناء الاستجواب' : 'الدفتر متاح أثناء الاستجواب'}
            </button>
          </details>
          <button className="full" onClick={() => M('how')}>
            قواعد اللعب والنقاط
          </button>
        </section>
      </main>
    )
  const pair: Player[] = s.pair.map(person),
    names = pair.map((p) => p.name),
    side = s.pair.indexOf(s.id),
    suspect = side !== -1,
    invest = s.jury.includes(s.id)
  const c = s.case,
    latest = s.history.at(-1)
  const display = (a: string, i: number) =>
    !a ? 'انتهى الوقت' : a === 'أنا' ? names[i] : a === 'شريكي' ? names[1 - i] : a.split('|').join(' و ')
  const status = (v: keyof typeof results) => results[v]
  const voteButtons = (op: string, locked: boolean) => (
    <div className="options">
      {(cfg.mode===6?[0,1]:[0, 1, 2, 3]).map((i) => (
        <button
          key={i}
          disabled={locked}
          aria-pressed={op === 'predict' && s.initial === i}
          onClick={() => send(op, i)}
        >
          {i === 2 || i === 3 ? (
            <Portrait n={pair[i - 2].pic} />
          ) : (
            pair.map((p) => <Portrait key={p.id} n={p.pic} />)
          )}
          {verdict(i, names)}
        </button>
      ))}
    </div>
  )
  const board = <Evidence {...{ s, invest, send, display }} />
  const reaction = latest?.status === 'MATCH' ? 3 : latest?.status === 'CONTRADICTION' ? 4 : 6
  const actor =
    phase === 'end'
      ? 10
      : phase === 'jury'
        ? 3
        : phase === 'vote'
          ? 4
          : phase === 'defend'
            ? 8
            : phase === 'plan' && !suspect
              ? 7
              : phase === 'plan'
                ? 5
                : cfg.detective
  const details = (
    <details className="brief" open={phase === 'plan' || phase === 'end'}>
      <summary>{c.title} · تفاصيل البلاغ</summary>
      <div className="scene">
        {c.art>=0?<div className="art exhibit" style={{backgroundImage:'url(/lammah/stories/exhibits.jpg)',backgroundSize:'400% 300%',backgroundPosition:(c.art%4*100/3)+'% '+Math.floor(c.art/4)*50+'%'}}/>:c.id === 1 ? (
          <Art kind="scene" n={0} />
        ) : (
          <Art kind={c.category < 16 ? 'locations' : 'rare'} n={c.category % 16} />
        )}
        <div>
          <b>{c.site}</b>
          <p>{c.story}</p>
        </div>
      </div>
      <div className="map">
        <small>{c.venue}</small>
        <b>← {c.travel} د →</b>
        <small>{c.site}</small>
      </div>
      <p>
        نافذة الحادثة <bdi>{c.window}</bdi> · اكتشافها {c.alarm}
      </p>
      <p>{c.suspicion.join(' · ')}</p>
    </details>
  )
  const role = invest?(self.female?'محققة':'محقق'):suspect?(self.female?(side?'المتهمة الثانية':'المتهمة الأولى'):(side?'المتهم الثاني':'المتهم الأول')):'مشاهدة'
  const total = s.history.length + (phase === 'ask' ? 1 : 0)
  return (
    <main className={'round phase-' + phase}>
      <div className="road3">{['القضية','الاتفاق','التحقيق','المواجهة','الحكم','التتويج',...(s.court?.ok?['الأحكام']:[])].map((x,i)=><span className={i===({plan:1,ask:2,reveal:2,defend:3,vote:4,jury:4,end:s.court?.trial?6:5} as any)[phase]?'now':''} key={i}>{x}</span>)}</div>
      <div className="bar">
        <div>
          <small>
            قضية {c.id}　·　{role} {s.tour ? ' · ' + s.tour + '/' + cfg.rounds : ''}
          </small>
          <h2>
            {phases[phase]}
            {['ask', 'reveal'].includes(phase) && (
              <bdi className="stepnum" dir="ltr">
                {total} / {cfg.count}
              </bdi>
            )}
          </h2>
        </div>
        {s.deadline > 0 && (
          <strong className={count <= 10 ? 'red' : count <= 30 ? 'gold' : ''} dir="ltr">
            {Math.floor(count / 60)}:{String(count % 60).padStart(2, '0')}
          </strong>
        )}
      </div>
      {watcher}
      {s.court?.ok&&s.court?.mine&&<button className="withdraw3" onClick={()=>send('withdraw')}>سحب موافقتي على الأحكام</button>}
      {['ask', 'reveal', 'defend', 'end'].includes(phase) && (
        <div className="progress" aria-label="سجل الإجابات">
          {Array.from({ length: cfg.count }, (_, i) => (
            <b
              key={i}
              className={s.history[i]?.status ?? (phase === 'ask' && i === total - 1 ? 'current' : '')}
              title={s.history[i]?.q.text}
            >
              {s.history[i]
                ? s.history[i].status === 'MATCH'
                  ? '✓'
                  : s.history[i].status === 'CONTRADICTION'
                    ? '≠'
                    : '؟'
                : i + 1}
            </b>
          ))}
        </div>
      )}
      <div className="columns">
        <section key={phase + s.step} className="panel main">
          {phase === 'jury' && (
            <div className="sentence" aria-hidden="true">
              <Art n={3} kind="full" />
              <div>
                <small>محكمة لمّة</small>
                <h2>انعقد المجلس</h2>
                <svg width="110" height="72" viewBox="0 0 110 72">
                  <path d="M19 63H94V68H19Z" fill="#bc8149" />
                  <g fill="#efba74">
                    <rect x="23" y="8" width="34" height="49" rx="5" />
                    <rect x="17" y="8" width="46" height="7" rx="2" />
                    <rect x="17" y="50" width="46" height="7" rx="2" />
                    <rect x="50" y="27" width="60" height="11" rx="4" />
                  </g>
                </svg>
              </div>
            </div>
          )}
          {phase === 'end' && !soundPrefs.light && (
            <div className="confetti" aria-hidden="true">
              {Array.from({ length: 18 }, (_, i) => (
                <i key={i} style={{ left: ((i * 37) % 100) + '%', animationDelay: (i % 5) * 0.08 + 's' }} />
              ))}
            </div>
          )}
          <div className="speaker">
            <Actor {...{ actor:phase==='jury'?3:0, phase, reaction, step: s.step }} />
            <div>
              <b className="gold">{phase==='jury'?cast[3]:cast[0]}</b>
              <div>
                {phase === 'plan'
                  ? suspect
                    ? self.female?'راجعي دورك وخلي شاشتك سرّية.':'راجع دورك وخلّ شاشتك سرّية.'
                    : invest
                      ? self.female?'اقرئي البلاغ ورشّحي سؤال الفخ.':'اقرأ البلاغ ورشّح سؤال الفخ.'
                      : 'مرحلة تجهيز الدفاع.'
                  : phase === 'ask'
                    ? 'ركزوا معي. كل واحد يجاوب لحاله.'
                    : phase === 'reveal'
                      ? reaction === 4
                        ? 'وقف وقف، هنا عندنا سالفة!'
                        : reaction === 3
                          ? 'ما شاء الله، حافظينها زين!'
                          : 'نتركها للمناقشة.'
                      : phase === 'defend'
                        ? 'وش تفسيركم؟ نسمع من الطرفين.'
                        : phase === 'vote'
                          ? 'الحين دوركم، وش حكمكم؟'
                          : phase === 'jury'
                            ? 'حكم المجلس قبل فتح الحقيقة'
                            : s.remark}
              </div>
            </div>
          </div>
          <div className="pair">
            {pair.map((p, i) => (
              <div key={p.id}>
                <Portrait n={p.pic} />
                <div>
                  <small>
                    {p.female?(i?'الثانية':'الأولى'):(i?'الثاني':'الأول')}
                    {!p.online ? ' · منقطع' : ''}
                  </small>
                  <b>{p.name}</b>
                </div>
              </div>
            ))}
          </div>
          {invest&&s.memo&&phase!=='plan'&&<p className="paper">دفتر الشك · {s.memo}</p>}
          {phase === 'plan' && suspect && (
            <>
              <div className="paper">
                <span className="stamp">لك وحدك</span><p>{c.title} · {c.story}</p>
                <h2>{self.female?'أنتِ ':'أنت '}{genderRole(s.part.g?'مسؤول':'بريء',self.female)}</h2>
                <p>{s.part.personal}</p>
                <p>{s.part.private}</p>
                <b>{s.part.advice}</b>
              </div>
              <p>
                {s.shared} {cfg.mode!==6&&'حجّتكم الاجتماع في '+c.venue+'.'}
              </p>
              {cfg.mode===6?null:cfg.local ? (
                <p>ابتعدوا عن المجلس للاتفاق، وارجعوا عند انتهاء الوقت.</p>
              ) : (
                <button onClick={toggleMic}>{on ? 'أغلق الميكروفون' : 'صوت خاص · افتح الميكروفون'}</button>
              )}
              {cfg.mode!==6&&<><div className="chat">
                {s.talks.map((x: any, i: number) => (
                  <p key={i}>
                    <b>{person(x.id).name}</b>　{x.text}
                  </p>
                ))}
              </div>
              <Entry limit={140} send={(v) => send('chat', v)} label="رسالة خاصة لشريكك" /></> }
              <div className="memorytip">
                قبل ما تخلصون، افتحوا الدفتر وراجعوا تفاصيل اللقاء.{' '}
                {cfg.memory ? 'يتقفل مع أول سؤال.' : 'يستمر معكم.'}
              </div>
              <Book {...{ s, send, side, names }} />
              <button className="primary full" disabled={s.agreed.includes(s.id)} onClick={() => send('agree')}>
                {cfg.mode===6?'جاهز للاستجواب':'أنهينا الاتفاق '+s.agreed.length+' / ٢'}
              </button>
            </>
          )}
          {phase === 'plan' && invest && (
            <>
              {s.jury.length >= 5 && (
                <p className="gold">
                  {
                    [
                      'صوتك يرجّح سؤال الفخ عند التعادل.',
                      'لك أولوية عرض سجلّك في المواجهة.',
                      'وصلتك شهادة مبكرة في السبورة، افحصها.',
                    ][s.jury.indexOf(s.id)]
                  }
                </p>
              )}
              <div className="specialty3"><b>{role} · {s.specialty}</b><p>ترشيح أبو ناصر · {s.choices[(s.jury.indexOf(s.id)*3)%s.choices.length]?.text}</p></div>
              <h3>توقّعك الأول</h3>
              {voteButtons('predict', s.initial !== undefined)}
              <Entry limit={140} label="دفتر الشك الخاص" send={x=>send('memo',x)} />
              <p>{s.memo}</p><h3>رشّحوا سؤال فخ</h3>
              <small>الترشيح سرّي عن المتهمين. الأكثر أصواتًا له الأولوية.</small>
              <div className="questionList">
                {s.choices.map((q: any) => (
                  <button key={q.id} aria-pressed={s.trap === q.id} onClick={() => send('trap', q.id)}>
                    <small>{q.tag}</small>
                    {q.text}
                    <b>{q.count || '+'}</b>
                  </button>
                ))}
              </div>
              <Entry limit={80} label="اقترح سؤالًا مفتوحًا" send={(t) => send('propose', t)} />
            </>
          )}
          {phase === 'plan' && self.watch && (
            <div className="paper">
              <h2>{c.title}</h2>
              <p>{c.story}</p>باقي {count} ثانية على الاستجواب.
            </div>
          )}
          {phase === 'ask' && (
            <>
              <div className="paper">
                <small>{s.q.tag}{s.cfg.mode===7&&s.cfg.level===0?' · راجعوا تفاصيل المعاينة بهدوء':''}</small>
                <h2>{s.q.text}</h2>
              </div>
              {suspect ? (
                s.locked ? (
                  <div className="sealed">تم ختم إجابتك</div>
                ) : (
                  <Answer q={s.q} partner={names[1 - side]} go={(x) => send('answer', x, { qid: s.q.id })} />
                )
              ) : (
                <div className="pair hidden">
                  <b>؟</b>
                  <b>؟</b>
                </div>
              )}
              {suspect && s.notes && <Book {...{ s, send, side, names }} />}
            </>
          )}
          {phase === 'reveal' && (
            <>
              <h2>{latest.q.text}</h2>
              <div className="pair reveal">
                {latest.answers.map((a: string, i: number) => (
                  <div className="paper" key={i}>
                    {display(a, i)}
                  </div>
                ))}
              </div>
              <div className={'result '+latest.status}>{status(latest.status)}</div>
              {s.insight?.length>0&&<p className="insight3">{s.insight[0]}</p>}
              {latest.status==='UNKNOWN'&&<small>انتهى الوقت أو المعلومة ناقصة. ما نعدّها تناقض.</small>}
            </>
          )}
          {s.flash && (
            <div className="flash">
              <Art n={s.flash.cast} kind="full" />
              <div>
                <b>{s.flash.label}</b>
                <p>{s.flash.text}</p>
              </div>
            </div>
          )}
          {phase === 'defend' && invest && (
            <>
              <div className="paper">
                <b>حلّل قراءتك</b>
                <p>
                  {cfg.mode===6?'اربط علامة البطاقة بسجل المرور في توقيت الحادث.':s.jury.length===1||[3, 4].includes(cfg.mode)
                    ? 'قارن قراءتي الموقع ببطاقات الأساور.'
                    : 'لك قراءة خاصة، وقد يملك زميلك القراءة الثانية. قارنها ببطاقات الأساور.'}{' '}
                  ثبّت دليلًا ثم سجّل استنتاجك قبل التصويت.
                </p>
              </div>
              {s.pinned !== undefined &&
                (s.inferred ? (
                  <p className="gold">ختمنا استنتاجك. التصويت لاحقًا.</p>
                ) : (
                  voteButtons('infer', false)
                ))}
            </>
          )}
          {phase === 'defend' && <Defense {...{ s, invest, suspect, send, person, display }} />}
          {phase === 'vote' &&
            (invest ? (
              s.voted ? (
                <div className="sealed">تم ختم صوتك</div>
              ) : (
                voteButtons('vote', false)
              )
            ) : (
              <p className="sealed">المحلفون يصوّتون بسرّية</p>
            ))}
          {['jury', 'end'].includes(phase) && (
            <>
              <div className="paper">
                <span className="stamp">{cfg.mode===7?'تقييم أبو ناصر':'رأي المجلس'}</span>
                <h2>{cfg.mode===7?(s.decision===0?'نجح الفريق':'لم يجتز الفريق التحدي'):verdict(s.decision, names)}</h2>
                {s.tally.map((n: number, i: number) => (
                  <p key={i}>
                    {verdict(i, names)}　·　{n}
                  </p>
                ))}
              </div>
              {phase === 'end' && (
                <>
                  {s.team&&<div className="teamResult"><h2>{s.team.won?'غلبتوا أبو ناصر!':'فرصة ثانية؟'}</h2><p>التطابق {s.team.rate}٪ · المطلوب {s.team.goal}٪ · {s.team.valid} أسئلة قابلة للمقارنة</p>
                  {s.team.impossible?'فيه تعارض مع الدليل أو مع إفادة سابقة':!s.team.enough?'عدد الإجابات غير كافٍ للتقييم':Array.from({length:s.team.stars},(_,i)=><I g="star" key={i}/>)}</div>}
                  <div className="truth">
                    <h2>الحقيقة · {verdict(s.final.truth, names)}</h2>
                    {s.why.map((t: string, i: number) => (
                      <p key={i}>{t}</p>
                    ))}
                  </div>
                  {invest && (
                    <p>
                      توقّعك {verdict(s.initial, names)} ← صوتك {verdict(s.vote, names)}
                    </p>
                  )}
                  {s.funny !== undefined && <p>تناقض المجلس · {s.history[s.funny].q.text}</p>}
                  {s.first && <p>أول من حلّ قرينة الموقع　{person(s.first).name}</p>}
                  {s.final.results[0].points > 0 && (
                    <div className="medal">
                      <I g="star" /> نجوم الملف　
                      {s.final.results
                        .filter((x: any) => x.points === s.final.results[0].points)
                        .map((x: any) => person(x.id).name)
                        .join(' و ')}
                    </div>
                  )}
                  <Podium {...{s,send,person}}/>
                  <h3>نقاط الجولة · مجموع المجلس</h3>
                  {s.final.results.map((p: any) => (
                    <div className="score" key={p.id}>
                      <Portrait n={person(p.id).pic} />
                      {person(p.id).name}
                      <small>{genderRole(p.role,person(p.id).female)}</small>
                      <b>
                        +{p.points}　·　{person(p.id).total}
                      </b>
                    </div>
                  ))}
                  {!!s.tour && (
                    <p>متصدّر البطولة　{seats.slice().sort((a, b) => b.total - a.total)[0]?.name}</p>
                  )}
                  {host ? (
                    <button className="primary full" onClick={() => send('again')}>
                      {s.tour === cfg.rounds ? 'بطولة جديدة' : 'نبي قضية ثانية'}
                    </button>
                  ) : (
                    <p>المضيف يفتح المجلس للجولة التالية.</p>
                  )}
                  {!self.watch&&<Feedback key={s.rid} send={send}/>}
                  <Share s={s} names={names} alert={alert} />
                  <button className="full" onClick={() => M('feedback')}>
                    قيّم الجولة
                  </button>
                  <h3>كيف صارت؟</h3>
                  {s.timeline.map((e: any) => (
                    <p className="event" key={e.t}>
                      <bdi className="gold">{e.t}</bdi>　{e.where} · {e.note}
                    </p>
                  ))}
                </>
              )}
            </>
          )}
        </section>
        <section className="side panel">
          {details}
          {board}
          {s.history.length > 0 && (
            <details>
              <summary>محضر الأقوال ({s.history.length})</summary>
              {s.history.map((x: any, i: number) => (
                <div className="record" key={i}>
                  <small>{status(x.status)}</small>
                  <b>{x.q.text}</b>
                  <p>{x.answers.map(display).join(' | ')}</p>
                </div>
              ))}
            </details>
          )}
          <details>
            <summary>أعضاء المجلس</summary>
            <div className="people">{seats.map(personCard)}</div>
          </details>
        </section>
      </div>
    </main>
  )
}
function Feedback({send}:any){
 const [stars,set]=useState(0),[sent,done]=useState(false)
 return sent?<p>شكرًا على تقييمك</p>:<details><summary>قيّم المتعة</summary><div className="modesV2">{[1,2,3,4,5].map(i=><button aria-label={i+' نجوم'} key={i} aria-pressed={i<=stars} onClick={()=>set(i)}><I g="star"/></button>)}</div>
 {stars>0&&<><p>ودك تلعب قضية ثانية؟</p>{['لا','نعم'].map((l,i)=><button key={i} onClick={()=>{send('review',stars,{again:i});done(true)}}>{l}</button>)}</>}</details>
}
function Book({ s, send, side, names }: any) {
  return (
    <details>
      <summary>دفتر الاتفاق · {s.cfg.memory ? 'يقفل وقت الأسئلة' : 'متاح أثناء الأسئلة'}</summary>
      <p>{s.cfg.mode===6?'راجع معلوماتك بالذهبي وحدد روايتك.':'معلوماتك بالذهبي. الاختيارات المشتركة اقتراحات، ما تعدّل الحقائق. تقدر تختلف مع شريكك.'}</p>
      {s.notes.map((n: any) => {
        const v = s.book[n.key]
        return (
          <div key={n.key} className="note">
            <b>{n.label}</b>
            <strong>{n.fact.split('|').join(' و ')}</strong>
            {s.phase === 'plan' && n.options.length > 0 && n.kind !== 'set' && n.kind !== 'own' && (
              <select
                aria-label={n.label}
                value={
                  n.options.find((x: string) =>
                    n.kind === 'person' && ['أنا', 'شريكي'].includes(x)
                      ? v === s.pair[x === 'أنا' ? side : 1 - side]
                      : n.kind === 'side'
                        ? v === ((x === 'على يميني' ? 1 : 0) ^ side ? 'R' : 'L')
                        : v === x,
                  ) || ''
                }
                onChange={(e) => send('note', { key: n.key, v: e.target.value,rev:s.revisions?.[n.key]||0 })}
              >
                <option disabled value="">
                  نقترح
                </option>
                {n.options.map((x: string) => (
                  <option key={x} value={x}>
                    {x === 'شريكي' ? names[1 - side] : x}
                  </option>
                ))}
              </select>
            )}
          </div>
        )
      })}
    </details>
  )
}
function Answer({ q, go, partner }: { q: Q; go: (x: string) => void; partner: string }) {
  const [picked, P] = useState<string[]>([])
  return (
    <>
      {q.kind === 'open' ? (
        <Entry label="إجابتك للمناقشة" send={go} />
      ) : (
        <>
          {q.kind === 'set' && <p>اختر اثنين ثم اعتمد</p>}
          <div className="options">
            {q.options.map((x) => (
              <button
                className="answer"
                key={x}
                aria-pressed={picked.includes(x)}
                onClick={() =>
                  q.kind !== 'set'
                    ? go(x)
                    : P(picked.includes(x) ? picked.filter((t) => t !== x) : [...picked.slice(-1), x])
                }
              >
                {x === 'شريكي' ? partner : x}
              </button>
            ))}
          </div>
          {q.kind === 'set' && (
            <button
              className="primary full"
              disabled={picked.length !== 2}
              onClick={() => go(picked.join('|'))}
            >
              اعتماد
            </button>
          )}
        </>
      )}
      <div className="line small">
        {unknown.map((x) => (
          <button key={x} onClick={() => go(x)}>
            {x}
          </button>
        ))}
      </div>
    </>
  )
}

function Evidence({ s, invest, send, display }: any) {
  const [id, D] = useState(-1),
    [zoom, Z] = useState(1),
    [turn, R] = useState(0),
    [which, Q] = useState(0)
  const e = s.clues.find((c: any) => c.n === id),
    h = s.history[which]
  useEffect(() => {
    if (['ask', 'vote', 'jury', 'end'].includes(s.phase)) D(-1)
  }, [s.step])
  return (
    <>
      <h3>
        سبورة الأدلة　<small>{s.clues.length} قرائن</small>
      </h3>
      {invest && ['ask', 'reveal', 'defend'].includes(s.phase) && s.pinned === undefined && (
        <small>ثبّت أقوى قرينة واحدة فقط. دقّق في وقت القراءة.</small>
      )}
      <div className="board">
        {s.clues.map((c: any) => (
          <button
            key={c.n}
            onClick={() => {
              D(c.n)
              Z(1)
              R(0)
              fx(4, true)
            }}
          >
            {c.pic >= 0 ? <Art n={c.pic} kind="scene" /> : <I g={c.n >= 4 ? 'lens' : 'folder'} />}
            <b>{c.source}</b>
            <small>
              <bdi>{c.t}</bdi>
              {s.pins.includes(c.n) ? ' · مثبّت' : ''}
            </small>
          </button>
        ))}
      </div>
      {e && (
        <Modal close={() => D(-1)}>
          <h2>{e.source}</h2>
          <div className="zoom">
            <div style={{ transform: 'scale(' + zoom + ') rotate(' + turn + 'deg)' }}>
              {e.pic >= 0 ? (
                <Art n={e.pic} kind="scene" />
              ) : (
                <div className="paper">
                  <b>{e.place}</b>
                  <p>{e.text}</p>
                </div>
              )}
            </div>
            <time>{e.t}</time>
          </div>
          <div className="line">
            <button onClick={() => Z(Math.min(2.4, zoom + 0.35))}>تكبير</button>
            <button onClick={() => Z(Math.max(0.65, zoom - 0.35))}>تصغير</button>
            <button onClick={() => R(turn + 90)}>تدوير</button>
          </div>
          <h3>
            {e.place} · {e.reliability}
          </h3>
          <p>{e.text}</p>
          {s.canShow && [4, 5].includes(id) && (
            <button onClick={() => send('show', id)}>اعرض القراءة للجميع</button>
          )}
          {s.explain && <div className="paper">{s.explain[e.n]}</div>}
          {invest && ['ask', 'reveal', 'defend'].includes(s.phase) && s.pinned === undefined && (
            <button className="primary full" onClick={() => send('pin', id)}>
              ثبّت هذه القرينة
            </button>
          )}
          {h && (
            <>
              <select value={which} onChange={(v) => Q(+v.target.value)}>
                {s.history.map((r: any, i: number) => (
                  <option key={i} value={i}>
                    {r.q.text}
                  </option>
                ))}
              </select>
              <p>{h.answers.map(display).join(' · ')}</p>
              {invest && s.phase === 'defend' && (
                <button onClick={() => send('askWhy', which)}>اطلب تفسير القول</button>
              )}
            </>
          )}
        </Modal>
      )}
    </>
  )
}
function Defense({ s, invest, suspect, send, person, display }: any) {
  const [ref, F] = useState(-1),
    [kind, K] = useState(0)
  const types = ['دفاع فردي', 'رواية مشتركة', 'اعتراض على شريكي']
  return (
    <>
      <h3>ناقشوا المحضر</h3>
      <div className="questionList">
        {s.history
          .map((h: any, i: number) => ({ ...h, i }))
          .sort((a: any, b: any) => Number(b.status === 'CONTRADICTION') - Number(a.status === 'CONTRADICTION'))
          .map((h: any) => (
            <div className="record" key={h.i}>
              <small className={h.status}>
                {h.i + 1} · {results[h.status as keyof typeof results]}
                {s.followups.includes(h.i) && <p>سؤال متابعة · أي قرينة تؤيّد كلامك هنا؟</p>}
                {s.requests.includes(h.i) ? ' · تفسير مطلوب' : ''}
              </small>
              <b>{h.q.text}</b>
              {h.answers.map((x: string, i: number) => (
                <div key={i}>
                  {person(s.pair[i]).name}　{display(x, i)} {x ? ' · ' + h.times[i] + ' ث' : ''}
                </div>
              ))}
              {invest && (
                <>
                  <button onClick={() => send('askWhy', h.i)}>اطلب تفسيرًا</button>
                  {s.follow === undefined && (
                    <button onClick={() => send('follow', h.i)}>استفسار عن الدليل</button>
                  )}
                  {s.flag === undefined && <button onClick={() => send('flag', h.i)}>أهم تناقض</button>}
                </>
              )}
              {suspect && (
                <button aria-pressed={ref === h.i} onClick={() => F(h.i)}>
                  ردّ على هذا السؤال
                </button>
              )}
            </div>
          ))}
      </div>
      {suspect && (
        <>
          <select value={kind} onChange={(e) => K(+e.target.value)}>
            {types.map((x, i) => (
              <option key={x} value={i}>
                {x}
              </option>
            ))}
          </select>
          <Entry
            label={ref < 0 ? 'دفاعك للمجلس' : 'رد على السؤال ' + (ref + 1)}
            send={(text) => send('defend', { ref, kind, text })}
            limit={150}
          />
        </>
      )}
      {s.defenses.map((d: any, i: number) => (
        <p className="paper" key={i}>
          {person(d.id).name} · {types[d.kind]} {d.ref >= 0 ? ' · س' + (d.ref + 1) : ''}
          <br />
          {d.text}
        </p>
      ))}
      {invest && (
        <div className="line small">
          {['اقتنعت', 'غير مقتنع', 'أبي دليل'].map((x, i) => (
            <button key={i} aria-pressed={s.rating === i} onClick={() => send('rate', i)}>
              {x}
            </button>
          ))}
        </div>
      )}
    </>
  )
}
function Share({ s, names, alert }: any) {
  const [qrOn, enable] = useState(false)
  async function save(w: number, h: number) {
    const el = document.createElement('canvas')
    el.width = w
    el.height = h
    const g = el.getContext('2d')!,
      art = new Image()
    art.src = asset + 'hero.webp'
    await art.decode()
    const horizontal = w > h,
      r = Math.min(w, h)
    g.fillStyle = '#071920'
    g.fillRect(0, 0, w, h)
    const size = horizontal ? h : Math.min(w, h * 0.51)
    g.drawImage(art, horizontal ? 0 : (w - size) / 2, 0, size, size)
    const gr = horizontal
      ? g.createLinearGradient(w * 0.23, 0, w * 0.56, 0)
      : g.createLinearGradient(0, size * 0.57, 0, size)
    gr.addColorStop(0, '#07192000')
    gr.addColorStop(1, '#071920')
    g.fillStyle = gr
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#f3bc65'
    g.lineWidth = 4
    g.strokeRect(24, 24, w - 48, h - 48)
    g.textAlign = 'center'
    g.direction = 'rtl'
    const answers = s.history,
      ok = answers.filter((q: any) => q.status === 'MATCH').length,
      contra = answers.filter((q: any) => q.status === 'CONTRADICTION').length
    ;[
      'وحّدوا أقوالكم',
      'قضية ' + s.case.id + ' · ' + s.case.title,
      names.join(' و '),
      s.team?'تطابق '+s.team.rate+'٪':s.cfg.mode===6?'تناقضات · '+contra:'تطابق ' + Math.round((ok * 100) / Math.max(1,answers.filter((h:any)=>['CONTRADICTION','MATCH','PARTIAL_MATCH'].includes(h.status)).length)) + '٪　·　' + contra + ' تناقضات',
      s.team?'تحدي أبو ناصر · '+s.team.rate+'٪':'حكم المجلس · ' + verdict(s.decision, names),
      'الحقيقة · ' + verdict(s.final.truth, names),
      'الصدارة · '+s.final.results.filter((x:any)=>x.points===s.final.results[0].points).map((x:any)=>s.members.find((p:any)=>p.id===x.id)?.name+' ('+x.role+')').join('، '),
      (s.final.results[0].rating?.fresh[0]||'ألعاب لمّة')+' · mujibalqahtani.github.io/lammah/stories/',
    ].forEach((t, i) => {
      g.font = i === 0 ? '96px Lalezar' : 'bold 43px Readex'
      g.fillStyle = i === 0 || i === 5 ? '#ffce78' : 'white'
      g.fillText(
        t,
        horizontal ? w * 0.74 : w * 0.5,
        horizontal ? 216 + i * 106 : size + 34 + (i * (h - size - 104)) / 7,
        horizontal ? w * 0.43 : w * 0.87,
      )
    })
    if (qrOn) {
      const qr = qrcode(0, 'M')
      qr.addData(location.origin + location.pathname)
      qr.make()
      const count = qr.getModuleCount(),
        unit = Math.floor(150 / (count + 6)),
        side = (count + 6) * unit
      const x = horizontal ? 50 : w - 48 - side,
        y = horizontal ? h - 52 - side : 48
      g.fillStyle = '#fff7e6'
      g.fillRect(x, y, side, side)
      g.fillStyle = '#061920'
      for (let i = 0; i < count; i++)
        for (let j = 0; j < count; j++)
          if (qr.isDark(i, j)) g.fillRect(x + unit * (3 + j), y + unit * (3 + i), unit, unit)
    }
    const a = document.createElement('a')
    a.download = 'lammah-' + s.case.id + '-' + w + 'x' + h + '.jpg'
    a.href = el.toDataURL('image/jpeg', 0.91)
    a.click()
    alert('بطاقة النتيجة جاهزة')
  }
  return (
    <details>
      <summary>حفظ بطاقة النتيجة بالأسماء</summary>
      <label className="row">
        <input type="checkbox" checked={qrOn} onChange={(e) => enable(e.target.checked)} />
        أضف رمز فتح اللعبة دون رقم الغرفة
      </label>
      <div className="line">
        {[
          [1080, 1920],
          [1080, 1080],
          [1920, 1080],
        ].map(([w, h], i) => (
          <button key={i} onClick={() => save(w, h)}>
            {['قصة', 'مربّع', 'شاشة'][i]}
          </button>
        ))}
      </div>
    </details>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
