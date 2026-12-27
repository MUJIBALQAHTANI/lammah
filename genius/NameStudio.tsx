import { useState, useEffect } from 'react'
import { demo, nameStatus, hush, prefs, hasLocalArabic } from './audio'
import {
  bank,
  getReading,
  storeReading,
  validSpelling,
  resolveName,
  vowels,
  spellingParts,
  vocalise,
} from './names'
import { Mark } from './Marks'
import { Owl } from './Board'

export function NameStudio({ name, done }: { name: string; done: (msg: string) => void }) {
  const [spelling, set] = useState(() => getReading(name))
  const [at, focusLetter] = useState(0)
  const [error, fail] = useState(false)
  const [, update] = useState(0)
  useEffect(() => {
    const refresh = () => update((n) => n + 1)
    window.speechSynthesis?.addEventListener?.('voiceschanged', refresh)
    return () => window.speechSynthesis?.removeEventListener?.('voiceschanged', refresh)
  }, [])
  const input = spelling.trim(),
    valid = !input || validSpelling(input)
  const { entry, text } = resolveName(name, input)
  const parts = spellingParts(input || text)
  const active = parts[at] && /^[ء-ي]/u.test(parts[at]) ? at : parts.findIndex((p) => /^[ء-ي]/u.test(p))
  const source = nameStatus(name, input),
    missing = source === 'fallback'
  const play = (kind: 'nice' | 'win' | 'name' | 'up') => demo(name, kind, input)
  const edit = (v: string) => {
    hush()
    set(v)
    fail(false)
  }
  return (
    <div className="nameStudio">
      <div className="mySpeaker">
        <Owl pose={2} />
        <div>
          <h2>كيف أناديك؟</h2>
          <bdi dir="auto">{name}</bdi>
        </div>
      </div>
      <div className="pronunciation" role="status">
        {!valid ? (
          'اكتب الاسم بحروف وحركات فقط'
        ) : missing ? (
          'ما لقينا صوتًا محليًا مناسبًا. اختر نداءً من التسجيلات أو استمتع بتشجيع عام.'
        ) : (
          <>
            {entry ? 'بصوت البومة' : 'بصوت جهازك'}{' '}
            <strong>
              <bdi dir="auto">{text}</bdi>
            </strong>
          </>
        )}
      </div>
      <div className="voiceSamples">
        {(['name', 'nice', 'up', 'win'] as const).map((k, i) => (
          <button key={k} disabled={!valid || (missing && k === 'name')} onClick={() => play(k)}>
            <Mark name={(['phones', 'star', 'flag', 'trophy'] as const)[i]} size={20} />
            {['اسمع اسمي', 'شجّعني', 'الصدارة', 'الفوز'][i]}
          </button>
        ))}
      </div>
      {(prefs[0] || !prefs[2]) && <small>التجربة تشغّل صوت البومة</small>}
      <label>
        اسم النداء
        <select
          value={bank.find((x) => x.name === input)?.key || (input ? 'custom' : '')}
          onChange={(e) => {
            const value = bank.find((x) => x.key === e.target.value)?.name ?? ''
            edit(value)
            if (value && !prefs[0] && prefs[2]) demo(name, 'name', value)
          }}
        >
          <option value="">تلقائي حسب اسم اللاعب</option>
          {input && !bank.some((x) => x.name === input) && (
            <option value="custom" disabled>
              نطق مخصّص
            </option>
          )}
          {bank.map((b) => (
            <option key={b.key} value={b.key}>
              {b.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        أو اضبط النطق بالتشكيل
        <input
          aria-label="طريقة نطق اسمي"
          autoComplete="off"
          dir="auto"
          value={spelling}
          maxLength={32}
          placeholder="مثال  بَاسِل"
          onChange={(e) => edit(e.target.value)}
        />
      </label>
      {hasLocalArabic() && valid && active !== -1 && (
        <details className="harakat">
          <summary>شكّل اسمي باللمس</summary>
          <small>اختر حرفًا ثم حركته، وجرّب «اسمع اسمي»</small>
          <div>
            {parts.map((p, i) =>
              /^[ء-ي]/u.test(p) ? (
                <button
                  className="vowelLetter"
                  key={i}
                  aria-pressed={i === active}
                  onClick={() => focusLetter(i)}
                >
                  {p}
                </button>
              ) : (
                <span key={i}>{p}</span>
              ),
            )}
          </div>
          <div>
            {vowels.map((m, i) => (
              <button key={i} onClick={() => edit(vocalise(parts, active, m))}>
                <b>{m ? parts[active][0] + m : '×'}</b>
                {['فتحة', 'ضمة', 'كسرة', 'سكون', 'شدّة', 'مسح'][i]}
              </button>
            ))}
          </div>
        </details>
      )}
      <small>ينحفظ النداء على هذا الجهاز فقط. اسمك في السباق يبقى مثل ما هو.</small>
      {error && <p role="alert">تعذّر الحفظ على الجهاز</p>}
      <div className="row">
        <button onClick={() => edit('')}>تلقائي</button>
        <button
          disabled={!valid || (!!input && missing)}
          className="gold"
          onClick={() => {
            if (!storeReading(name, input)) return fail(true)
            done(input ? 'حفظنا نداءك' : 'رجعنا للنطق التلقائي')
          }}
        >
          حفظ النداء
        </button>
      </div>
    </div>
  )
}
