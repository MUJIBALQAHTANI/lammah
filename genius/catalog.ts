// Stable concept keys, separate from display order and localization.
export const titles =
  'الألوان|الفواكه|الخضراوات|الحروف|الأرقام|الحيوانات|جسمي|عائلتي وأصدقائي|المنزل|المدرسة|الطعام والشراب|المواصلات|الملابس|الأشكال|الطبيعة والفضاء|المهن|الأفعال|المشاعر|المتضادات|الأيام والفصول|المحادثات|أدوات السؤال|الكلمات المصورة|الاستماع|التوصيل|اكتشف المختلف|الذاكرة|أكمل الكلمة|تكوين الجمل|التحدّي الشامل'.split(
    '|',
  )
export const levels = ['المستكشف الصغير', 'البطل الصغير', 'العبقري', 'ملك العباقرة']
export const modes = [
  'سباق السرعة',
  'تحدّي الوقت',
  'تحدّي الدقّة',
  'تحدّي الذاكرة',
  'التحدّي المختلط',
  'تدريب حر',
  'كأس العباقرة',
]
const sheets = [
  'apple تفاحة|banana موزة|orange برتقالة|mango مانجو|strawberry فراولة|watermelon بطيخ|grapes عنب|pineapple أناناس|peach خوخ|pear كمثرى|lemon ليمون|cherry كرز|kiwi كيوي|coconut جوز_الهند|pomegranate رمّان|dates تمر|fig تين|avocado أفوكادو|blueberries توت_أزرق|raspberries توت_العليق|melon شمّام|papaya بابايا|plum برقوق|apricot مشمش|lime ليمون_أخضر',
  'carrot جزرة|potato بطاطس|tomato طماطم|cucumber خيار|onion بصل|garlic ثوم|lettuce خس|corn ذرة|peas بازيلاء|pepper فلفل_حلو|broccoli بروكلي|pumpkin يقطين|eggplant باذنجان|cabbage ملفوف|mushroom فطر|cauliflower قرنبيط|radish فجل|zucchini كوسا|spinach سبانخ|beetroot شمندر|olives زيتون|celery كرفس|ginger زنجبيل|sweet_potato بطاطا_حلوة|chili_pepper فلفل_حار',
  'cat قط|dog كلب|lion أسد|tiger نمر_مخطط|elephant فيل|monkey قرد|rabbit أرنب|horse حصان|cow بقرة|sheep خروف|goat ماعز|camel جمل|giraffe زرافة|zebra حمار_وحشي|bear دب|panda باندا|fox ثعلب|wolf ذئب|deer غزال|kangaroo كنغر|duck بطة|chicken دجاجة|bird عصفور|owl بومة|eagle عقاب',
  'fish سمكة|dolphin دلفين|shark قرش|whale حوت|turtle سلحفاة|snake أفعى|frog ضفدع|butterfly فراشة|bee نحلة|ant نملة|penguin بطريق|crocodile تمساح|octopus أخطبوط|crab سلطعون|mouse فأر|donkey حمار|duckling فرخ_بط|ladybug دعسوقة|snail حلزون|leopard نمر_مرقّط|rhinoceros وحيد_القرن|bat خفاش|squirrel سنجاب|seal فقمة|flamingo نحام',
  'head رأس|hair شعر|eye عين|ear أذن|nose أنف|mouth فم|teeth أسنان|tongue لسان|hand يد|finger إصبع|arm ذراع|leg ساق|foot قدم|shoulder كتف|knee ركبة|neck رقبة|back ظهر|face وجه|elbow مرفق|thumb إبهام|toes أصابع_القدم|heart قلب|brain دماغ|wrist معصم|ankle كاحل',
  'father أب|mother أم|brother أخ|sister أخت|baby رضيع|grandfather جدّ|grandmother جدّة|uncle عمّ_أو_خال|aunt عمّة_أو_خالة|cousin ابن_أو_بنت_العمّ_أو_الخال_أو_العمّة_أو_الخالة|family عائلة|king ملك|queen ملكة|prince أمير|princess أميرة|friends أصدقاء|twins توأمان|boy ولد|girl بنت|child طفل|stroller عربة_أطفال|robot روبوت|pirate قرصان|clown مهرّج|magician ساحر',
  'house منزل|door باب|window نافذة|bed سرير|chair كرسي|table طاولة|sofa أريكة|lamp مصباح|kitchen مطبخ|bathroom حمّام|bedroom غرفة_نوم|garden حديقة|television تلفاز|clock ساعة_حائط|mirror مرآة|cup كوب|spoon ملعقة|plate طبق|key مفتاح|refrigerator ثلّاجة|fork شوكة|pillow وسادة|carpet سجّادة|bathtub حوض_استحمام|brush فرشاة',
  'book كتاب|pen قلم_حبر|pencil قلم_رصاص|eraser ممحاة|ruler مسطرة|bag حقيبة|teacher معلّم|student طالب|classroom فصل_دراسي|desk مكتب|board سبّورة|paper ورق|notebook دفتر|scissors مقصّ|glue صمغ|computer حاسوب|crayon قلم_شمع|ink حبر|ball كرة|kite طائرة_ورقية|umbrella مظلّة|box صندوق|teddy_bear دبّ_لعبة|paintbrush فرشاة_رسم|X-ray أشعّة_سينية',
  'water ماء|milk حليب|juice عصير|bread خبز|rice أرز|egg بيضة|cheese جبن|chicken دجاج|meat لحم|fish سمك|pizza بيتزا|burger برغر|soup حساء|cake كعكة|chocolate شوكولاتة|ice_cream مثلجات|sandwich شطيرة|honey عسل|yogurt زبادي|pancakes فطائر|butter زبدة|cookie قطعة_بسكويت|salad سلطة|pasta معكرونة|popcorn فشار',
  'car سيارة|bus حافلة|train قطار|plane طائرة|boat قارب|ship سفينة|bicycle درّاجة_هوائية|motorcycle درّاجة_نارية|truck شاحنة|taxi سيارة_أجرة|ambulance سيارة_إسعاف|fire_truck سيارة_إطفاء|helicopter مروحية|rocket صاروخ|van حافلة_صغيرة|scooter سكوتر|tractor جرّار|submarine غوّاصة|hot_air_balloon منطاد|sailboat قارب_شراعي|skateboard لوح_تزلّج|traffic_light إشارة_مرور|wheel عجلة|road طريق|bridge جسر',
  'shirt قميص|T-shirt قميص_قصير_الأكمام|pants بنطال|dress فستان|shoes حذاء|socks جوارب|hat قبّعة|jacket سترة|coat معطف|gloves قفّازات|skirt تنّورة|scarf وشاح|shorts سروال_قصير|boots حذاء_طويل|cap قبّعة_بواقٍ|sweater كنزة|belt حزام|glasses نظّارة|watch ساعة_يد|ring خاتم|backpack حقيبة_ظهر|uniform زيّ_موحّد|sandals صندل|helmet خوذة|crown تاج',
  'sun شمس|moon قمر|star نجمة|sky سماء|cloud سحابة|rain مطر|snow ثلج|wind رياح|tree شجرة|flower زهرة|grass عشب|mountain جبل|sea بحر|river نهر|sand رمل|desert صحراء|hot حارّ|cold بارد|sunny مشمس|rainy ممطر|cloudy غائم|rainbow قوس_قزح|forest غابة|lake بحيرة|rock صخرة',
  'doctor طبيب|teacher معلّم|pilot طيّار|farmer مزارع|engineer مهندس|chef طاهٍ|police_officer شرطي|firefighter رجل_إطفاء|dentist طبيب_أسنان|nurse ممرّض|driver سائق|astronaut رائد_فضاء|artist فنّان|baker خبّاز|scientist عالم|photographer مصوّر|footballer لاعب_كرة_قدم|singer مغنٍّ|carpenter نجّار|mechanic ميكانيكي|fisherman صيّاد_سمك|postman ساعي_بريد|builder بنّاء|gardener بستاني|vet طبيب_بيطري',
  'run يركض|walk يمشي|jump يقفز|sit يجلس|stand يقف|eat يأكل|drink يشرب|sleep ينام|read يقرأ|write يكتب|play يلعب|swim يسبح|fly يطير|open يفتح|close يغلق|look ينظر|listen يستمع|smile يبتسم|laugh يضحك|clap يصفّق|dance يرقص|sing يغنّي|wash يغسل|draw يرسم|kick يركل',
  'throw يرمي|catch يمسك|happy سعيد|sad حزين|angry غاضب|scared خائف|excited متحمّس|tired متعب|hungry جائع|thirsty عطشان|surprised متفاجئ|sleepy نعسان|think يفكّر|wave يلوّح|shake_hands يصافح|ask يسأل|point يشير|give يعطي|apologize يعتذر|love يحبّ|approve يوافق|nod يومئ_برأسه|disagree يختلف_بالرأي|talk يتحدّث|say_goodbye يودّع',
  'morning صباح|afternoon بعد_الظهر|evening مساء|night ليل|spring ربيع|summer صيف|autumn خريف|winter شتاء|Earth الأرض|Mars المرّيخ|Saturn زحل|comet مذنّب|telescope تلسكوب|island جزيرة|waterfall شلّال|volcano بركان|lightning برق|snowflake ندفة_ثلج|sunflower دوّار_الشمس|rose وردة|leaf ورقة_شجر|branch غصن|seed بذرة|cactus صبّار|shell صدفة',
]
export const palette =
  'e62a38 1761ed 00994e ffde19 ff8412 8528c8 ff81c5 121123 ffffff 844928 86888c e9a617 bfc7d3 69cafa 14206e 9aec76'.split(
    ' ',
  )
