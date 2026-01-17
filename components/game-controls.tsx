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
  dropColumn: number
  onChangeDropColumn: (col: number) => void
}

export const GameControls: React.FC<GameControlsProps> = ({ 
  onStartGame, 
  isLoading, 
  disabled,
  onToggleDebugGrid,
  showDebugGrid = false,
  dropColumn,
  onChangeDropColumn
}) => {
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
          onChangeDropColumn(Math.max(0, dropColumn - 1))
          break
        case "ArrowRight":
          e.preventDefault()
          onChangeDropColumn(Math.min(12, dropColumn + 1))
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
  }, [disabled, isLoading, clientSeed, dropColumn, betAmount, onChangeDropColumn])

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
    <Card className="p-6 bg-slate-900/50 backdrop-blur-md border-slate-700 shadow-xl text-slate-100">
      <div className="space-y-6">
        {/* Header / Mute Toggle */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-700">
          <h2 className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">
            Game Controls
          </h2>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleMute}
              className="text-slate-400 hover:text-white"
            >
               {isMuted ? "🔇" : "🔊"}
            </Button>
            {onToggleDebugGrid && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onToggleDebugGrid}
                className={showDebugGrid ? "text-green-400" : "text-slate-400"}
              >
                Grid
              </Button>
            )}
          </div>
        </div>

        {/* Drop Column */}
        <div>
          <label className="block text-sm font-medium text-slate-400 mb-2">
            Drop Position
          </label>
          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              className="bg-slate-800 hover:bg-slate-700 text-white"
              onClick={() => onChangeDropColumn(Math.max(0, dropColumn - 1))}
              disabled={disabled || isLoading || dropColumn === 0}
            >
              ←
            </Button>
            <div className="flex-1 h-10 flex items-center justify-center bg-slate-950 rounded border border-slate-800 font-mono text-lg text-cyan-400">
              {dropColumn}
            </div>
            <Button
              variant="secondary"
              className="bg-slate-800 hover:bg-slate-700 text-white"
              onClick={() => onChangeDropColumn(Math.min(12, dropColumn + 1))}
              disabled={disabled || isLoading || dropColumn === 12}
            >
              →
            </Button>
          </div>
        </div>

        {/* Bet Amount */}
        <div>
           <label className="block text-sm font-medium text-slate-400 mb-2">
            Bet Amount (Cents)
          </label>
          <input
            type="number"
            min="1"
            value={betAmount}
            onChange={(e) => setBetAmount(Math.max(1, Number(e.target.value)))}
            disabled={disabled || isLoading}
            className="w-full px-4 py-2 bg-slate-950 border border-slate-700 rounded-md focus:ring-2 focus:ring-purple-500 text-white outline-none"
          />
        </div>

        {/* Client Seed */}
        <div>
           <label className="block text-sm font-medium text-slate-400 mb-2">
            Client Seed
          </label>
          <input
            type="text"
            placeholder="Enter custom seed..."
            value={clientSeed}
            onChange={(e) => setClientSeed(e.target.value)}
            disabled={disabled || isLoading}
            className="w-full px-4 py-2 bg-slate-950 border border-slate-700 rounded-md focus:ring-2 focus:ring-purple-500 text-white outline-none font-mono text-sm"
          />
        </div>

        {/* Action Button */}
        <Button
          onClick={handleDrop}
          disabled={disabled || isLoading || !clientSeed}
          className="w-full py-6 text-lg font-bold bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 border-none shadow-lg shadow-purple-900/30 transition-all active:scale-95"
        >
          {isLoading ? (
            <span className="flex items-center gap-2">
              <span className="animate-spin">◌</span> Dropping...
            </span>
          ) : (
            "DROP BALL"
          )}
        </Button>
        
        <div className="pt-4 border-t border-slate-700">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Keyboard Shortcuts
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs text-slate-400">
            <div className="flex justify-between">
              <span>Drop Ball</span>
              <kbd className="bg-slate-800 px-1.5 py-0.5 rounded text-white border border-slate-600 font-mono">Space</kbd>
            </div>
            <div className="flex justify-between">
              <span>Move Left</span>
              <kbd className="bg-slate-800 px-1.5 py-0.5 rounded text-white border border-slate-600 font-mono">←</kbd>
            </div>
            <div className="flex justify-between">
              <span>Move Right</span>
              <kbd className="bg-slate-800 px-1.5 py-0.5 rounded text-white border border-slate-600 font-mono">→</kbd>
            </div>
            <div className="flex justify-between">
              <span>Mute</span>
              <kbd className="bg-slate-800 px-1.5 py-0.5 rounded text-white border border-slate-600 font-mono">M</kbd>
            </div>
          </div>
        </div>

      </div>
    </Card>
  )
}
