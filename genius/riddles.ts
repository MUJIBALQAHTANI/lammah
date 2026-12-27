import { byCat, type Word } from './catalog'

// Each clue has exactly one answer amongst four related words. Keep the pool
// explicit: adding new words to the dictionary must not make a riddle ambiguous.
const groups: [number, string[], string[]][] = [
  [
    5,
    ['octopus', 'dolphin', 'whale', 'shark'],
    [
      'I have eight arms and can squirt ink.',
      'I am a playful marine mammal with a beak. I click and whistle.',
      'A blue one is the largest animal on Earth.',
      'I am a fish with gills and rows of replaceable teeth.',
    ],
  ],
  [
    5,
    ['penguin', 'bat', 'eagle', 'flamingo'],
    [
      'I cannot fly, but I use my wings to swim.',
      'I am a flying mammal that often hangs upside down.',
      'I am a bird of prey with sharp talons and a hooked beak.',
      'I am a pink bird that often stands on one leg.',
    ],
  ],
  [
    5,
    ['leopard', 'zebra', 'camel', 'rhinoceros'],
    [
      'My coat has dark spots, and I carry my prey up trees.',
      'My black and white stripes help my herd recognise me.',
      'I store fat in my hump and can cross the desert.',
      'I have thick skin and a horn on my nose.',
    ],
  ],
  [
    14,
    ['island', 'waterfall', 'volcano', 'river'],
    [
      'I am a piece of land surrounded by water.',
      'I form where flowing water drops over a cliff.',
      'I can erupt and send lava down my slopes.',
      'I flow between two banks and may reach the sea.',
    ],
  ],
  [
    14,
    ['comet', 'telescope', 'Saturn', 'Mars'],
    [
      'I orbit the Sun and grow a tail when I get close.',
      'You look through me to see distant stars.',
      'I am the sixth planet from the Sun, known for my rings.',
      'Iron in my soil gives me the name Red Planet.',
    ],
  ],
  [
    15,
    ['vet', 'mechanic', 'carpenter', 'dentist'],
    [
      'I treat sick and injured animals.',
      'I repair engines and replace faulty brakes.',
      'I turn wood into furniture using saws and chisels.',
      'I examine teeth and fill cavities.',
    ],
  ],
  [
    15,
    ['pilot', 'photographer', 'scientist', 'astronaut'],
    [
      'I sit in a cockpit and fly passengers between cities.',
      'I adjust a lens and press the shutter to capture a moment.',
      'I test predictions by running experiments in a lab.',
      'I travel beyond the atmosphere in a spacecraft.',
    ],
  ],
  [
    11,
    ['submarine', 'helicopter', 'tractor', 'ambulance'],
    [
      'I travel deep beneath the surface of the sea.',
      'My spinning blades let me hover above the ground.',
      'I pull heavy equipment across farm fields.',
      'I carry patients to hospital in an emergency.',
    ],
  ],
  [
    6,
    ['wrist', 'ankle', 'elbow', 'knee'],
    [
      'I am the joint between the hand and forearm.',
      'I connect your foot to your leg.',
      'I bend in the middle of your arm.',
      'I bend between your thigh and lower leg.',
    ],
  ],
  [
    9,
    ['ruler', 'eraser', 'scissors', 'glue'],
    [
      'Use my straight edge to measure a line.',
      'Rub me over a pencil mark to remove it.',
      'My two blades cut paper when you move the handles.',
      'Spread me on two pieces of paper to stick them together.',
    ],
  ],
  [
    1,
    ['pomegranate', 'coconut', 'pineapple', 'avocado'],
    [
      'My thick red skin hides many juicy red seeds.',
      'My hard brown shell holds white flesh and water.',
      'I have spiky skin, a leafy crown and yellow flesh.',
      'I have creamy green flesh and one large stone.',
    ],
  ],
  [
    12,
    ['gloves', 'helmet', 'scarf', 'belt'],
    [
      'Pull these over your hands to keep your fingers warm.',
      'Wear this to protect your head when cycling.',
      'Wrap this around your neck on a chilly day.',
      'Fasten the buckle around your waist to hold up your pants.',
    ],
  ],
  [
    13,
    ['triangle', 'rectangle', 'cube', 'sphere'],
    [
      'I am flat and have exactly three straight sides.',
      'I am flat with four right angles and four sides.',
      'I have six square faces of equal size.',
      'Every point on my surface is the same distance from my centre.',
    ],
  ],
  [
    8,
    ['mirror', 'key', 'refrigerator', 'clock'],
    [
      'Stand in front of me to see your reflection.',
      'I fit into a lock and turn to open a door.',
      'I keep food cold so it stays fresh longer.',
      'My hands move all day to tell you the time.',
    ],
  ],
  [
    2,
    ['onion', 'garlic', 'corn', 'pumpkin'],
    [
      'I have layers and often make your eyes water when sliced.',
      'My bulb separates into cloves with a strong smell.',
      'My golden kernels grow in rows on a cob.',
      'I am a large orange squash with seeds inside.',
    ],
  ],
]
export const riddles = new Map<Word, { text: string; others: string[] }>()
for (const [cat, options, lines] of groups) {
  options.forEach((name, i) => {
    const w = byCat[cat].find((w) => w.en === name)
    if (!w || !lines[i] || riddles.has(w)) throw Error('Invalid clue ' + name)
    riddles.set(w, { text: lines[i], others: options.filter((v) => v !== name) })
  })
}
export const clueWords = Array.from(riddles.keys())
