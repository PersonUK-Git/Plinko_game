// POST /api/rounds/:id/start
// Start the round: compute combined seed, generate peg map, calculate path

import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { computeRound } from "@/lib/game-engine"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const { clientSeed, betCents, dropColumn } = body

    // Validate inputs
    if (!clientSeed || typeof betCents !== "number" || typeof dropColumn !== "number") {
      return NextResponse.json({ error: "Invalid inputs" }, { status: 400 })
    }

    if (dropColumn < 0 || dropColumn > 12) {
      return NextResponse.json({ error: "Drop column must be 0-12" }, { status: 400 })
    }

    // Fetch the round
    const round = await prisma.round.findUnique({ where: { id } })
    if (!round) {
      return NextResponse.json({ error: "Round not found" }, { status: 404 })
    }

    if (!round.serverSeed) {
      return NextResponse.json({ error: "Round has no server seed" }, { status: 400 })
    }

    // Compute the round
    const result = computeRound(round.serverSeed, round.nonce, clientSeed, dropColumn, 12)

    // Convert pegMap to array format for JSON storage
    const pegMapArray = Object.values(result.pegMap).map(row => row.map(peg => peg.leftBias))

    // Update round in DB
    const updatedRound = await prisma.round.update({
      where: { id },
      data: {
        clientSeed,
        betCents,
        dropColumn,
        combinedSeed: result.combinedSeed,
        pegMapHash: result.pegMapHash,
        pegMapJson: pegMapArray,
        binIndex: result.binIndex,
        payoutMultiplier: result.payoutMultiplier,
        pathJson: result.pathJson,
        status: "STARTED",
      },
    })

    // Return game state (but NOT serverSeed yet)
    return NextResponse.json({
      roundId: updatedRound.id,
      pegMapHash: updatedRound.pegMapHash,
      rows: 12,
      binIndex: updatedRound.binIndex,
      payoutMultiplier: updatedRound.payoutMultiplier,
      pathJson: updatedRound.pathJson,
    })
  } catch (error) {
    console.error("Error starting round:", error)
    return NextResponse.json({ error: "Failed to start round" }, { status: 500 })
  }
}
