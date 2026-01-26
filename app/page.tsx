"use client"

import { useState, useEffect } from "react"
import { PlinkoBoard } from "@/components/plinko-board"
import { GameControls } from "@/components/game-controls"
import { PayoutTable } from "@/components/payout-table"
import Link from "next/link"

interface RoundData {
  roundId: string
  pegMapHash: string
  rows: number
  binIndex: number
  payoutMultiplier: number
  pathJson: { decisions: string[]; binIndex: number }
  pegMap?: number[][]
}

export default function Home() {
  const [currentRound, setCurrentRound] = useState<RoundData | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [gameStarted, setGameStarted] = useState(false)
  const [roundHistory, setRoundHistory] = useState<any[]>([])
  const [showDebugGrid, setShowDebugGrid] = useState(false)
  const [centerBinStreak, setCenterBinStreak] = useState(0)
  const [isGoldenBall, setIsGoldenBall] = useState(false)
  const [dropColumn, setDropColumn] = useState(6)

  // Golden Ball Easter Egg: Track center bin (bin 6) streak
  useEffect(() => {
    if (currentRound?.binIndex === 6) {
      const newStreak = centerBinStreak + 1
      setCenterBinStreak(newStreak)
      
      // Activate golden ball on 3rd consecutive center bin
      if (newStreak >= 3) {
        setIsGoldenBall(true)
      }
    } else if (currentRound?.binIndex !== undefined) {
      setCenterBinStreak(0)
      setIsGoldenBall(false)
    }
  }, [currentRound?.binIndex])

  const handleStartGame = async (column: number, betAmount: number, clientSeed: string) => {
    setIsLoading(true)

    try {
      // Step 1: Create round (commit phase)
      const commitRes = await fetch("/api/rounds/commit", { method: "POST" })
      const { roundId, commitHex, nonce } = await commitRes.json()

      // Step 2: Start round (reveal phase)
      const startRes = await fetch(`/api/rounds/${roundId}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientSeed,
          betCents: betAmount,
          dropColumn: column,
        }),
      })

      const roundData = await startRes.json()

      setCurrentRound(roundData)
      setGameStarted(true)

      // Fetch round after animation completes to get full data including pegMap
      setTimeout(async () => {
        const res = await fetch(`/api/rounds/${roundId}`)
        const fullData = await res.json()
        setRoundHistory((prev) => [fullData, ...prev])
        // Update current round with pegMap for debug grid
        setCurrentRound((prev) => prev ? { ...prev, pegMap: fullData.pegMap } : null)
      }, 3000)
    } catch (error) {
      console.error("Error starting game:", error)
      alert("Failed to start game")
    } finally {
      setIsLoading(false)
    }
  }

  const handleAnimationComplete = async (binIndex: number) => {
    if (currentRound) {
      // Reveal the server seed
      await fetch(`/api/rounds/${currentRound.roundId}/reveal`, { method: "POST" })
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      <header className="bg-slate-900/50 backdrop-blur-md border-b border-slate-800 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
        <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-tr from-pink-500 to-purple-600 rounded-full animate-pulse"></div>
            <h1 className="text-2xl font-black tracking-tight" style={{textShadow: "0 0 10px rgba(168, 85, 247, 0.5)"}}>
                PLINKO<span className="text-purple-400">.GAME</span>
            </h1>
        </div>
          {centerBinStreak >= 3 && (
            <p className="text-yellow-400 font-bold animate-pulse text-sm">
              ✨ GOLDEN BALL ACTIVATED! {centerBinStreak} STREAK! ✨
            </p>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left: Game Board */}
          <div className="lg:col-span-2 flex flex-col items-center">
            {/* Game Board Container */}
            <div className="w-full">
                <PlinkoBoard
                  rows={12}
                  dropColumn={dropColumn}
                  onAnimationComplete={handleAnimationComplete}
                  pathJson={currentRound?.pathJson}
                  payoutMultiplier={currentRound?.payoutMultiplier}
                  isGoldenBall={isGoldenBall}
                  showDebugGrid={showDebugGrid}
                  pegMap={currentRound?.pegMap}
                />
            </div>
            
            {showDebugGrid && (
              <div className="mt-4 p-4 bg-yellow-900/20 border border-yellow-700/50 rounded-lg max-w-lg w-full">
                <p className="text-sm font-semibold text-yellow-500">🔍 Debug Grid Active</p>
                <p className="text-xs text-yellow-600/80 mt-1">
                  Red numbers show leftBias values (0-1) for each peg
                </p>
              </div>
            )}
            
            {!gameStarted && !currentRound && (
               <div className="mt-8 text-center animate-bounce">
                  <p className="text-slate-500">Ready to drop?</p>
               </div>
            )}
          </div>

          {/* Right: Controls & Info */}
          <div className="space-y-6">
            <GameControls
              onStartGame={handleStartGame}
              isLoading={isLoading}
              disabled={gameStarted && !currentRound?.binIndex}
              onToggleDebugGrid={() => setShowDebugGrid(!showDebugGrid)}
              showDebugGrid={showDebugGrid} 
              dropColumn={dropColumn}
              onChangeDropColumn={setDropColumn}
            />
            
            <div className="bg-slate-900/50 border border-slate-800 rounded-lg p-4">
                 <PayoutTable payoutMultiplier={currentRound?.payoutMultiplier} binIndex={currentRound?.binIndex} />
            </div>

            <div className="bg-slate-900/50 border border-slate-800 rounded-lg p-4 shadow-lg">
              <Link href="/verify" className="flex items-center gap-2 text-cyan-400 hover:text-cyan-300 font-medium transition-colors">
                 <span>🛡️</span> Verify Fairness
              </Link>
            </div>

            {roundHistory.length > 0 && (
              <div className="bg-slate-900/50 border border-slate-800 rounded-lg p-4 shadow-lg">
                <h3 className="font-semibold text-slate-300 mb-3 text-sm uppercase tracking-wider">Recent Rounds</h3>
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1 custom-scrollbar">
                  {roundHistory.slice(0, 5).map((round) => (
                    <div key={round.roundId} className="flex justify-between items-center text-sm p-3 bg-slate-950 rounded border border-slate-800/50 hover:border-slate-700 transition-colors">
                      <span className="font-mono text-xs text-slate-500">{round.roundId.slice(0, 8)}...</span>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-400">Bin: {round.binIndex}</span>
                        <span className={`font-bold ${
                            round.payoutMultiplier > 1 ? "text-green-400" : "text-slate-500"
                        }`}>
                            {round.payoutMultiplier.toFixed(1)}x
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
