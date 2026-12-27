// Stable rules for the cup. Servers and clients agree on these numbers; only the server awards points.
export const CUP = 6
export const perStage = 4
export const cupSize = perStage * 3
export const cupMax = perStage * (1 + 2 + 3)
export const stageAt = (index: number) => Math.min(2, Math.floor(index / perStage))
export const cupConfig = { mode: CUP, cat: 29, count: cupSize, level: 0, seconds: 120 }
export const cupTimes = [90, 120, 180]
export const difficulty = ['سهل', 'متوسط', 'صعب', 'خبير']
export const stageReward = ['نقطة', 'نقطتان', '٣ نقاط']
export const descriptions = [
  'صورتان أو كلمتان',
  '٣ خيارات وتدريب على السمع',
  '٤ خيارات وفهم المعنى',
  'مفردات أدقّ وأسئلة سياق',
]
export const levelName = (i: number) => difficulty[i] ?? difficulty[0]
