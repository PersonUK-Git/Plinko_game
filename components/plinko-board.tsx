"use client"

import type React from "react"
import { useEffect, useRef, useState } from "react"
import confetti from "canvas-confetti"
import { getSoundManager } from "@/lib/sounds"

interface PlinkoCanvasProps {
  rows: number
  dropColumn: number
  onAnimationComplete: (binIndex: number) => void
  pathJson?: { decisions: string[]; binIndex: number }
  payoutMultiplier?: number
  isGoldenBall?: boolean
  showDebugGrid?: boolean
  pegMap?: Array<Array<number>>
}

const CANVAS_WIDTH = 600
const CANVAS_HEIGHT = 700
const PEG_RADIUS = 6
const BALL_RADIUS = 8
const BIN_WIDTH = CANVAS_WIDTH / 13
const BIN_HEIGHT = 60
const TOP_MARGIN = 40
const SIDE_MARGIN = 30

export const PlinkoBoard: React.FC<PlinkoCanvasProps> = ({ 
  rows, 
  dropColumn, 
  onAnimationComplete, 
  pathJson, 
  payoutMultiplier = 1,
  isGoldenBall = false,
  showDebugGrid = false,
  pegMap = []
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isAnimating, setIsAnimating] = useState(false)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)
  const soundManager = getSoundManager()

  // Check for reduced motion preference
  useEffect(() => {
    if (typeof window !== "undefined") {
      const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
      setPrefersReducedMotion(mediaQuery.matches)
      
      const handleChange = () => setPrefersReducedMotion(mediaQuery.matches)
      mediaQuery.addEventListener("change", handleChange)
      return () => mediaQuery.removeEventListener("change", handleChange)
    }
  }, [])

  // Calculate peg positions
  const getPegPosition = (row: number, index: number) => {
    const rowHeight = (CANVAS_HEIGHT - TOP_MARGIN - BIN_HEIGHT) / rows
    const y = TOP_MARGIN + row * rowHeight + rowHeight / 2

    // Center the pegs for each row
    const rowPegs = row + 1
    const totalWidth = (rowPegs - 1) * 30
    const startX = CANVAS_WIDTH / 2 - totalWidth / 2

    const x = startX + index * 30
    return { x, y }
  }

  // Draw the board
  const drawBoard = (ctx: CanvasRenderingContext2D) => {
    // Background
    ctx.fillStyle = "#f8f9fa"
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

    // Draw pegs
    ctx.fillStyle = "#333"
    for (let r = 0; r < rows; r++) {
      for (let p = 0; p <= r; p++) {
        const pos = getPegPosition(r, p)
        ctx.beginPath()
        ctx.arc(pos.x, pos.y, PEG_RADIUS, 0, Math.PI * 2)
        ctx.fill()
        
        // Debug Grid: Show peg bias values
        if (showDebugGrid && pegMap[r] && pegMap[r][p] !== undefined) {
          ctx.fillStyle = "rgba(255, 0, 0, 0.7)"
          ctx.font = "8px monospace"
          ctx.textAlign = "center"
          ctx.fillText(pegMap[r][p].toFixed(3), pos.x, pos.y - 10)
          ctx.fillStyle = "#333"
        }
      }
    }
    
    // Debug Grid: Show grid lines
    if (showDebugGrid) {
      ctx.strokeStyle = "rgba(0, 0, 255, 0.2)"
      ctx.lineWidth = 1
      for (let r = 0; r < rows; r++) {
        const pos = getPegPosition(r, 0)
        ctx.beginPath()
        ctx.moveTo(0, pos.y)
        ctx.lineTo(CANVAS_WIDTH, pos.y)
        ctx.stroke()
      }
    }

    // Draw bins
    ctx.fillStyle = "#e0e0e0"
    ctx.strokeStyle = "#333"
    ctx.lineWidth = 2
    for (let b = 0; b < 13; b++) {
      const binX = SIDE_MARGIN + b * BIN_WIDTH
      const binY = CANVAS_HEIGHT - BIN_HEIGHT
      ctx.fillRect(binX, binY, BIN_WIDTH - 2, BIN_HEIGHT)
      ctx.strokeRect(binX, binY, BIN_WIDTH - 2, BIN_HEIGHT)

      // Bin numbers
      ctx.fillStyle = "#333"
      ctx.font = "12px Arial"
      ctx.textAlign = "center"
      ctx.fillText(b.toString(), binX + BIN_WIDTH / 2 - 1, CANVAS_HEIGHT - 10)
    }

    // Draw drop column indicator
    ctx.fillStyle = "rgba(52, 152, 219, 0.3)"
    const dropX = SIDE_MARGIN + dropColumn * BIN_WIDTH
    ctx.fillRect(dropX, TOP_MARGIN - 20, BIN_WIDTH - 2, 20)
    ctx.strokeStyle = "#3498db"
    ctx.lineWidth = 2
    ctx.strokeRect(dropX, TOP_MARGIN - 20, BIN_WIDTH - 2, 20)
  }

  // Animate ball drop
  const animateBall = async () => {
    if (!canvasRef.current || !pathJson) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    setIsAnimating(true)

    const decisions = pathJson.decisions
    let x = SIDE_MARGIN + dropColumn * BIN_WIDTH + BIN_WIDTH / 2
    let y = TOP_MARGIN - 30
    let pos = 0

    const rowHeight = (CANVAS_HEIGHT - TOP_MARGIN - BIN_HEIGHT) / rows
    const ballDuration = prefersReducedMotion ? 10 : 40 // Faster animation for reduced motion

    // Play golden ball sound if special
    if (isGoldenBall) {
      soundManager.playGoldenBallSound()
    }

    // Animate through each row
    for (let r = 0; r < rows; r++) {
      const decision = decisions[r]
      const nextPeg = getPegPosition(r, Math.min(pos, r))

      // Animate to next peg
      const startY = y
      const endY = nextPeg.y

      const frames = prefersReducedMotion ? 5 : 20 // Fewer frames for reduced motion
      for (let i = 0; i < frames; i++) {
        const t = i / frames
        y = startY + (endY - startY) * t

        if (decision === "L") {
          x = nextPeg.x - 20 * t
        } else {
          x = nextPeg.x + 20 * t
          pos += 1
        }

        // Redraw
        drawBoard(ctx)
        
        // Draw ball - golden if special
        ctx.fillStyle = isGoldenBall ? "#FFD700" : "#ff6b6b"
        ctx.beginPath()
        ctx.arc(x, y, BALL_RADIUS, 0, Math.PI * 2)
        ctx.fill()
        
        // Add golden glow effect
        if (isGoldenBall) {
          ctx.shadowColor = "#FFD700"
          ctx.shadowBlur = 20
          ctx.beginPath()
          ctx.arc(x, y, BALL_RADIUS, 0, Math.PI * 2)
          ctx.fill()
          ctx.shadowBlur = 0
        }

        await new Promise((resolve) => setTimeout(resolve, ballDuration))
      }
      
      // Play peg tick sound
      soundManager.playPegTick()
    }

    // Final position in bin
    const binIndex = pathJson.binIndex
    x = SIDE_MARGIN + binIndex * BIN_WIDTH + BIN_WIDTH / 2
    y = CANVAS_HEIGHT - BIN_HEIGHT / 2

    // Bounce in bin (skip if reduced motion)
    if (!prefersReducedMotion) {
      for (let bounce = 0; bounce < 3; bounce++) {
        for (let i = 0; i < 10; i++) {
          const t = 1 - Math.abs(i - 5) / 5
          const bounceY = y - 20 * t

          drawBoard(ctx)
          ctx.fillStyle = isGoldenBall ? "#FFD700" : "#ffd700"
          ctx.beginPath()
          ctx.arc(x, bounceY, BALL_RADIUS, 0, Math.PI * 2)
          ctx.fill()
          
          if (isGoldenBall) {
            ctx.shadowColor = "#FFD700"
            ctx.shadowBlur = 20
            ctx.beginPath()
            ctx.arc(x, bounceY, BALL_RADIUS, 0, Math.PI * 2)
            ctx.fill()
            ctx.shadowBlur = 0
          }

          await new Promise((resolve) => setTimeout(resolve, 30))
        }
      }
    } else {
      // Just draw final position for reduced motion
      drawBoard(ctx)
      ctx.fillStyle = isGoldenBall ? "#FFD700" : "#ffd700"
      ctx.beginPath()
      ctx.arc(x, y, BALL_RADIUS, 0, Math.PI * 2)
      ctx.fill()
    }

    // Play win sound
    soundManager.playWinSound(payoutMultiplier)

    // Confetti celebration (skip if reduced motion)
    if (!prefersReducedMotion) {
      confetti({
        particleCount: isGoldenBall ? 200 : 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: isGoldenBall ? ["#FFD700", "#FFA500", "#FFFF00"] : undefined,
      })
    }

    setIsAnimating(false)
    onAnimationComplete(binIndex)
  }

  useEffect(() => {
    if (!canvasRef.current) return

    const ctx = canvasRef.current.getContext("2d")
    if (!ctx) return

    drawBoard(ctx)
  }, [rows, dropColumn])

  useEffect(() => {
    if (pathJson && !isAnimating) {
      animateBall()
    }
  }, [pathJson])

  return (
    <div className="flex justify-center">
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="border-2 border-gray-300 rounded-lg bg-white"
      />
    </div>
  )
}
