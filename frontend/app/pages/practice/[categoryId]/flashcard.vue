<script setup lang="ts">
import type { Word } from "~/types/practice"
import { gsap } from "gsap"

// ========== 共用工具 ==========
type PartOfSpeech = "形容詞" | "副詞" | "動詞" | "名詞" | "代名詞" | "介系詞" | "連接詞" | "感嘆詞"

const posColors: Record<PartOfSpeech, { bg: string; text: string }> = {
  形容詞: { bg: "rgba(193,101,59,.16)", text: "#8f4128" },
  副詞: { bg: "rgba(60,90,68,.16)", text: "#2c433a" },
  動詞: { bg: "rgba(156,74,60,.16)", text: "#78392e" },
  名詞: { bg: "rgba(62,110,142,.16)", text: "#2d5670" },
  代名詞: { bg: "rgba(107,76,110,.16)", text: "#503a52" },
  介系詞: { bg: "rgba(138,122,62,.16)", text: "#6a5e2f" },
  連接詞: { bg: "rgba(47,110,107,.16)", text: "#235350" },
  感嘆詞: { bg: "rgba(161,63,94,.16)", text: "#7a2f47" }
}
const defaultPosColor = { bg: "rgba(120,120,120,.16)", text: "#555555" }

const posColor = (pos: string) => {
  return posColors[pos as PartOfSpeech] ?? defaultPosColor
}

// ========== 資料載入 ==========
const route = useRoute()
const categoryId = route.params.categoryId as string
const isLoggedIn = useIsLoggedIn()

const requestedMode = route.query.mode === "review" ? "review" : route.query.mode === "browse" ? "browse" : "new"
const mode = computed(() => (isLoggedIn.value ? requestedMode : "browse"))
const progress = useFlashcardProgress(categoryId)

const { data: words, pending, error } = await useFetch<Word[]>(useApiUrl(`/api/words/category/${categoryId}`))

const { data: sessionWords } = await useAsyncData(
  `flashcard-session-${categoryId}-${mode.value}`,
  async () => {
    if (!words.value) return []
    if (mode.value === "browse") return words.value
    await progress.loadProgressList()
    return mode.value === "review" ? progress.getDueWords(words.value) : progress.getNewWords(words.value)
  },
  { default: () => [] }
)

// ========== 練習 Session 狀態 ==========
const currentIndex = ref(0)
const currentWord = computed(() => sessionWords.value[currentIndex.value])
const currentLevel = computed(() => (currentWord.value ? (progress.getProgress(currentWord.value.id)?.level ?? 1) : 1))
const progressPercent = computed(() => (sessionWords.value.length ? ((currentIndex.value + 1) / sessionWords.value.length) * 100 : 0))

const advanceCard = () => {
  currentIndex.value++
}

const goPrev = () => {
  if (currentIndex.value > 0) currentIndex.value--
}

const goNext = () => {
  if (currentIndex.value < sessionWords.value.length - 1) currentIndex.value++
}

const isLastCard = computed(() => currentIndex.value === sessionWords.value.length - 1)

const { speak } = useSpeak()

// 例句不挖空,把單字(含 recruiting/recruited 這類變化型)切出來標紅
const exampleParts = computed(() => {
  const word = currentWord.value
  const example = word?.examples?.[0]
  if (!word || !example) return []
  const escaped = word.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  const match = new RegExp(`\\b${escaped}\\w*`, "i").exec(example)
  if (!match) return [{ text: example, highlight: false }]
  const end = match.index + match[0].length
  return [
    { text: example.slice(0, match.index), highlight: false },
    { text: match[0], highlight: true },
    { text: example.slice(end), highlight: false }
  ]
})

// ========== 翻牌動畫(沿用 cardTest.vue 的 GSAP 手法) ==========
const cardRef = ref<HTMLElement | null>(null)
const isFlipped = ref(false)

const flipCard = () => {
  isFlipped.value = !isFlipped.value
  gsap.to(cardRef.value, { rotateY: isFlipped.value ? 180 : 0, duration: 0.6 })
}

const resetFlip = () => {
  isFlipped.value = false
  if (cardRef.value) gsap.set(cardRef.value, { rotateY: 0 })
}

watch(currentWord, () => resetFlip())

// ========== 完成畫面動畫(蓋章效果 + 爆量) ==========
const completionRef = ref<HTMLElement | null>(null)
const showCompletionBurst = ref(false)

