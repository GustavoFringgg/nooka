import type { Word, QuizOption, QuizQuestion, TypingQuestion } from "~/types/practice"

export type QuizDirection = "sentenceToEn" | "enToCn" | "cnToEn"

export function buildTypingQuestions(words: Word[], count?: number): TypingQuestion[] {
  const questions = words.map((word) => ({ word, prompt: word.definitionCN }))
  const shuffled = shuffle(questions)
  return count ? shuffled.slice(0, count) : shuffled
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

// 把例句裡的單字本身挖空成 ____,沒有例句或例句裡找不到這個字時,退回純粹的 "____"
export function buildClozeSentence(word: Word): string {
  const example = word.examples?.[0]
  if (!example) return "____"

  // 只匹配字根,右邊界放寬成 \w*,連 recruiting/recruited 這類變化型也一起挖空
  const pattern = new RegExp(`\\b${escapeRegExp(word.term)}\\w*`, "i")
  if (!pattern.test(example)) return example

  return example.replace(pattern, "____")
}

export function buildQuizQuestions(words: Word[], direction: QuizDirection, count?: number): QuizQuestion[] {
  const questions = words.map((word) => {
    const filtered = words.filter((w) => w.id !== word.id)
    const shuffledFiltered = shuffle(filtered)
    const distractors = shuffledFiltered.slice(0, 3)

    const combined = [word, ...distractors]
    const shuffledCombined = shuffle(combined)

    // sentenceToEn:看例句選英文;cnToEn:看中文選英文;enToCn:看英文選中文
    const options: QuizOption[] = shuffledCombined.map((w) => ({ text: direction === "enToCn" ? w.definitionCN : w.term, word: w }))
    const prompt = direction === "sentenceToEn" ? buildClozeSentence(word) : direction === "enToCn" ? word.term : word.definitionCN
    return { word, prompt, options }
  })

  const shuffledQuestions = shuffle(questions)
  return count ? shuffledQuestions.slice(0, count) : shuffledQuestions
}

export function shuffle<T>(array: T[]): T[] {
  const result = [...array]

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))

    const temp = result[i]
    result[i] = result[j]!
    result[j] = temp!
  }
  return result
}

// Math.random() ,回傳一個 0 到 1 之間的浮點數(不包含 1,包含 0)
// J 拿來當作陣列的隨機索引 只會有0-4