export type Word = {
  id: string
  en: string
  ar: string
  art: string
  cat: number
  level: number
  say: string
  example: string
  meaning: string
  opposite?: string
}
export const words: Word[] = []
export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-$/, '')
const examplesById: Record<string, [string, string]> = {
  '2-garlic': ['I can smell garlic.', 'أشمّ رائحة الثوم.'],
  '2-lettuce': ['I like fresh lettuce.', 'أحبّ الخسّ الطازج.'],
  '2-celery': ['I can see celery.', 'أرى كرفسًا.'],
  '9-glue': ['I use glue at school.', 'أستخدم الصمغ في المدرسة.'],
  '10-ice-cream': ['I like ice cream.', 'أحبّ المثلجات.'],
  '10-pizza': ['I like pizza.', 'أحبّ البيتزا.'],
  '16-drink': ['I drink water.', 'أشرب الماء.'],
  '16-open': ['I can open the door.', 'أستطيع فتح الباب.'],
  '16-close': ['I close the window.', 'أغلق النافذة.'],
  '16-wash': ['I wash my hands.', 'أغسل يديّ.'],
  '16-kick': ['I can kick the ball.', 'أستطيع ركل الكرة.'],
  '16-throw': ['I can throw the ball.', 'أستطيع رمي الكرة.'],
  '16-catch': ['I can catch the ball.', 'أستطيع إمساك الكرة.'],
  '16-give': ['I give my friend a gift.', 'أعطي صديقي هدية.'],
  '16-fly': ['Birds can fly.', 'تستطيع الطيور الطيران.'],
  '16-love': ['I love my family.', 'أحبّ عائلتي.'],
  '16-listen': ['I listen to the teacher.', 'أستمع إلى المعلّم.'],
  '16-read': ['I can read a book.', 'أستطيع قراءة كتاب.'],
  '16-walk': ['I walk to school.', 'أمشي إلى المدرسة.'],
  '16-run': ['I can run fast.', 'أستطيع الركض بسرعة.'],
  '16-ask': ['I ask a question.', 'أطرح سؤالًا.'],
  '16-draw': ['I draw a star.', 'أرسم نجمة.'],
  '16-write': ['I write my name.', 'أكتب اسمي.'],
  '18-big': ['The elephant is big.', 'الفيل كبير.'],
  '18-small': ['The ant is small.', 'النملة صغيرة.'],
  '18-hot': ['The soup is hot.', 'الحساء ساخن.'],
  '18-cold': ['The milk is cold.', 'الحليب بارد.'],
  '18-fast': ['The train is fast.', 'القطار سريع.'],
  '18-slow': ['The snail is slow.', 'الحلزون بطيء.'],
  '18-tall': ['The giraffe is tall.', 'الزرافة طويلة.'],
  '18-short': ['The boy is short.', 'الولد قصير القامة.'],
  '18-happy': ['The boy is happy.', 'الولد سعيد.'],
  '18-sad': ['The girl is sad.', 'البنت حزينة.'],
  '18-open': ['The door is open.', 'الباب مفتوح.'],
  '18-closed': ['The door is closed.', 'الباب مغلق.'],
  '18-up': ['Look up at the sky.', 'انظر إلى السماء في الأعلى.'],
  '18-down': ['Look down at your feet.', 'انظر إلى قدميك في الأسفل.'],
  '18-in': ['The cat is in the box.', 'القط داخل الصندوق.'],
  '18-out': ['The cat jumps out of the box.', 'يقفز القط خارج الصندوق.'],
  '18-full': ['The basket is full.', 'السلة ممتلئة.'],
  '18-empty': ['The basket is empty.', 'السلة فارغة.'],
  '18-clean': ['My hands are clean.', 'يداي نظيفتان.'],
  '18-dirty': ['My shoes are dirty.', 'حذائي متسخ.'],
  '18-day': ['I play during the day.', 'ألعب في النهار.'],
  '18-night': ['I sleep at night.', 'أنام في الليل.'],
  '18-heavy': ['The box is heavy.', 'الصندوق ثقيل.'],
  '18-light': ['The feather is light.', 'الريشة خفيفة.'],
  '19-today': ['I play today.', 'ألعب اليوم.'],
  '19-yesterday': ['I played yesterday.', 'لعبت أمس.'],
  '19-tomorrow': ['I will play tomorrow.', 'سألعب غدًا.'],
  '19-summer': ['I swim in summer.', 'أسبح في الصيف.'],
  '19-winter': ['I wear a coat in winter.', 'ألبس معطفًا في الشتاء.'],
  '19-spring': ['Flowers grow in spring.', 'تنمو الأزهار في الربيع.'],
  '19-autumn': ['Leaves fall in autumn.', 'تتساقط الأوراق في الخريف.'],
  '14-earth': ['We live on Earth.', 'نعيش على الأرض.'],
  '14-sky': ['The sky is blue.', 'السماء زرقاء.'],
  '14-sun': ['The sun is bright.', 'الشمس ساطعة.'],
  '14-rainy': ['It is rainy today.', 'الجو ممطر اليوم.'],
  '14-cloudy': ['It is cloudy today.', 'الجو غائم اليوم.'],
  '14-sunny': ['It is sunny today.', 'الجو مشمس اليوم.'],
}

