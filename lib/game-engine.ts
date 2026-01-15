// Core game logic: PRNG, hashing, peg map generation, and path calculation

import CryptoJS from "crypto-js"

// ===== PRNG (xorshift32) =====
export class XorShift32 {
  private state: number

  constructor(seed: number) {
    this.state = seed >>> 0 // Ensure 32-bit unsigned
  }

  next(): number {
    let x = this.state
    x ^= (x << 13) >>> 0
    x ^= (x >> 17) >>> 0
    x ^= (x << 5) >>> 0
    this.state = x >>> 0
    return x >>> 0
  }

  // Returns value in [0, 1)
  rand(): number {
    return (this.next() >>> 0) / 0x100000000
  }
}

// ===== Hashing =====
export function sha256(data: string): string {
  return CryptoJS.SHA256(data).toString()
}

// ===== Combiners =====
export function computeCommitHex(serverSeed: string, nonce: string): string {
  return sha256(`${serverSeed}:${nonce}`)
}

export function computeCombinedSeed(serverSeed: string, clientSeed: string, nonce: string): string {
  return sha256(`${serverSeed}:${clientSeed}:${nonce}`)
}

// ===== Peg Generation =====
export interface Peg {
  leftBias: number
}

export interface PegMap {
  [row: number]: Peg[]
}

export function generatePegMap(prng: XorShift32, rows: number): PegMap {
  const pegMap: PegMap = {}

  for (let r = 0; r < rows; r++) {
    pegMap[r] = []
    for (let p = 0; p <= r; p++) {
      // leftBias ∈ [0.4, 0.6]
      // formula: 0.5 + (rand() - 0.5) * 0.2
      const rand = prng.rand()
      const bias = 0.5 + (rand - 0.5) * 0.2
      // Round to 6 decimals for stability
      pegMap[r].push({ leftBias: Math.round(bias * 1000000) / 1000000 })
    }
  }

  return pegMap
}

export function computePegMapHash(pegMap: PegMap): string {
  return sha256(JSON.stringify(pegMap))
}

// ===== Path Calculation =====
export interface GamePath {
  decisions: string[] // Array of 'L' or 'R'
  binIndex: number
}

export function calculatePath(prng: XorShift32, pegMap: PegMap, dropColumn: number, rows: number): GamePath {
  const decisions: string[] = []
  let pos = 0 // Current position (number of Right moves)

  for (let r = 0; r < rows; r++) {
    const pegIndex = Math.min(pos, r)
    const peg = pegMap[r][pegIndex]
    if (!peg) throw new Error(`Peg not found at row ${r}, index ${pegIndex}`)

    // Apply drop column bias adjustment
    const adj = (dropColumn - Math.floor(rows / 2)) * 0.01
    const biasAdjusted = Math.max(0, Math.min(1, peg.leftBias + adj))

    const rnd = prng.rand()
    if (rnd < biasAdjusted) {
      decisions.push("L")
    } else {
      decisions.push("R")
      pos += 1
    }
  }

  return {
    decisions,
    binIndex: pos,
  }
}

// ===== Payout Calculation =====
// Symmetric paytable: edges get higher multipliers
export function getPayoutMultiplier(binIndex: number): number {
  const payTable: { [key: number]: number } = {
    0: 14.0,
    1: 7.0,
    2: 4.0,
    3: 2.5,
    4: 1.5,
    5: 1.2,
    6: 1.0,
    7: 1.0,
    8: 1.2,
    9: 1.5,
    10: 2.5,
    11: 4.0,
    12: 7.0,
    13: 14.0,
  }
  return payTable[binIndex] ?? 1.0
}

// ===== Full Round Computation =====
export interface RoundResult {
  commitHex: string
  combinedSeed: string
  pegMapHash: string
  pegMap: PegMap
  binIndex: number
  payoutMultiplier: number
  pathJson: object
}

export function computeRound(
  serverSeed: string,
  nonce: string,
  clientSeed: string,
  dropColumn: number,
  rows = 12,
): RoundResult {
  // Compute commit and combined seed
  const commitHex = computeCommitHex(serverSeed, nonce)
  const combinedSeed = computeCombinedSeed(serverSeed, clientSeed, nonce)

  // Initialize PRNG from first 4 bytes of combinedSeed (big-endian)
  const seedBytes = combinedSeed.substring(0, 8) // First 32 bits
  const seed = Number.parseInt(seedBytes, 16)
  const prng = new XorShift32(seed)

  // Generate peg map
  const pegMap = generatePegMap(prng, rows)
  const pegMapHash = computePegMapHash(pegMap)

  // Calculate path
  const gameResult = calculatePath(prng, pegMap, dropColumn, rows)

  // Get payout multiplier
  const payoutMultiplier = getPayoutMultiplier(gameResult.binIndex)

  return {
    commitHex,
    combinedSeed,
    pegMapHash,
    pegMap,
    binIndex: gameResult.binIndex,
    payoutMultiplier,
    pathJson: {
      decisions: gameResult.decisions,
      binIndex: gameResult.binIndex,
    },
  }
}
