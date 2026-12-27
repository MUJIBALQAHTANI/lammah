import { Mark } from './Marks'
import { levels } from './catalog'
import { cupMax, stageReward, difficulty, descriptions } from './challenges'
import { fx } from './audio'

export function Gem({ i }: { i: number }) {
  return <span className={'gem gem' + i} aria-hidden="true" />
}

export function Difficulty({ level, select }: { level: number; select?: (value: number) => void }) {
  return (
    <div className="difficulty">
      <div className="rankTitle">
        <strong>{select ? 'اختر الصعوبة' : 'مستوى الجولة'}</strong>
        <span>{levels[level]}</span>
      </div>
      <div className="ranks" role="group" aria-label="مستوى الصعوبة">
        {difficulty.map((label, i) => (
          <button
            key={i}
            type="button"
            disabled={!select}
            aria-pressed={i === level}
            aria-label={label}
            data-rank={i}
            onClick={() => {
              if (i !== level) {
                void fx('pick')
                select?.(i)
              }
            }}
          >
            <Gem i={i} />
            <b>{label}</b>
            {level === i && <Mark name="check" size={14} />}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Steps({ stage = -1, splits }: { stage?: number; splits?: number[] }) {
  return (
    <div className={'steps' + (stage >= 0 ? ' miniSteps' : '')} aria-label="مراحل الكأس">
      {stageReward.map((value, i) => (
        <div
          key={i}
          data-rank={i}
          aria-current={stage === i ? 'step' : undefined}
          className={i < stage ? 'doneStep' : ''}
        >
          <Gem i={i} />
          <span>
            {difficulty[i]}
            <small>
              {splits ? <bdi dir="ltr">{splits[i]} / 4</bdi> : stage >= 0 ? '×' + (i + 1) : value}
            </small>
          </span>
          {i < stage && <Mark name="check" size={14} />}
        </div>
      ))}
    </div>
  )
}

export function CupIntro({
  join,
  best,
  players,
}: {
  join: (i: number) => void
  best: number
  players: number
}) {
  return (
    <div className="cupIntro">
      <div className="cupCover">
        <h1>كأس العباقرة</h1>
        <strong>١٢ سؤالًا · ٣ مراحل</strong>
        <small>{best > 0 ? 'أفضل رصيد لك ' + best + ' من ' + cupMax : '٤ أسئلة في كل مرحلة'}</small>
      </div>
      <Steps />
      <p>كل ما صَعُب السؤال زادت نقاطه. اجمع أكبر رصيد من ٢٤ نقطة قبل انتهاء الوقت.</p>
      <button className="gold cupGroup" onClick={() => join(2)}>
        <Mark name="flag" size={26} />
        {players ? 'انضم لساحة الأصدقاء' : 'تحدَّ أصحابك'}
      </button>
      <button className="cupSolo" onClick={() => join(1)}>
        <Mark name="rocket" size={23} />
        العب بمفردك
      </button>
      {players > 0 && <small>في الساحة لاعبون الآن. القائد يختار نوع المسابقة.</small>}
    </div>
  )
}
export function difficultyNote(level: number, mode: number, cat: number) {
  if (mode === 3) return 3 + level + ' أزواج من البطاقات'
  if (cat === 28) return 'رتّب الكلمات لتكوين جملة'
  if (cat === 25) return 'اكتشف الصورة المختلفة'
  if (cat === 24) return Math.min(4, level + 2) + ' أزواج في كل سؤال'
  return descriptions[level]
}
