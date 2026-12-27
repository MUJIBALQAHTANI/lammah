import { Example } from './Example'
import { useState, useEffect } from 'react'
import { words, byCat, titles, letterWord, type Word } from './catalog'
import { build, forms, mix, illustrated } from './questions'
import { review, mastered, badges, stages } from './stats'
import { teach, call, respond, hush, fx, replayWord, playLabel } from './audio'
import { Owl, Icon, Art, Board, Worlds } from './Board'
import { Difficulty } from './Cup'
import { levelName } from './challenges'
import { Mark } from './Marks'
const hints = [
  'أجب عن سؤال واحد إجابة صحيحة',
  'تصدّر السباق مع أصدقائك',
  'أجب عن ٥ أسئلة متتالية بلا خطأ',
  'أجب عن ١٠ أسئلة متتالية بلا خطأ',
  'تعلّم ٢٥ كلمة',
  'تعلّم ٥٠ كلمة',
  'تعلّم ١٠٠ كلمة',
  'أتقن كل الحروف',
  'أتقن كل الألوان',
  'أتقن كل الحيوانات',
  'أجب عن ٥ أسئلة استماع إجابة صحيحة',
  'طابق ٣ أزواج في الذاكرة',
  'أكمل جولة بخمس إجابات صحيحة أو أكثر دون خطأ',
  'أكمل اختبار درس',
  'تفوّق على ٣ منافسين في جولة واحدة',
]
export function Achievements({ stats: s, go }: any) {
  const [badge, setBadge] = useState<number | null>(null)
  const level = Math.min(7, Math.floor(s.stars / 25))
  return (
    <div className="panel achievements">
      <div className="panelTitle">
        <Owl pose={7} />
        <div>
          <h1>{stages[level]}</h1>
          <small>
            {level === 7
              ? 'وصلت إلى القمّة!'
              : 'باقي ' + (25 - (s.stars % 25)) + ' نجمة للوصول إلى ' + stages[level + 1]}
          </small>
        </div>
      </div>
      <div className="myResult">
        <div>
          <Mark name="star" />
          <b>{s.stars}</b>
          <small>نجوم</small>
        </div>
        <div>
          <b>{s.stars * 10}</b>
          <small>خبرة</small>
        </div>
        <div>
          <Mark name="trophy" />
          <b>{s.wins}</b>
          <small>كؤوس</small>
        </div>
      </div>
      <progress value={level === 7 ? 25 : s.stars % 25} max={25} />
      <p>
        {mastered(s).length} كلمة متقنة · {Object.keys(s.lessons).length} درس · أفضل نتيجة{' '}
        {Math.max(0, ...(Object.values(s.best) as number[]))}
      </p>
      <div className="cupMemory">
        <Mark name="trophy" size={30} />{' '}
        <span>
          كأس العباقرة<small>أكملت {s.cupPlays} بطولة</small>
        </span>{' '}
        <strong>
          أفضل رصيد <bdi dir="ltr">{s.cupBest} / 24</bdi>
        </strong>
      </div>
      <div className="cupMemory treasureMemory">
        <i className="relic medal" aria-hidden="true" />
        <span>
          كنوزي<small>خمسة مفاتيح تفتح صندوقًا</small>
        </span>
        <strong>{s.chests} صندوق</strong>
      </div>
      <h3>
        أوسمتي　
        <bdi dir="ltr">
          {s.badges.length} / {badges.length}
        </bdi>
      </h3>
      <p>اضغط على الوسام لمعرفة طريقة الحصول عليه</p>
      <div className="worlds badges">
        {badges.map((name, i) => (
          <button
            key={i}
            aria-expanded={badge === i}
            onClick={() => setBadge(badge === i ? null : i)}
            aria-label={
              name + (s.badges.includes(i) ? '، حصلت عليه' : '، مقفل') + (badge === i ? '، ' + hints[i] : '')
            }
            className={s.badges.includes(i) ? 'earned' : 'locked'}
          >
            <Icon n={[14, 0, 1, 19, 8, 22, 17, 4, 20, 18, 11, 13, 24, 9, 3][i]} />
            {name}
            {badge === i ? (
              <small>{hints[i]}</small>
            ) : s.badges.includes(i) ? (
              <Mark name="check" size={16} />
            ) : (
              <Mark name="lock" size={15} />
            )}
          </button>
        ))}
      </div>
      <button className="gold" onClick={() => go('learn')}>
        تعلّم معي
      </button>
    </div>
  )
}
export function Learn({ name, stats, log, initial, choose }: any) {
  const [cat, C] = useState(initial),
    [index, I] = useState(-1),
    [pool, P] = useState<Word[]>([]),
    [quiz, Q] = useState<any>(),
    [fb, F] = useState<any>(),
    [level, L] = useState(Math.min(3, Math.max(0, parseInt(localStorage.genLevel) || 0)))
  const group: Word[] =
    cat === -2
      ? review(stats)
      : cat === -3
        ? words.filter((w) => stats.favorite[w.id])
        : cat === -4
          ? words.filter((w) => stats.seen[w.id])
          : byCat[cat] || []
  const w = pool[index]
  const sections = Math.max(1, Math.ceil(group.length / 10))
  const lesson = (a: Word[], i: number) => {
    P(a)
    I(i)
    Q(null)
    F(null)
  }
  function visit(i: number) {
    if (i >= 22) {
      choose(i)
      return
    }
    C(i)
    I(-1)
    Q(null)
    hush()
    if (i >= 0) call('اختر بطاقة')
  }
  useEffect(() => {
    if (!w || quiz) return
    teach(w.say)
    log({ id: crypto.randomUUID(), word: w.id })
  }, [w, !!quiz])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [cat, index >= 0, !!quiz, quiz?.done])
  function question(a: Word[], i = 0, right = 0, l = level) {
    const target = a[i % a.length]
    let fs = forms(target).filter((f) => !['true', 'yes', 'sentence'].includes(f) && (f !== 'clue' || l >= 2))
    if (illustrated(target))
      fs = ['label', 'listen', 'match', ...(fs.includes('gap') ? ['gap', 'first'] : []), 'picture']
    if (l === 3 && forms(target).includes('clue')) fs = ['clue', 'english', 'hear']
    const step = (i + (stats.known[target.id] || 0) + (stats.tried?.[target.id] || 0)) % fs.length
    Q({ pool: a, i, right, l, id: crypto.randomUUID(), task: build(target, fs[step], l) })
    F(null)
  }
  function answer(pick: number[]) {
    const task = quiz.task
    const ok = pick.every((j, i) => task.key[i] === j)
    const f = {
      word: task.word.id,
      key: task.key,
      ok,
      pick,
      id: quiz.id,
      form: task.form,
      explain: task.explain,
    }
    F(f)
    log(f)
    respond({
      ok,
      key: task.word.say,
      name,
      streak: ok ? stats.streak + 1 : 0,
      mastered: stats.known[task.word.id] === 2,
      praise: true,
      free: true,
      explain: f.explain,
    })
  }
  function advance() {
    const right = quiz.right + Number(fb.ok)
    if (quiz.i === 4) {
      Q({ ...quiz, done: true, right })
      F(null)
      const lessonKey =
        cat >= 0
          ? quiz.pool
              .map((a: Word) => a.id)
              .sort()
              .join('+')
          : undefined
      if (lessonKey && quiz.pool.length <= 10 && quiz.pool.every((v: Word) => stats.seen[v.id]))
        log({ starLesson: lessonKey, id: 'lesson' + lessonKey })
      hush()
      call('أحسنت، أكملت التدريب')
      fx('win')
    } else question(quiz.pool, quiz.i + 1, right, Math.max(0, Math.min(3, quiz.l + (fb.ok ? 1 : -1))))
  }
  if (quiz)
    return (
      <div className="panel">
        <button
          className="minor"
          onClick={() => {
            Q(null)
            F(null)
          }}
        >
          رجوع للدرس
        </button>
        {quiz.done ? (
          <>
            <Owl pose={7} />
            <h1>أكملت التدريب!</h1>
            <p>أصبت في {quiz.right} من ٥</p>
            <button className="gold" onClick={() => visit(-1)}>
              اختر مغامرتك
            </button>
          </>
        ) : (
          <>
            <p>
              {levelName(quiz.l)} · <bdi dir="ltr">{quiz.i + 1} / 5</bdi>
            </p>
            <Board
              key={quiz.id}
              free
              card={quiz.task.card}
              feedback={fb}
              token={quiz.id}
              attempt={quiz.id}
              onPick={answer}
            />
            {fb ? (
              <div className="row">
                {!fb.ok && (
                  <button
                    onClick={() => {
                      Q({ ...quiz, id: crypto.randomUUID() })
                      F(null)
                    }}
                  >
                    أعيد المحاولة
                  </button>
                )}
                <button className="gold" onClick={advance}>
                  التالي
                </button>
              </div>
            ) : (
              <button onClick={() => replayWord(quiz.task.word.say, true)}>تلميح صوتي</button>
            )}
          </>
        )}
      </div>
    )
  if (w)
    return (
      <div className="panel study">
        <div className="studyHeader">
          <button
            className="minor"
            onClick={() => {
              hush()
              I(-1)
            }}
          >
            <Mark name="back" size={15} />
            كل البطاقات
          </button>
          <h3>{titles[w.cat]}</h3>
          <bdi dir="ltr">
            {index + 1} / {pool.length}
          </bdi>
        </div>
        <progress value={index + 1} max={pool.length} />
        <button
          className="poster"
          aria-label={playLabel('استمع إلى ' + w.en)}
          onClick={() => replayWord(w.say)}
        >
          <Art code={w.art} />
          {w.cat === 3 && <Art code={letterWord(w).art} />}
        </button>
        <h1 dir="ltr">
          {w.en}
          {w.cat === 3 ? ' · ' + w.en.toLowerCase() : ''}
        </h1>
        <h2>{w.ar}</h2>
        <button className="phrase" onClick={() => replayWord(w.id, false, true)}>
          <Mark name="sound" size={24} />
          <span>
            <Example word={w} />
          </span>
        </button>
        {w.cat === 3 && (
          <button onClick={() => replayWord(letterWord(w).say)}>اسمع الحرف في كلمة {letterWord(w).en}</button>
        )}
        {w.cat === 3 && w.en === 'X' && (
          <button onClick={() => replayWord('box')}>صوت كْس في نهاية Box</button>
        )}
        <div className="row">
          <button onClick={() => replayWord(w.say)}>
            <Mark name="sound" size={18} />
            {playLabel('اسمع مرة ثانية')}
          </button>
          <button onClick={() => replayWord(w.say, true)}>ببطء</button>
          <button
            aria-pressed={!!stats.favorite[w.id]}
            onClick={() => log({ id: crypto.randomUUID(), word: w.id, favorite: true })}
          >
            <Mark name="star" size={18} />
            {stats.favorite[w.id] ? 'مفضلة' : 'أضف'}
          </button>
        </div>
        <div className="row">
          <button disabled={!index} onClick={() => I(index - 1)}>
            السابق
          </button>
          <button
            className="gold"
            onClick={() => (index === pool.length - 1 ? question(mix(pool)) : I(index + 1))}
          >
            {index === pool.length - 1 ? 'اختبار الدرس' : 'التالي'}
          </button>
          <button onClick={() => question([w, ...mix(pool.filter((q) => q !== w))])}>جرّب بنفسك</button>
        </div>
      </div>
    )
  if (cat !== -1)
    return (
      <div className="panel">
        <button className="minor" onClick={() => visit(-1)}>
          <Mark name="back" size={15} />
          كل العوالم
        </button>
        <h1>
          {titles[cat] || ({ '-2': 'كلماتي التي أراجعها', '-3': 'المفضلة', '-4': 'ما تعلّمته' } as any)[cat]}
        </h1>
        {!group.length ? (
          <p>ما عندك بطاقات هنا الآن. اختر عالمًا جديدًا!</p>
        ) : (
          <>
            <button className="gold" onClick={() => question(cat === -2 ? group.slice(0, 5) : mix(group))}>
              اختبرني في هذه الكلمات
            </button>
            {Array.from({ length: sections }, (_, k) => {
              const part = group.slice(
                Math.floor((group.length * k) / sections),
                Math.floor((group.length * (k + 1)) / sections),
              )
              return (
                <section key={k}>
                  <button className="lessonTitle" onClick={() => lesson(part, 0)}>
                    درس {k + 1}　·　{part.filter((w) => stats.seen[w.id]).length} من {part.length}　◀
                  </button>
                  <div className="worlds">
                    {part.map((v, i) => (
                      <button key={v.id} onClick={() => lesson(part, i)}>
                        <span>
                          <Art code={v.art} />
                        </span>
                        <bdi dir="ltr">{v.en}</bdi>
                        {stats.seen[v.id] && <Mark name="check" size={14} />}
                        {cat === -2 && <small>{stats.due[v.id] <= Date.now() ? 'راجع الآن' : 'لاحقًا'}</small>}
                      </button>
                    ))}
                  </div>
                </section>
              )
            })}
          </>
        )}
      </div>
    )
  return (
    <div className="panel">
      <div className="panelTitle">
        <Owl pose={8} />
        <div>
          <h1>خريطة التعلّم</h1>
          <small>
            {Object.keys(stats.seen).length} كلمة تعلّمتها · {mastered(stats).length} كلمة أتقنتها
          </small>
        </div>
      </div>
      <div className="row">
        <button onClick={() => visit(-2)}>كلماتي التي أراجعها · {review(stats).length}</button>
        <button onClick={() => visit(-3)}>★ المفضلة</button>
      </div>
      <button className="gold" onClick={() => visit(-4)}>
        اختبرني في الكلمات التي تعلّمتها
      </button>
      <Difficulty
        level={level}
        select={(v) => {
          L(v)
          localStorage.genLevel = String(v)
        }}
      />
      <Worlds stats={stats} select={visit} />
    </div>
  )
}
