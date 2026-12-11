import { describe, it, expect } from "vitest"
import { buildQuizQuestions, buildTypingQuestions, buildClozeSentence } from "./quiz"
import type { Word } from "~/types/practice"

const words: Word[] = [
  { id: 1, categoryId: 1, term: "apple", ipa: null, definitionEN: "a fruit", definitionCN: "蘋果", partOfSpeech: "n.", examples: [] },
  { id: 2, categoryId: 1, term: "banana", ipa: null, definitionEN: "a fruit", definitionCN: "香蕉", partOfSpeech: "n.", examples: [] },
  { id: 3, categoryId: 1, term: "cherry", ipa: null, definitionEN: "a fruit", definitionCN: "櫻桃", partOfSpeech: "n.", examples: [] },
  { id: 4, categoryId: 1, term: "date", ipa: null, definitionEN: "a fruit", definitionCN: "椰棗", partOfSpeech: "n.", examples: [] },
  { id: 5, categoryId: 1, term: "elderberry", ipa: null, definitionEN: "a fruit", definitionCN: "接骨木莓", partOfSpeech: "n.", examples: [] }
]

describe("buildQuizQuestions", () => {
  it("每一題的選項數量都是 4 個", () => {
    const questions = buildQuizQuestions(words, "sentenceToEn")
    questions.forEach((q) => {
      expect(q.options).toHaveLength(4)
    })
  })

  it("正確答案一定存在於選項裡", () => {
    const questions = buildQuizQuestions(words, "sentenceToEn")
    questions.forEach((q) => {
      const ids = q.options.map((o) => o.word.id)
      expect(ids).toContain(q.word.id)
    })
  })

  it("遵守 count 參數的限制", () => {
    const questions = buildQuizQuestions(words, "sentenceToEn", 3)
    expect(questions).toHaveLength(3)
  })

  it("sentenceToEn 的選項是單字本身(term),不是中文定義", () => {
    const questions = buildQuizQuestions(words, "sentenceToEn")
    questions.forEach((q) => {
      q.options.forEach((o) => {
        expect(o.text).toBe(o.word.term)
      })
    })
  })

  it("enToCn 題目是英文單字,選項是中文定義", () => {
    const questions = buildQuizQuestions(words, "enToCn")
    questions.forEach((q) => {
      expect(q.prompt).toBe(q.word.term)
      q.options.forEach((o) => {
        expect(o.text).toBe(o.word.definitionCN)
      })
    })
  })
})

describe("buildClozeSentence", () => {
  it("把例句裡的單字本身挖空成 ____", () => {
    const word: Word = { ...words[0]!, examples: ["I ate an apple today."] }
    expect(buildClozeSentence(word)).toBe("I ate an ____ today.")
  })

  it("不分大小寫都能挖空", () => {
    const word: Word = { ...words[0]!, examples: ["Apple is my favorite fruit."] }
    expect(buildClozeSentence(word)).toBe("____ is my favorite fruit.")
  })

  it("單字的變化型(例如 recruiting)也會整個一起挖空", () => {
    const word: Word = { ...words[0]!, term: "recruit", examples: ["The HR department is currently recruiting experienced engineers."] }
    expect(buildClozeSentence(word)).toBe("The HR department is currently ____ experienced engineers.")
  })

  it("沒有例句時退回純粹的 ____", () => {
    const word: Word = { ...words[0]!, examples: [] }
    expect(buildClozeSentence(word)).toBe("____")
  })
})

describe("buildTypingQuestions", () => {
  it("提示字(prompt)正確對應到中文定義(definitionCN)", () => {
    const questions = buildTypingQuestions(words)
    questions.forEach((q) => {
      expect(q.prompt).toBe(q.word.definitionCN)
    })
  })

  it("遵守 count 參數的限制", () => {
    const questions = buildTypingQuestions(words, 2)
    expect(questions).toHaveLength(2) // == expect(q.options.length).toBe(4)
  })
})

// describe("分組標籤") => 多取名跟被測試fn名稱相同
// it("測試案例描述字串")
