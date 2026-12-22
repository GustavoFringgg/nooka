<script setup lang="ts">
// 書架上的書本封面(索引筆記本樣式)
// 尺寸都用 cqw(相對書本自己的寬度),所以元件放大、縮小比例都不會跑掉
const props = withDefaults(
  defineProps<{
    name: string
    wordCount: number
    color?: string | null
    selected?: boolean
    stats?: { learned: number; total: number } | null // null = 未登入,不顯示進度
  }>(),
  { color: null, selected: false, stats: null }
)

const pct = computed(() => (props.stats && props.stats.total > 0 ? (props.stats.learned / props.stats.total) * 100 : 0))

// 索引標籤:單字量越多標籤越多,超過 minWords 就多一張(1~20 字 1 張、21~50 字 2 張……301 字以上 5 張)
const tabLevels = [
  { minWords: 0, color: "#c1653b" },
  { minWords: 20, color: "#e9b44c" },
  { minWords: 50, color: "#3c5a44" },
  { minWords: 100, color: "#3e6e8e" },
  { minWords: 300, color: "#6b4c6e" }
]
const tabs = computed(() => tabLevels.filter((t) => props.wordCount > t.minWords))
</script>

<template>
  <div class="book" :class="{ 'is-selected': selected }" :style="{ '--book': color ?? '#8a7a3e' }">
    <div class="pages">
      <span
        v-for="(tab, i) in tabs"
        :key="tab.color"
        class="tab"
        :style="{ top: `${12 + i * 15}%`, background: tab.color }"
      />
    </div>
    <span class="ribbon" />

    <div class="cover">
      <div class="label">
        <div class="title">{{ name }}</div>
      </div>

      <div v-if="stats" class="progress">
        <span class="progress-track"><span class="progress-fill" :style="{ width: `${pct}%` }" /></span>
        <span>{{ stats.learned }}/{{ stats.total }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.book {
  --book-deep: color-mix(in oklab, var(--book) 45%, #1d1a14);
  position: relative;
  aspect-ratio: 3 / 4;
  container-type: inline-size;
  perspective: 900px;
  transition: transform 0.35s cubic-bezier(0.2, 0.8, 0.3, 1);
}

/* ===== 內頁 + 側邊索引標籤 ===== */
.pages {
  position: absolute;
  inset: 1.5% 4.5% 0 2%;
  border-radius: 1cqw 3cqw 3cqw 1cqw;
  background: repeating-linear-gradient(90deg, #fbf7ee 0 1px, #e2d9c5 1px 2px);
  box-shadow:
    0 1px 0 1px var(--book-deep),
    0 10px 18px -8px rgba(43, 42, 37, 0.45);
}

.tab {
  position: absolute;
  right: -5%;
  width: 14%;
  height: 11%;
  border-radius: 0 2cqw 2cqw 0;
}

/* ===== 封面:滑過或選中時微微翻開 ===== */
.cover {
  position: absolute;
  inset: 0 7% 2% 0;
  overflow: hidden;
  border-radius: 1.5cqw 7cqw 7cqw 1.5cqw;
  background: linear-gradient(90deg, var(--book-deep) 0 11%, var(--book) 11%);
  color: #fffaf0;
  transform-origin: left center;
  transition: transform 0.45s cubic-bezier(0.2, 0.8, 0.3, 1);
}

/* 書背壓線 + 封面受光 */
.cover::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(
    90deg,
    rgba(0, 0, 0, 0.22) 0,
    rgba(255, 255, 255, 0.14) 3%,
    transparent 6%,
    rgba(0, 0, 0, 0.26) 8.5%,
    rgba(255, 255, 255, 0.16) 10.5%,
    transparent 15%,
    transparent 92%,
    rgba(0, 0, 0, 0.1)
  );
}

.book:hover,
.is-selected {
  transform: translateY(-6px);
}

.book:hover .cover,
.is-selected .cover {
  transform: rotateY(-24deg);
}

/* 選中的書:書籤帶從書頂右側冒出來 */
.ribbon {
  position: absolute;
  top: 0;
  right: 14%;
  width: 8%;
  height: 0;
  background: var(--color-paper-primary);
  clip-path: polygon(0 0, 50% 18%, 100% 0, 100% 100%, 0 100%);
  transition:
    height 0.35s ease-out,
    top 0.35s ease-out;
}

.is-selected .ribbon {
  height: 16%;
  top: -10%;
}

/* ===== 書名標籤 ===== */
.label {
  position: absolute;
  top: 16%;
  left: 21%;
  right: 10%;
  height: 40%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 3cqw;
  border-radius: 1.5cqw;
  color: var(--book-deep);
  text-align: center;
  background: #f7f2e9;
  box-shadow:
    inset 0 0 0 2.5cqw #f7f2e9,
    inset 0 0 0 calc(2.5cqw + 1px) var(--book);
}

.title {
  font-family: var(--font-display);
  font-size: max(12px, 11cqw);
  font-weight: 600;
  line-height: 1.15;
  overflow-wrap: anywhere;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}

/* ===== 學習進度 ===== */
.progress {
  position: absolute;
  left: 17%;
  right: 8%;
  bottom: 5%;
  display: flex;
  align-items: center;
  gap: 4cqw;
  font-size: max(9px, 7cqw);
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.progress-track {
  flex: 1;
  height: max(3px, 2.2cqw);
  overflow: hidden;
  border-radius: 99px;
  background: color-mix(in srgb, currentcolor 28%, transparent);
}

.progress-fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: currentcolor;
}

@media (prefers-reduced-motion: reduce) {
  .book,
  .cover,
  .ribbon {
    transition: none;
  }
}
</style>