const playCompletionAnimation = () => {
  const root = completionRef.value
  if (!root) return

  showCompletionBurst.value = false

  const stamp = root.querySelector<HTMLElement>(".completion-stamp")
  const ring = root.querySelector<HTMLElement>(".completion-ring")
  const heading = root.querySelector<HTMLElement>(".completion-heading")
  const text = root.querySelector<HTMLElement>(".completion-text")
  const button = root.querySelector<HTMLElement>(".completion-button")

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    gsap.set([stamp, ring, heading, text, button], { clearProps: "all" })
    showCompletionBurst.value = true
    return
  }

  gsap
    .timeline()
    .fromTo(ring, { scale: 0.6, opacity: 0.5 }, { scale: 1.8, opacity: 0, duration: 0.6, ease: "power2.out" })
    .fromTo(
      stamp,
      { scale: 2.2, y: -50, opacity: 0, rotate: -20 },
      { scale: 1, y: 0, opacity: 1, rotate: -8, duration: 0.5, ease: "back.out(1.9)" },
      0
    )
    .call(() => (showCompletionBurst.value = true), undefined, 0.4)
    .fromTo(heading, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "power2.out" }, "-=0.15")
    .fromTo(text, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "power2.out" }, "-=0.25")
    .fromTo(button, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: "power2.out" }, "-=0.2")
}

watch(
  currentWord,
  (word) => {
    if (!word) {
      if (isLoggedIn.value) progress.submitBatch()
      nextTick(() => playCompletionAnimation())
    }
  },
  { immediate: true }
)

// ========== 標記操作(三選一 / 複習 / Lv5 滿級) ==========
const isLevel5ModalOpen = ref(false)

const markInitial = (choice: "unknown" | "familiar" | "mastered") => {
  if (!currentWord.value) return
  progress.markInitialLearning(currentWord.value.id, choice)
  advanceCard()
}

const handleReviewed = () => {
  if (!currentWord.value) return
  if (currentLevel.value === 5) {
    isLevel5ModalOpen.value = true
    return
  }
  progress.markReviewed(currentWord.value.id)
  advanceCard()
}

const resolveLevel5 = (action: "graduate" | "restart") => {
  if (!currentWord.value) return
  progress.resolveLevel5(currentWord.value.id, action)
  isLevel5ModalOpen.value = false
  advanceCard()
}
</script>

