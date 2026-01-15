// GET /api/rounds?limit=20
// Fetch recent rounds for session log

import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const limitStr = searchParams.get("limit") || "20"
    const limit = Math.min(Number.parseInt(limitStr, 10), 100) // Max 100

    const rounds = await prisma.round.findMany({
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        createdAt: true,
        status: true,
        commitHex: true,
        binIndex: true,
        payoutMultiplier: true,
        betCents: true,
      },
    })

    return NextResponse.json(rounds)
  } catch (error) {
    console.error("Error fetching rounds:", error)
    return NextResponse.json({ error: "Failed to fetch rounds" }, { status: 500 })
  }
}
