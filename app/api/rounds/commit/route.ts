// POST /api/rounds/commit
// Creates a new round with server seed and commit hash

import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { computeCommitHex } from "@/lib/game-engine"
import { randomBytes } from "crypto"

export async function POST(request: NextRequest) {
  try {
    // Generate random serverSeed and nonce
    const serverSeed = randomBytes(32).toString("hex")
    const nonce = randomBytes(16).toString("hex")

    // Compute commitHex
    const commitHex = computeCommitHex(serverSeed, nonce)

    // Create round in DB
    const round = await prisma.round.create({
      data: {
        nonce,
        commitHex,
        serverSeed, // We store it but don't reveal it yet
        clientSeed: "", // Will be set when round starts
        combinedSeed: "", // Will be computed when round starts
        pegMapHash: "",
        dropColumn: 0,
        binIndex: 0,
        payoutMultiplier: 1.0,
        betCents: 0,
        pathJson: {},
        status: "CREATED",
      },
    })

    // Only return commitHex and nonce to client (not serverSeed)
    return NextResponse.json(
      {
        roundId: round.id,
        commitHex: round.commitHex,
        nonce: round.nonce,
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Error creating round:", error)
    return NextResponse.json({ error: "Failed to create round" }, { status: 500 })
  }
}