<template>
  <div class="min-h-screen bg-paper-bg font-body text-paper-fg pb-20" style="color-scheme: light">
    <AppNav />

    <p v-if="pending" class="text-center text-paper-muted py-24">載入中...</p>
    <p v-else-if="error" class="text-center text-paper-muted py-24">載入失敗...</p>

    <template v-else>
      <div v-if="currentWord" class="max-w-2xl mx-auto px-6 pt-8">
        <div class="mb-8">
          <div class="flex items-center justify-between mb-2 text-sm text-paper-muted">
            <span>第 {{ currentIndex + 1 }} / {{ sessionWords.length }} 張</span>
            <span class="text-paper-accent">
              {{ mode === "review" ? "複習" : mode === "browse" ? "瀏覽單字" : "學習新單字" }}
            </span>
          </div>
          <div class="h-1.5 rounded-full bg-paper-fg/10 overflow-hidden">
            <div class="h-full rounded-full bg-paper-primary transition-[width] duration-500 ease-out" :style="{ width: `${progressPercent}%` }" />
          </div>
        </div>

        <div style="perspective: 1400px" class="mb-8" @click="flipCard">
          <div ref="cardRef" style="position: relative; width: 100%; height: 320px; transform-style: preserve-3d; cursor: pointer">
            <div
              class="rounded-3xl bg-paper-bg-alt border-2 border-paper-fg/25 shadow-[0_18px_40px_-20px_rgba(43,42,37,0.3)] flex flex-col items-center justify-center gap-2 px-8 text-center"
              style="position: absolute; inset: 0; backface-visibility: hidden"
            >
              <div class="flex items-center gap-2">
                <div class="font-display text-5xl text-paper-fg">{{ currentWord.term }}</div>
                <button
                  type="button"
                  class="w-10 h-10 rounded-full flex items-center justify-center text-paper-muted cursor-pointer transition-colors duration-150 hover:bg-paper-fg/8 hover:text-paper-primary"
                  aria-label="發音"
                  @click.stop="speak(currentWord.term)"
                >
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M3 9v6h4l5 5V4L7 9H3z" />
                    <path d="M16.5 12c0-1.77-.77-3.29-2-4.24v8.48c1.23-.95 2-2.47 2-4.24z" opacity=".7" />
                  </svg>
                </button>
              </div>
              <div class="text-paper-muted text-sm" style="font-family: ui-monospace, &quot;SF Mono&quot;, monospace">
                /{{ currentWord.ipa ?? "" }}/
              </div>
              <span
                class="text-[11px] px-1.5 py-0.5 rounded-full mt-2"
                :style="{
                  color: posColor(currentWord.partOfSpeech).text,
                  background: posColor(currentWord.partOfSpeech).bg
                }"
              >
                {{ currentWord.partOfSpeech }}
              </span>
            </div>

            <div
              class="rounded-3xl bg-paper-primary/10 flex flex-col items-center justify-center gap-3 px-3 text-center"
              style="position: absolute; inset: 0; backface-visibility: hidden; transform: rotateY(180deg)"
            >
              <div class="font-display text-3xl text-paper-primary">{{ currentWord.definitionCN }}</div>
              <div class="text-sm text-paper-fg max-w-sm">{{ currentWord.definitionEN }}</div>
              <div v-if="currentWord.examples?.length" class="text-base text-paper-fg italic leading-relaxed">
                "<template v-for="(part, i) in exampleParts" :key="i"
                  ><span v-if="part.highlight" class="text-red-600 font-semibold not-italic">{{ part.text }}</span
                  ><template v-else>{{ part.text }}</template></template
                >"
              </div>
            </div>
          </div>
        </div>

        <div v-if="mode === 'new'" class="grid grid-cols-3 gap-3">
          <button
            type="button"
            class="rounded-2xl border-2 border-paper-fg text-paper-fg h-18 flex flex-col items-center justify-center gap-1.5 text-[13.5px] cursor-pointer transition-all duration-150 hover:bg-paper-fg/10 hover:ring-4 hover:ring-paper-fg/15 active:scale-95 active:bg-paper-fg/20"
            @click="markInitial('unknown')"
          >
            不認識
          </button>
          <button
            type="button"
            class="rounded-2xl border-2 border-paper-primary text-paper-primary h-18 flex flex-col items-center justify-center gap-1.5 text-[13.5px] cursor-pointer transition-all duration-150 hover:bg-paper-primary/10 hover:ring-4 hover:ring-paper-primary/15 active:scale-95 active:bg-paper-primary/20"
            @click="markInitial('familiar')"
          >
            認識但不熟
          </button>
          <button
            type="button"
            class="rounded-2xl border-2 border-paper-accent text-paper-accent h-18 flex flex-col items-center justify-center gap-1.5 text-[13.5px] cursor-pointer transition-all duration-150 hover:bg-paper-accent/10 hover:ring-4 hover:ring-paper-accent/15 active:scale-95 active:bg-paper-accent/20"
            @click="markInitial('mastered')"
          >
            非常熟悉
          </button>
        </div>

        <div v-else-if="mode === 'browse'" class="grid grid-cols-2 gap-3">
          <button
            type="button"
            class="rounded-2xl border-1.5 border-paper-fg/20 text-paper-fg h-14 flex items-center justify-center text-sm disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors hover:bg-paper-fg/5"
            :disabled="currentIndex === 0"
            @click="goPrev"
          >
            上一張
          </button>
          <button
            type="button"
            class="rounded-2xl bg-paper-primary text-paper-bg h-14 flex items-center justify-center text-sm cursor-pointer transition-colors hover:bg-paper-accent"
            @click="isLastCard ? navigateTo('/practice') : goNext()"
          >
            {{ isLastCard ? "此為最後一張，回到書架" : "下一張" }}
          </button>
        </div>

        <button
          v-else
          type="button"
          class="w-full inline-flex items-center justify-center rounded-md text-base font-medium bg-paper-primary text-paper-bg hover:bg-paper-accent cursor-pointer transition-colors"
          style="height: 60px"
          @click="handleReviewed"
        >
          今天已複習
        </button>
      </div>

      <div v-else ref="completionRef" class="max-w-2xl mx-auto px-6 pt-16 text-center">
        <div class="relative w-24 h-24 mx-auto mb-6">
          <div class="completion-ring absolute inset-0 rounded-full border-2 border-paper-accent/50" />
          <div
            class="completion-stamp absolute inset-0 rounded-full border-[3px] border-dashed border-paper-accent bg-paper-bg-alt flex items-center justify-center"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="w-9 h-9 text-paper-accent"
            >
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </div>
          <SparkBurst v-if="showCompletionBurst" size="xl" class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
        </div>
        <h1 class="completion-heading font-display font-normal text-4xl mb-2 text-paper-fg">
          {{ mode === "review" ? "今天的複習都完成了" : "這批新字都學完了" }}
        </h1>
        <p class="completion-text text-paper-muted mb-10">可以回書架看看別的練習方式,或明天再回來複習。</p>
        <button
          type="button"
          class="completion-button inline-flex items-center justify-center rounded-md px-4 py-2.5 text-sm font-medium bg-paper-primary text-paper-bg hover:bg-paper-accent cursor-pointer transition-colors"
          @click="navigateTo('/practice')"
        >
          返回書架
        </button>
      </div>
    </template>

    <UModal
      v-model:open="isLevel5ModalOpen"
      title="這張卡你已經很熟了！"
      :description="`「${currentWord?.term ?? ''}」已經連續答對很多次,代表你已經記得很熟了。要把它畢業封存,還是重新從頭學一次？`"
    >
      <template #footer>
        <div class="flex flex-col gap-2 w-full">
          <button
            type="button"
            class="inline-flex items-center justify-center rounded-md px-4 py-3 text-base font-medium bg-paper-primary text-paper-bg hover:bg-paper-accent cursor-pointer transition-colors"
            @click="resolveLevel5('graduate')"
          >
            不再顯示(畢業封存)
          </button>
          <button
            type="button"
            class="inline-flex items-center justify-center rounded-md px-4 py-2.5 text-sm font-medium text-paper-muted hover:bg-paper-fg/5 cursor-pointer transition-colors"
            @click="resolveLevel5('restart')"
          >
            重新學習(打回 Lv1)
          </button>
        </div>
      </template>
    </UModal>
  </div>
</template>
