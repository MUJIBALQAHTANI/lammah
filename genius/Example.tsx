import type { Word } from './catalog'

// Inflect only the two repeated classroom sentence frames. The dictionary
// stays in citation form for answers, spelling, review and the English clips.
const objects: Record<string, string> = {
  بطاطس: 'بعض البطاطس',
  طماطم: 'بعض الطماطم',
  سبانخ: 'بعض السبانخ',
  بازيلاء: 'بعض البازيلاء',
  بروكلي: 'بعض البروكلي',
  كوسا: 'بعض الكوسا',
  'فلفل حلو': 'فلفلًا حلوًا',
  'فلفل حار': 'فلفلًا حارًّا',
  'نمر مخطط': 'نمرًا مخطّطًا',
  'نمر مرقّط': 'نمرًا مرقّطًا',
  'حمار وحشي': 'حمارًا وحشيًّا',
  قط: 'قطًّا',
  دب: 'دبًّا',
  باندا: 'دبّ باندا',
  أفعى: 'أفعًى',
  'فرخ بط': 'فرخ بطّ',
  'وحيد القرن': 'وحيد القرن',
  'أصابع القدم': 'أصابع القدم',
  أصدقاء: 'أصدقاء',
  توأمان: 'توأمَين',
  'عمّ أو خال': 'عمًّا أو خالًا',
  'ابن أو بنت العمّ أو الخال أو العمّة أو الخالة':
    'أحد أقاربي من أبناء الأعمام أو العمّات أو الأخوال أو الخالات',
  كرسي: 'كرسيًّا',
  'حوض استحمام': 'حوض استحمام',
  'قلم حبر': 'قلم حبر',
  'قلم رصاص': 'قلم رصاص',
  'قلم شمع': 'قلم شمع',
  'دبّ لعبة': 'دبًّا من الدمى',
  'فصل دراسي': 'فصلًا دراسيًّا',
  'قارب شراعي': 'قاربًا شراعيًّا',
  'لوح تزلّج': 'لوح تزلّج',
  'قميص قصير الأكمام': 'قميصًا قصير الأكمام',
  حذاء: 'حذاءً',
  'حذاء طويل': 'حذاءً طويلًا',
  جوارب: 'جوارب',
  قفّازات: 'قفّازاتٍ',
  'سروال قصير': 'سروالًا قصيرًا',
  'زيّ موحّد': 'زيًّا موحّدًا',
  بيضاوي: 'شكلًا بيضاويًّا',
  فم: 'فمًا',
  بط: 'بطًّا',
  أم: 'أمًّا',
  أخ: 'أخًا',
  أب: 'أبًا',
  يد: 'يدًا',
}
const foods: Record<string, string> = {
  تفاحة: 'التفاح',
  موزة: 'الموز',
  برتقالة: 'البرتقال',
  بيضة: 'البيض',
  كعكة: 'الكعك',
  'قطعة بسكويت': 'البسكويت',
  شطيرة: 'الشطائر',
  'جوز الهند': 'جوز الهند',
  'توت أزرق': 'التوت الأزرق',
  'توت العليق': 'توت العليق',
  'ليمون أخضر': 'الليمون الأخضر',
}
export function translation(w: Word) {
  if (w.meaning === 'أحبّ ' + w.ar + '.') return 'أحبّ ' + (foods[w.ar] ?? 'ال' + w.ar) + '.'
  if (w.meaning === 'أستطيع أن أرى ' + w.ar + '.') {
    const obj = objects[w.ar] ?? (w.ar.includes(' ') || /[ةىاء]$/u.test(w.ar) ? w.ar : w.ar + 'ًا')
    return 'أستطيع أن أرى ' + obj + '.'
  }
  return w.meaning
}
export function Example({ word: w }: { word: Word }) {
  const text = w.example,
    lower = text.toLowerCase(),
    keyword = w.en.toLowerCase()
  // Highlight the whole inflected word, never a fragment such as "he" inside "the".
  const alternatives = [keyword, keyword + 's', keyword + 'es']
  if (keyword.endsWith('y')) alternatives.push(keyword.slice(0, -1) + 'ies')
  const tokens = [...lower.matchAll(/[a-z]+(?:['-][a-z]+)*/g)]
  const hit = tokens.reverse().find((m) => alternatives.includes(m[0]))
  const start = keyword.includes(' ') ? lower.lastIndexOf(keyword) : (hit?.index ?? -1)
  const end = start + (keyword.includes(' ') ? keyword.length : (hit?.[0].length ?? 0))
  return (
    <>
      <bdi dir="ltr">
        {start < 0 ? (
          text
        ) : (
          <>
            {text.slice(0, start)}
            <mark>{text.slice(start, end)}</mark>
            {text.slice(end)}
          </>
        )}
      </bdi>
      <small>{translation(w)}</small>
    </>
  )
}
