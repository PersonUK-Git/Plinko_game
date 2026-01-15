/**
 * Sound effects utility for Plinko game
 * Uses Web Audio API for simple sound generation
 */

class SoundManager {
  private audioContext: AudioContext | null = null
  private isMuted: boolean = false

  constructor() {
    if (typeof window !== "undefined") {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      // Resume audio context on user interaction (browser requirement)
      document.addEventListener("click", () => {
        if (this.audioContext?.state === "suspended") {
          this.audioContext.resume()
        }
      }, { once: true })
    }
  }

  setMuted(muted: boolean) {
    this.isMuted = muted
  }

  getMuted(): boolean {
    return this.isMuted
  }

  /**
   * Play a peg collision sound (short tick)
   */
  playPegTick() {
    if (this.isMuted || !this.audioContext) return

    const ctx = this.audioContext
    const oscillator = ctx.createOscillator()
    const gainNode = ctx.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(ctx.destination)

    // Quick high-pitched tick
    oscillator.frequency.value = 800
    oscillator.type = "sine"

    gainNode.gain.setValueAtTime(0.1, ctx.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05)

    oscillator.start(ctx.currentTime)
    oscillator.stop(ctx.currentTime + 0.05)
  }

  /**
   * Play a win/celebration sound
   */
  playWinSound(multiplier: number = 1) {
    if (this.isMuted || !this.audioContext) return

    const ctx = this.audioContext
    const oscillator = ctx.createOscillator()
    const gainNode = ctx.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(ctx.destination)

    // Ascending celebratory tones - higher pitch for bigger wins
    const baseFreq = multiplier > 10 ? 600 : 400
    oscillator.frequency.setValueAtTime(baseFreq, ctx.currentTime)
    oscillator.frequency.linearRampToValueAtTime(baseFreq * 1.5, ctx.currentTime + 0.2)
    oscillator.type = "sine"

    gainNode.gain.setValueAtTime(0.2, ctx.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3)

    oscillator.start(ctx.currentTime)
    oscillator.stop(ctx.currentTime + 0.3)
  }

  /**
   * Play a special golden ball sound
   */
  playGoldenBallSound() {
    if (this.isMuted || !this.audioContext) return

    const ctx = this.audioContext

    // Play a magical ascending arpeggio
    const notes = [523.25, 659.25, 783.99, 1046.50] // C, E, G, C (major chord)

    notes.forEach((freq, i) => {
      const oscillator = ctx.createOscillator()
      const gainNode = ctx.createGain()

      oscillator.connect(gainNode)
      gainNode.connect(ctx.destination)

      oscillator.frequency.value = freq
      oscillator.type = "sine"

      const startTime = ctx.currentTime + i * 0.1
      gainNode.gain.setValueAtTime(0.15, startTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + 0.3)

      oscillator.start(startTime)
      oscillator.stop(startTime + 0.3)
    })
  }
}

// Singleton instance
let soundManager: SoundManager | null = null

export const getSoundManager = (): SoundManager => {
  if (!soundManager) {
    soundManager = new SoundManager()
  }
  return soundManager
}
