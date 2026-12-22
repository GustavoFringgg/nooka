export interface Category {
  id: number
  name: string
  description: string | null
  color: string | null
  createdAt: string // C# 的 DateTime 序列化成 JSON 是 ISO 8601 格式的'字串'
  updatedAt: string
  wordCount: number // 這本書的單字數
}

export interface CategoryProgressSummaryResponse {
  categoryId: number
  categoryName: string
  familiar: number
  learning: number
  newWords: number
  dueToday: number
}

export interface Word {
  id: number
  categoryId: number
  term: string
  ipa: string | null
  definitionEN: string
  definitionCN: string
  partOfSpeech: string
  examples: string[]
}

export interface QuizOption {
  text: string // 選項顯示文字(依 direction 顯示英文或中文)
  word: Word // 這個選項背後對應的完整單字物件
}

export interface QuizQuestion {
  word: Word // 這一題的正解單字(完整物件,答對/答錯後都能拿來顯示例句、詞性)
  prompt: string // 題目顯示內容
  options: QuizOption[] // 4 個選項(已洗牌),每個選項都帶著自己的 word
}

export interface TypingQuestion {
  word: Word // 正解單字(完整物件)
  prompt: string // 題目顯示內容,= word.definitionCN
}

export type FlashcardLevel = 1 | 2 | 3 | 4 | 5

export interface FlashcardProgress {
  wordId: number
  level: FlashcardLevel | null // null = 還沒標記過(新字)
  isArchived: boolean // true = 已畢業/封存,不再出現在複習清單
  nextReviewAt: string | null // ISO 日期字串(yyyy-MM-dd),null = 不用複習(封存或還沒標記)
}

export interface ActivityStreak {
  currentStreak: number
  longestStreak: number
}

export interface ActivityRecentDay {
  date: string
  choice: number
  typing: number
}

export interface ActivityHeatmapDay {
  date: string
  count: number
}

export interface ActivitySummaryResponse {
  streak: ActivityStreak
  recent: ActivityRecentDay[]
  heatmap: ActivityHeatmapDay[]
}

export interface WeakestWordResponse {
  wordId: number
  term: string
  definitionCN: string
  ef: number
}
