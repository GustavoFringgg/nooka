// 不同瀏覽器/作業系統預設挑的語音品質差異很大(例如 macOS 預設語音容易偏沙啞)
// 所以不依賴各平台的系統預設語音,改成依優先順序找各平台已知品質較好的語音
const PREFERRED_VOICE_NAMES = [
  "Google US English", // 桌面版 Chrome 最佳
  "Microsoft Aria Online", // Windows Edge 自然語音
  "Microsoft Jenny Online", // Windows Edge 自然語音
  "Samantha", // iOS / macOS 預設高品質女聲
  "Microsoft Zira" // Windows 傳統女聲(至少統一為女聲)
]

let preferredVoice: SpeechSynthesisVoice | null = null
let voicesResolved = false

const resolvePreferredVoice = () => {
  if (typeof window === "undefined" || !window.speechSynthesis) return
  const voices = speechSynthesis.getVoices()
  if (!voices.length) return

  for (const name of PREFERRED_VOICE_NAMES) {
    const match = voices.find((v) => v.name === name)
    if (match) {
      preferredVoice = match
      voicesResolved = true
      return
    }
  }
  preferredVoice = voices.find((v) => v.lang === "en-US") ?? null
  voicesResolved = true
}

if (typeof window !== "undefined" && window.speechSynthesis) {
  resolvePreferredVoice()
  // Chrome 等瀏覽器的語音清單是非同步載入的,第一次呼叫 getVoices() 很可能還是空陣列
  speechSynthesis.addEventListener("voiceschanged", resolvePreferredVoice)
}

export const useSpeak = () => {
  const speak = (text: string) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return
    if (!voicesResolved) resolvePreferredVoice()

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = "en-US"
    if (preferredVoice) utterance.voice = preferredVoice
    speechSynthesis.speak(utterance)
  }

  onUnmounted(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) speechSynthesis.cancel()
  })

  return { speak }
}