function add(cat: number, en: string, ar: string, art: string, level = 1, example = '', meaning = '') {
  const say = cat === 3 ? 'letter-' + en : slug(en)
  const id = cat + '-' + slug(en)
  if (!example) {
    const lower = en.toLowerCase()
    const plural =
      'grapes dates blueberries raspberries peas olives teeth toes friends twins scissors pancakes pants shoes socks gloves shorts boots glasses sandals'
        .split(' ')
        .includes(lower)
    const mass =
      'mango watermelon melon corn broccoli spinach ginger hair paper ink water milk juice bread rice cheese chicken meat fish soup cake chocolate ice cream honey yogurt butter salad pasta popcorn rain snow wind grass sand lightning'
        .split(' ')
        .includes(lower) && cat !== 5
    const n =
      (plural || mass
        ? ''
        : lower === 'x-ray' || (/^[aeiou]/.test(lower) && !['uniform', 'unicorn'].includes(lower))
          ? 'an '
          : 'a ') + (lower === 'x-ray' ? en : lower)
    ;[example, meaning] =
      cat === 16
        ? [
            'I can ' + lower + '.',
            'أستطيع أن ' +
              ((
                {
                  يركض: 'أركض',
                  يمشي: 'أمشي',
                  يقفز: 'أقفز',
                  يجلس: 'أجلس',
                  يقف: 'أقف',
                  يأكل: 'آكل',
                  يشرب: 'أشرب',
                  ينام: 'أنام',
                  يكتب: 'أكتب',
                  يقرأ: 'أقرأ',
                  يلعب: 'ألعب',
                  يسبح: 'أسبح',
                  يطير: 'أطير',
                  يفتح: 'أفتح',
                  يغلق: 'أغلق',
                  ينظر: 'أنظر',
                  يستمع: 'أستمع',
                  يبتسم: 'أبتسم',
                  يمسك: 'أمسك',
                  يعطي: 'أعطي',
                  يعتذر: 'أعتذر',
                  يحبّ: 'أحبّ',
                  يوافق: 'أوافق',
                  'يختلف بالرأي': 'أختلف بالرأي',
                  'يومئ برأسه': 'أومئ برأسي',
                } as Record<string, string>
              )[ar] || 'أ' + ar.slice(1)) +
              '.',
          ]
        : cat === 17
          ? ['I feel ' + lower + '.', 'أشعر بأنني ' + ar + '.']
          : cat === 0
            ? ['The ball is ' + lower + '.', 'لون الكرة ' + ar + '.']
            : cat === 4
              ? ['The number is ' + lower + '.', 'العدد هو ' + ar + '.']
              : cat === 15
                ? ['I am ' + n + '.', 'أنا ' + ar + '.']
                : cat === 18 || cat >= 19 || cat === 14
                  ? ['Say “' + en + '” with me.', 'ردّد معي كلمة «' + ar + '».']
                  : cat === 1 || cat === 10
                    ? [
                        'I like ' +
                          (mass || plural
                            ? lower
                            : lower === 'peach' || lower === 'sandwich'
                              ? lower + 'es'
                              : lower.endsWith('y') && !lower.endsWith('ey')
                                ? lower.slice(0, -1) + 'ies'
                                : lower + 's') +
                          '.',
                        'أحبّ ' + ar + '.',
                      ]
                    : ['I can see ' + n + '.', 'أستطيع أن أرى ' + ar + '.']
  }
  if (cat === 20) {
    example = en.replace('...', ' Omar.') + (en === 'My name is...' || en.endsWith('?') ? '' : '.')
    meaning = ar.replace('...', ' عمر.')
  }
  if (cat === 21) {
    const q = [
      'What is this?',
      'Where is my bag?',
      'Who is there?',
      'When do we play?',
      'Why are you happy?',
      'How are you?',
      'How many apples?',
      'What color is it?',
    ]
    const a = [
      'ما هذا؟',
      'أين حقيبتي؟',
      'مَن هناك؟',
      'متى نلعب؟',
      'لماذا أنت سعيد؟',
      'كيف حالك؟',
      'كم عدد التفاحات؟',
      'ما لونه؟',
    ]
    example = q[+art.slice(1)]
    meaning = a[+art.slice(1)]
  }
  if (cat === 3 && en === 'X') {
    example = 'X is for X-ray. Box ends in X.'
    meaning = 'يبدأ اسم الأشعة بحرف X وفي آخر كلمة صندوق نسمع كْس.'
  }
  if (examplesById[id]) [example, meaning] = examplesById[id]
  words.push({ cat, id, en, ar, art, level, example, meaning, say })
}
const pairs = (s: string) => s.split('|').map((pair) => pair.replaceAll('_', ' ').split('~'))
const decode = (s: string) => pairs(s.replaceAll(' ', '~'))
sheets.forEach((sheet, j) =>
  decode(sheet).forEach(([en, ar], i) => {
    const cat = [1, 2, 5, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, i >= 2 && i < 12 ? 17 : 16, i < 8 ? 19 : 14][
      j
    ]
    add(cat, en, ar, j + '-' + i, i < 9 ? 1 : i < 16 ? 2 : i < 21 ? 3 : 4)
  }),
)
function list(cat: number, s: string, type: string) {
  decode(s).forEach(([en, ar], i) => add(cat, en, ar, type + i, 1 + (Math.floor(i / 6) % 4)))
}
list(
  0,
  'red أحمر|blue أزرق|green أخضر|yellow أصفر|orange برتقالي|purple بنفسجي|pink وردي|black أسود|white أبيض|brown بني|gray رمادي|gold ذهبي|silver فضي|sky_blue سماوي|dark_blue أزرق_داكن|light_green أخضر_فاتح',
  'c',
)
list(
  13,
  'circle دائرة|square مربّع|triangle مثلّث|rectangle مستطيل|star نجمة|heart قلب|diamond معيّن|oval بيضاوي|cube مكعّب|sphere كرة_مجسّمة',
  's',
)
const examples =
  'apple ball cat dog elephant fish goat house ink juice kite lion moon nose orange panda queen rabbit sun tiger umbrella van water X-ray yellow zebra'.split(
    ' ',
  )
