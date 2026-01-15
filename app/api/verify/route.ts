// GET /api/verify?serverSeed=...&clientSeed=...&nonce=...&dropColumn=...
// Public verifier endpoint: recompute round outcome and verify against stored data

import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { computeRound } from "@/lib/game-engine"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const serverSeed = searchParams.get("serverSeed")
    const clientSeed = searchParams.get("clientSeed")
    const nonce = searchParams.get("nonce")
    const dropColumnStr = searchParams.get("dropColumn")
    const roundId = searchParams.get("roundId")

    if (!serverSeed || !clientSeed || !nonce || !dropColumnStr) {
      return NextResponse.json(
        { error: "Missing required parameters: serverSeed, clientSeed, nonce, dropColumn" },
        { status: 400 },
      )
    }

    const dropColumn = Number.parseInt(dropColumnStr, 10)
    if (Number.isNaN(dropColumn) || dropColumn < 0 || dropColumn > 12) {
      return NextResponse.json({ error: "Invalid dropColumn" }, { status: 400 })
    }

    // Compute the round
    const computed = computeRound(serverSeed, nonce, clientSeed, dropColumn, 12)

    // If roundId provided, verify against stored data
    const verification = {
      computed,
      match: null as boolean | null,
      stored: null as any,
    }

    if (roundId) {
      const storedRound = await prisma.round.findUnique({ where: { id: roundId } })
      if (!storedRound) {
        return NextResponse.json({ error: "Round not found" }, { status: 404 })
      }

      verification.stored = {
        commitHex: storedRound.commitHex,
        combinedSeed: storedRound.combinedSeed,
        pegMapHash: storedRound.pegMapHash,
        binIndex: storedRound.binIndex,
      }

      verification.match =
        computed.commitHex === storedRound.commitHex &&
        computed.combinedSeed === storedRound.combinedSeed &&
        computed.pegMapHash === storedRound.pegMapHash &&
        computed.binIndex === storedRound.binIndex
    }

    return NextResponse.json(verification)
  } catch (error) {
    console.error("Error verifying round:", error)
    return NextResponse.json({ error: "Verification failed" }, { status: 500 })
  }
}
