<script setup lang="ts">
// 換頁 loading:掛在 app.vue,切換路由時自動出現,新頁面準備好就收起來
const MIN_VISIBLE_MS = 500 // 頁面載入太快時至少顯示這麼久,避免畫面只閃一下

const visible = ref(false)
let shownAt = 0
let hideTimer: ReturnType<typeof setTimeout> | undefined

const start = () => {
  clearTimeout(hideTimer)
  if (visible.value) return // 換頁途中又被轉址時,沿用同一次 loading
  shownAt = Date.now()
  visible.value = true
}

const finish = () => {
  clearTimeout(hideTimer)
  hideTimer = setTimeout(() => (visible.value = false), Math.max(0, MIN_VISIBLE_MS - (Date.now() - shownAt)))
}

const router = useRouter()
const nuxtApp = useNuxtApp()
let cleanups: (() => void)[] = []

onMounted(() => {
  cleanups = [
    // 只看 path:同一頁只改網址參數(?a=b)時不顯示
    router.beforeEach((to, from) => {
      if (to.path !== from.path) start()
    }),
    nuxtApp.hook("page:loading:end", finish),
    nuxtApp.hook("vue:error", finish) // 新頁面出錯也要收起來,不然會一直蓋住畫面
  ]
})

onUnmounted(() => {
  cleanups.forEach((off) => off())
  clearTimeout(hideTimer)
})
</script>

<template>
  <Transition name="loading">
    <div v-if="visible" class="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-7 bg-paper-bg-alt" role="status">
      <div class="book" aria-hidden="true">
        <span v-for="n in 5" :key="n" class="tab" />
        <span class="page page--left" />
        <span class="page page--right" />
        <span v-for="n in 3" :key="n" class="leaf" />
      </div>
      <p class="m-0 font-body text-sm tracking-[0.12em] text-paper-muted">
        Nooka 載入中<span v-for="n in 3" :key="n" class="dot" aria-hidden="true">.</span>
      </p>
    </div>
  </Transition>
</template>

<style scoped>
.book {
  position: relative;
  width: 144px;
  height: 96px;
  border-radius: 6px;
  background: var(--color-paper-primary);
  box-shadow: 0 18px 26px -14px rgba(43, 42, 37, 0.45);
  perspective: 700px;
}

.page,
.leaf {
  position: absolute;
  top: 5px;
  bottom: 5px;
  width: 67px;
  /* 頁面上的橫線,示意一行一行的單字 */
  background:
    repeating-linear-gradient(transparent 0 11px, rgba(43, 42, 37, 0.14) 11px 12px) center 8px / 68% 62% no-repeat,
    #fbf7ee;
}

.page--left {
  left: 5px;
  border-radius: 3px 0 0 3px;
  box-shadow: inset -8px 0 10px -8px rgba(43, 42, 37, 0.35);
}

.page--right,
.leaf {
  left: 50%;
  border-radius: 0 3px 3px 0;
  box-shadow: inset 8px 0 10px -8px rgba(43, 42, 37, 0.35);
}

.leaf {
  transform-origin: left center;
  animation: flip 1.8s cubic-bezier(0.45, 0.05, 0.4, 1) infinite both;
}

.leaf:nth-last-child(2) {
  animation-delay: -0.6s;
}

.leaf:nth-last-child(1) {
  animation-delay: -1.2s;
}

/* 頭尾淡入淡出,翻完回到右邊時才看不出跳回去 */
@keyframes flip {
  0% {
    transform: rotateY(0);
    opacity: 0;
  }
  10% {
    opacity: 1;
  }
  80% {
    opacity: 1;
  }
  90%,
  100% {
    transform: rotateY(-180deg);
    opacity: 0;
  }
}

/* 跟書架上的書同一組索引標籤顏色 */
.tab {
  position: absolute;
  right: -7px;
  width: 14px;
  height: 11px;
  border-radius: 0 3px 3px 0;
}

.tab:nth-child(1) {
  top: 10px;
  background: #c1653b;
}

.tab:nth-child(2) {
  top: 26px;
  background: #e9b44c;
}

.tab:nth-child(3) {
  top: 42px;
  background: #3c5a44;
}

.tab:nth-child(4) {
  top: 58px;
  background: #3e6e8e;
}

.tab:nth-child(5) {
  top: 74px;
  background: #6b4c6e;
}

/* 三個點依序跳起來 */
.dot {
  display: inline-block;
  font-weight: 600;
  animation: dot-bounce 1.2s ease-in-out infinite;
}

.dot:nth-child(2) {
  animation-delay: 0.15s;
}

.dot:nth-child(3) {
  animation-delay: 0.3s;
}

@keyframes dot-bounce {
  0%,
  60%,
  100% {
    transform: translateY(0);
    opacity: 0.35;
  }
  30% {
    transform: translateY(-5px);
    opacity: 1;
  }
}

.loading-enter-active {
  transition: opacity 0.12s ease-out;
}

.loading-leave-active {
  transition: opacity 0.25s ease-in;
}

.loading-enter-from,
.loading-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .leaf,
  .dot {
    animation: none;
  }
}
</style>
