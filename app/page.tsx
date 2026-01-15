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

  const handleStartGame = async (dropColumn: number, betAmount: number, clientSeed: string) => {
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
          dropColumn,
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
    <div className="min-h-screen bg-linear-to-br from-blue-50 to-indigo-100">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-6">
          {centerBinStreak >= 3 && (
            <p className="text-yellow-600 font-bold mt-1 animate-pulse">
              ✨ GOLDEN BALL ACTIVATED! {centerBinStreak} center streak! ✨
            </p>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Game Board */}
          <div className="lg:col-span-2">
            {currentRound && gameStarted ? (
              <>
                <PlinkoBoard
                  rows={12}
                  dropColumn={currentRound.pathJson?.binIndex ?? 6}
                  onAnimationComplete={handleAnimationComplete}
                  pathJson={currentRound.pathJson}
                  payoutMultiplier={currentRound.payoutMultiplier}
                  isGoldenBall={isGoldenBall}
                  showDebugGrid={showDebugGrid}
                  pegMap={currentRound.pegMap}
                />
                {showDebugGrid && (
                  <div className="mt-4 p-4 bg-yellow-50 border border-yellow-300 rounded-lg">
                    <p className="text-sm font-semibold text-yellow-800">🔍 Debug Grid Active</p>
                    <p className="text-xs text-yellow-700 mt-1">
                      Red numbers show leftBias values (0-1) for each peg
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className="bg-white p-8 rounded-lg shadow-lg text-center">
                <p className="text-gray-500 mb-4">Start a game to see the board</p>
                <p className="text-xs text-gray-400 mt-2">
                  🎯 Easter Egg: Land on center bin (6) three times in a row to unlock Golden Ball!
                </p>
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
              
            />
            <PayoutTable payoutMultiplier={currentRound?.payoutMultiplier} binIndex={currentRound?.binIndex} />

            <div className="bg-white p-4 rounded-lg shadow-lg">
              <Link href="/verify" className="text-blue-600 hover:underline font-medium">
                → Verify a Round
              </Link>
            </div>

            {roundHistory.length > 0 && (
              <div className="bg-white p-4 rounded-lg shadow-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Recent Rounds</h3>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {roundHistory.slice(0, 5).map((round) => (
                    <div key={round.roundId} className="text-sm p-2 bg-gray-50 rounded border border-gray-200">
                      <p className="font-mono text-xs text-gray-600">{round.roundId.slice(0, 8)}...</p>
                      <p className="text-gray-700">
                        Bin: {round.binIndex} • {round.payoutMultiplier.toFixed(1)}x
                      </p>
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