examples.forEach((word, i) => {
  const en = String.fromCharCode(65 + i)
  const w = words.find((w) => w.en === word)!
  add(3, en, 'حرف ' + en, 'l' + en, 1, en + ' is for ' + word + '.', en + ' مثل ' + w.ar + ' · ' + word)
})
export const letterWord = (w: Word) => words.find((a) => a.en === examples[w.en.charCodeAt(0) - 65])!
const small =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
    ' ',
  )
const tens = '- - twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
for (let i = 0; i <= 100; i++) {
  const en =
    i === 100 ? 'one hundred' : small[i] || tens[Math.floor(i / 10)] + (i % 10 ? '-' + small[i % 10] : '')
  add(4, en, String(i), 'n' + i, i <= 10 ? 1 : i <= 20 ? 2 : i <= 50 ? 3 : 4)
}
list(
  18,
  'big كبير|small صغير|hot حار|cold بارد|fast سريع|slow بطيء|tall طويل_القامة|short قصير_القامة|happy سعيد|sad حزين|open مفتوح|closed مغلق|up أعلى|down أسفل|in داخل|out خارج|full ممتلئ|empty فارغ|clean نظيف|dirty متّسخ|day نهار|night ليل|heavy ثقيل|light خفيف',
  'o',
)
const opposite = words.filter((w) => w.cat === 18)
opposite.forEach((w, i) => (w.opposite = opposite[i ^ 1].en))
list(
  19,
  'Sunday الأحد|Monday الإثنين|Tuesday الثلاثاء|Wednesday الأربعاء|Thursday الخميس|Friday الجمعة|Saturday السبت|January يناير|February فبراير|March مارس|April أبريل|May مايو|June يونيو|July يوليو|August أغسطس|September سبتمبر|October أكتوبر|November نوفمبر|December ديسمبر|today اليوم|tomorrow غدًا|yesterday أمس',
  'd',
)
list(
  20,
  "Hello مرحبًا|Good_morning صباح_الخير|Good_evening مساء_الخير|Good_night تصبح_على_خير|Thank_you شكرًا_لك|Please من_فضلك|Sorry آسف|How_are_you? كيف_حالك؟|I_am_fine أنا_بخير|What_is_your_name? ما_اسمك؟|My_name_is... اسمي...|Goodbye وداعًا|See_you أراك_لاحقًا|Yes نعم|No لا|I_love_you أحبّك|Well_done أحسنت|Let's_play هيّا_نلعب",
  'h',
)
list(21, 'What ماذا|Where أين|Who مَن|When متى|Why لماذا|How كيف|How_many كم_عدد|What_color ما_لون', 'q')
export const byId = new Map(words.map((w) => [w.id, w]))
export const byCat = titles.map((_, i) => words.filter((w) => w.cat === i))
export const artFor = [
  'c0',
  '0-0',
  '1-0',
  'lA',
  'n3',
  '2-2',
  '4-8',
  '5-10',
  '6-0',
  '7-0',
  '8-10',
  '9-13',
  '10-2',
  's4',
  '15-10',
  '12-11',
  '13-0',
  '14-2',
  'o12',
  '15-4',
  '14-13',
  '16-7',
  '16-12',
  '16-11',
  '16-10',
  '16-21',
  '16-13',
  '7-2',
  '16-9',
  '16-0',
]
export const speaking = (w: Word) => (w.cat === 3 ? 'Letter ' + w.en : w.en)
