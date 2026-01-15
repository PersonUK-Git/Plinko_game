"use client"

import  React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { getSoundManager } from "@/lib/sounds"

interface GameControlsProps {
  onStartGame: (dropColumn: number, betAmount: number, clientSeed: string) => Promise<void>
  isLoading: boolean
  disabled: boolean
  onToggleDebugGrid?: () => void
  showDebugGrid?: boolean
}

export const GameControls: React.FC<GameControlsProps> = ({ 
  onStartGame, 
  isLoading, 
  disabled,
  onToggleDebugGrid,
  showDebugGrid = false
}) => {
  const [dropColumn, setDropColumn] = useState(6)
  const [betAmount, setBetAmount] = useState(100)
  const [clientSeed, setClientSeed] = useState("")
  const [isMuted, setIsMuted] = useState(false)
  const soundManager = getSoundManager()

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (disabled || isLoading) return

      switch (e.key) {
        case "ArrowLeft":
          e.preventDefault()
          setDropColumn((prev) => Math.max(0, prev - 1))
          break
        case "ArrowRight":
          e.preventDefault()
          setDropColumn((prev) => Math.min(12, prev + 1))
          break
        case " ":
        case "Enter":
          e.preventDefault()
          if (clientSeed) handleDrop()
          break
        case "g":
        case "G":
          e.preventDefault()
          onToggleDebugGrid?.()
          break
        case "m":
        case "M":
          e.preventDefault()
          toggleMute()
          break
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [disabled, isLoading, clientSeed, dropColumn, betAmount])

  const toggleMute = () => {
    const newMuted = !isMuted
    setIsMuted(newMuted)
    soundManager.setMuted(newMuted)
  }

  const handleDrop = async () => {
    if (!clientSeed) {
      alert("Please enter a client seed")
      return
    }

    await onStartGame(dropColumn, betAmount, clientSeed)
  }

  return (
    <Card className="p-6 bg-white shadow-lg">
      <div className="space-y-4">
        {/* Mute Toggle & Debug Grid */}
        <div className="flex gap-2 justify-between">
          <Button
            variant="outline"
            onClick={toggleMute}
            size="sm"
            title="Toggle sound (M)"
          >
            {isMuted ? "🔇 Unmute" : "🔊 Mute"}
          </Button>
          {onToggleDebugGrid && (
            <Button
              variant="outline"
              onClick={onToggleDebugGrid}
              size="sm"
              title="Toggle debug grid (G)"
            >
              {showDebugGrid ? "Hide Grid" : "Show Grid"}
            </Button>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Drop Column (0-12) <span className="text-xs text-gray-500">[← →]</span>
          </label>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setDropColumn(Math.max(0, dropColumn - 1))}
              disabled={disabled || isLoading || dropColumn === 0}
            >
              ←
            </Button>
            <input
              type="number"
              min="0"
              max="12"
              value={dropColumn}
              onChange={(e) => setDropColumn(Math.max(0, Math.min(12, Number(e.target.value))))}
              disabled={disabled || isLoading}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-center"
            />
            <Button
              variant="outline"
              onClick={() => setDropColumn(Math.min(12, dropColumn + 1))}
              disabled={disabled || isLoading || dropColumn === 12}
            >
              →
            </Button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Bet Amount (cents)</label>
          <input
            type="number"
            min="1"
            value={betAmount}
            onChange={(e) => setBetAmount(Math.max(1, Number(e.target.value)))}
            disabled={disabled || isLoading}
            className="w-full px-3 py-2 border border-gray-300 rounded-md"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Client Seed (custom random value)</label>
          <input
            type="text"
            placeholder="e.g., my-lucky-seed-123"
            value={clientSeed}
            onChange={(e) => setClientSeed(e.target.value)}
            disabled={disabled || isLoading}
            className="w-full px-3 py-2 border border-gray-300 rounded-md"
          />
        </div>

        <Button
          onClick={handleDrop}
          disabled={disabled || isLoading || !clientSeed}
          className="w-full py-2 text-lg font-semibold"
          size="lg"
        >
          {isLoading ? "Dropping..." : "Drop Ball [Space]"}
        </Button>

        <div className="text-xs text-gray-500 space-y-1 pt-2 border-t">
          <p><strong>Keyboard Shortcuts:</strong></p>
          <p>← → : Change drop column</p>
          <p>Space/Enter : Drop ball</p>
          <p>M : Toggle mute</p>
          <p>G : Toggle debug grid</p>
        </div>
      </div>
    </Card>
  )
}
