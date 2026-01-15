// POST /api/rounds/:id/reveal
// Reveal the server seed and transition to REVEALED status

import { type NextRequest, NextResponse } from "next/server"
import  { prisma } from "@/lib/db"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params

    const round = await prisma.round.findUnique({ where: { id } })
    if (!round) {
      return NextResponse.json({ error: "Round not found" }, { status: 404 })
    }

    // Update to REVEALED status
    const updatedRound = await prisma.round.update({
      where: { id },
      data: {
        status: "REVEALED",
        revealedAt: new Date(),
      },
    })

    // Return the revealed seed and full round data
    return NextResponse.json({
      roundId: updatedRound.id,
      serverSeed: updatedRound.serverSeed,
      commitHex: updatedRound.commitHex,
      nonce: updatedRound.nonce,
      clientSeed: updatedRound.clientSeed,
      combinedSeed: updatedRound.combinedSeed,
      pegMapHash: updatedRound.pegMapHash,
      binIndex: updatedRound.binIndex,
      payoutMultiplier: updatedRound.payoutMultiplier,
      betCents: updatedRound.betCents,
      dropColumn: updatedRound.dropColumn,
      pathJson: updatedRound.pathJson,
    })
  } catch (error) {
    console.error("Error revealing round:", error)
    return NextResponse.json({ error: "Failed to reveal round" }, { status: 500 })
  }
}
