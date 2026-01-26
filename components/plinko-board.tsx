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
const PEG_RADIUS = 5
const BALL_RADIUS = 8
const BIN_WIDTH = 40 
const BIN_HEIGHT = 60
const TOP_MARGIN = 40
const SIDE_MARGIN = (CANVAS_WIDTH - 13 * BIN_WIDTH) / 2 // 40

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
  const soundManager = getSoundManager()

  // Calculate peg positions details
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
  const drawBoard = (ctx: CanvasRenderingContext2D, ballX?: number, ballY?: number) => {
    // Clear
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

    // Background Gradient (subtle neon reflection)
    const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT)
    gradient.addColorStop(0, "#0b0b15")
    gradient.addColorStop(1, "#1a1a2e")
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

    // Draw bins
    for (let b = 0; b < 13; b++) {
      const binX = SIDE_MARGIN + b * BIN_WIDTH
      const binY = CANVAS_HEIGHT - BIN_HEIGHT
      
      // Multiplier-based Color (heatmap style)
      // Center bins (low multiplier) -> Yellow/Orange
      // Edge bins (high multiplier) -> Red/Pink
      const distanceFromCenter = Math.abs(b - 6)
      const isHighMultiplier = distanceFromCenter > 4
      
      ctx.fillStyle = isHighMultiplier ? "rgba(255, 0, 100, 0.2)" : "rgba(255, 165, 0, 0.1)"
      ctx.strokeStyle = isHighMultiplier ? "rgba(255, 0, 100, 0.5)" : "rgba(255, 165, 0, 0.3)"
      
      // Highlighting result bin
      if (!isAnimating && pathJson?.binIndex === b) {
         ctx.fillStyle = isHighMultiplier ? "rgba(255, 0, 100, 0.6)" : "rgba(255, 165, 0, 0.5)"
         ctx.shadowBlur = 15
         ctx.shadowColor = isHighMultiplier ? "#ff0064" : "#ffa500"
      } else {
        ctx.shadowBlur = 0
      }

      ctx.beginPath()
      ctx.roundRect(binX + 2, binY, BIN_WIDTH - 4, BIN_HEIGHT - 5, 4)
      ctx.fill()
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.shadowBlur = 0 

      
      ctx.fillStyle = "rgba(255, 255, 255, 0.5)"
      ctx.font = "10px sans-serif"
      ctx.textAlign = "center"
      
      ctx.fillText(`${b}`, binX + BIN_WIDTH / 2, CANVAS_HEIGHT - 10)
    }

   
    ctx.lineWidth = 1
    
    for (let r = 0; r < rows; r++) {
      for (let p = 0; p <= r; p++) {
        const pos = getPegPosition(r, p)
        
       
        ctx.beginPath()
        ctx.arc(pos.x, pos.y, PEG_RADIUS, 0, Math.PI * 2)
        ctx.fillStyle = "#ffffff"
        ctx.shadowBlur = 8
        ctx.shadowColor = "rgba(255, 255, 255, 0.5)"
        ctx.fill()
        ctx.shadowBlur = 0

        
        if (showDebugGrid) {
             
             if (pegMap[r] && pegMap[r][p] !== undefined) {
                ctx.fillStyle = "#00ff00"
                ctx.font = "8px monospace"
                ctx.fillText(pegMap[r][p].toFixed(2), pos.x, pos.y - 12)
             }
        }
      }
    }
    
    
    if (ballX !== undefined && ballY !== undefined) {
      const color = isGoldenBall ? "#FFD700" : "#ff00ff"
      
      
      ctx.shadowBlur = 20
      ctx.shadowColor = color
      ctx.fillStyle = color
      
      ctx.beginPath()
      ctx.arc(ballX, ballY, BALL_RADIUS, 0, Math.PI * 2)
      ctx.fill()
      
      
      ctx.fillStyle = "#ffffff"
      ctx.beginPath()
      ctx.arc(ballX, ballY, BALL_RADIUS / 2, 0, Math.PI * 2)
      ctx.fill()
      
      ctx.shadowBlur = 0
    }
  }

  // Animate ball drop
  const animateBall = async () => {
    if (!canvasRef.current || !pathJson) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    setIsAnimating(true)

    const decisions = pathJson.decisions
    // Force ball to start at the top center of the pyramid
    const startX = CANVAS_WIDTH / 2
    let currentX = startX
    let currentY = TOP_MARGIN - 30

    if (isGoldenBall) {
      soundManager.playGoldenBallSound()
    }

    // Animation Loop
    for (let r = 0; r < rows; r++) {
      const decision = decisions[r]
      
      const currentRowPegs = r + 1
      const nextRowPegs = r + 2
      
      const frameCount = 16 // Speed
      const stepY = (getPegPosition(r+1, 0).y - getPegPosition(r, 0).y) / frameCount
      const stepX = (decision === "R" ? 15 : -15) / frameCount // Half-width of peg spacing
      
      for (let f = 0; f < frameCount; f++) {
         currentY += stepY
         
         currentX += stepX * (f / frameCount * 2) 
         
         drawBoard(ctx, currentX, currentY)
         await new Promise(r => requestAnimationFrame(r))
      }
      
      soundManager.playPegTick()
    }

    const binIndex = pathJson.binIndex
    const finalX = SIDE_MARGIN + binIndex * BIN_WIDTH + BIN_WIDTH / 2
    const finalY = CANVAS_HEIGHT - BIN_HEIGHT / 2
    
    
    for(let i=0; i<10; i++) {
        currentY += (finalY - currentY) * 0.2
        currentX += (finalX - currentX) * 0.1
        drawBoard(ctx, currentX, currentY)
        await new Promise(r => requestAnimationFrame(r))
    }
    
    
    drawBoard(ctx)

    
    soundManager.playWinSound(payoutMultiplier)
    confetti({
      particleCount: isGoldenBall ? 200 : 100,
      spread: 70,
      origin: { y: 0.8 },
      colors: isGoldenBall ? ["#FFD700", "#FFA500"] : ["#ff00ff", "#00ffff"],
    })

    setIsAnimating(false)
    onAnimationComplete(binIndex)
  }

  // Initial draw
  useEffect(() => {
    if (canvasRef.current) {
      drawBoard(canvasRef.current.getContext("2d")!)
    }
  }, [rows, dropColumn, pathJson]) // Redraw when these change (and on mount)

  useEffect(() => {
    if (pathJson && !isAnimating) {
      animateBall()
    }
  }, [pathJson])

  return (
    <div className="flex justify-center py-4">
      <div className="relative p-1 rounded-xl bg-gradient-to-b from-slate-800 to-slate-900 shadow-2xl shadow-purple-900/20 border border-slate-700">
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="rounded-lg bg-slate-950"
          />
      </div>
    </div>
  )
}
