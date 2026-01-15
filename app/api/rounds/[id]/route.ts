// GET /api/rounds/:id
// Fetch full round details for UI and verifier

import { type NextRequest, NextResponse } from "next/server"
import { prisma }from "@/lib/db"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params

    const round = await prisma.round.findUnique({ where: { id } })
    if (!round) {
      return NextResponse.json({ error: "Round not found" }, { status: 404 })
    }

    // Don't reveal serverSeed unless status is REVEALED
    const response: any = {
      roundId: round.id,
      commitHex: round.commitHex,
      nonce: round.nonce,
      clientSeed: round.clientSeed,
      combinedSeed: round.combinedSeed,
      pegMapHash: round.pegMapHash,
      pegMap: round.pegMapJson,
      binIndex: round.binIndex,
      payoutMultiplier: round.payoutMultiplier,
      betCents: round.betCents,
      dropColumn: round.dropColumn,
      pathJson: round.pathJson,
      status: round.status,
      createdAt: round.createdAt,
      revealedAt: round.revealedAt,
    }

    if (round.status === "REVEALED") {
      response.serverSeed = round.serverSeed
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error("Error fetching round:", error)
    return NextResponse.json({ error: "Failed to fetch round" }, { status: 500 })
  }
}
