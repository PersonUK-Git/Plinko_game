// Unit tests for the game engine
import {
  XorShift32,
  sha256,
  computeCommitHex,
  computeCombinedSeed,
  generatePegMap,
  computePegMapHash,
  calculatePath,
  getPayoutMultiplier,
  computeRound,
} from "../game-engine"

describe("Game Engine", () => {
  // Test Vector from assignment
  const TEST_VECTOR = {
    rows: 12,
    serverSeed: "b2a5f3f32a4d9c6ee7a8c1d33456677890abcdeffedcba0987654321ffeeddcc",
    nonce: "42",
    clientSeed: "candidate-hello",
    dropColumn: 6,
    expectedCommitHex: "bb9acdc67f3f18f3345236a01f0e5072596657a9005c7d8a22cff061451a6b34",
    expectedCombinedSeed: "e1dddf77de27d395ea2be2ed49aa2a59bd6bf12ee8d350c16c008abd406c07e0",
    expectedFirstFiveRands: [0.1106166649, 0.7625129214, 0.0439292176, 0.4578678815, 0.3438999297],
    expectedBinIndex: 6,
  }

  describe("XorShift32 PRNG", () => {
    it("should generate deterministic sequence", () => {
      const prng = new XorShift32(0x12345678)
      const first = prng.next()
      const second = prng.next()

      expect(first).toBeDefined()
      expect(second).toBeDefined()
      expect(first).not.toBe(second)

      // Reset with same seed
      const prng2 = new XorShift32(0x12345678)
      expect(prng2.next()).toBe(first)
      expect(prng2.next()).toBe(second)
    })

    it("should produce rand() in [0, 1)", () => {
      const prng = new XorShift32(42)
      for (let i = 0; i < 100; i++) {
        const r = prng.rand()
        expect(r).toBeGreaterThanOrEqual(0)
        expect(r).toBeLessThan(1)
      }
    })

    it("should match test vector first 5 values", () => {
      const seedBytes = TEST_VECTOR.expectedCombinedSeed.substring(0, 8)
      const seed = Number.parseInt(seedBytes, 16)
      const prng = new XorShift32(seed)

      const rands = []
      for (let i = 0; i < 5; i++) {
        rands.push(prng.rand())
      }

      // Allow small floating point differences
      for (let i = 0; i < 5; i++) {
        expect(Math.abs(rands[i] - TEST_VECTOR.expectedFirstFiveRands[i])).toBeLessThan(0.00001)
      }
    })
  })

  describe("SHA256 Hashing", () => {
    it("should produce consistent hashes", () => {
      const hash1 = sha256("test")
      const hash2 = sha256("test")
      expect(hash1).toBe(hash2)
    })

    it("should match test vector commitHex", () => {
      const computed = computeCommitHex(TEST_VECTOR.serverSeed, TEST_VECTOR.nonce)
      expect(computed).toBe(TEST_VECTOR.expectedCommitHex)
    })

    it("should match test vector combinedSeed", () => {
      const computed = computeCombinedSeed(TEST_VECTOR.serverSeed, TEST_VECTOR.clientSeed, TEST_VECTOR.nonce)
      expect(computed).toBe(TEST_VECTOR.expectedCombinedSeed)
    })
  })

  describe("Peg Map Generation", () => {
    it("should generate correct number of pegs per row", () => {
      const seedBytes = TEST_VECTOR.expectedCombinedSeed.substring(0, 8)
      const seed = Number.parseInt(seedBytes, 16)
      const prng = new XorShift32(seed)

      const pegMap = generatePegMap(prng, 12)

      for (let r = 0; r < 12; r++) {
        expect(pegMap[r]).toHaveLength(r + 1)
      }
    })

    it("should have leftBias in [0.4, 0.6]", () => {
      const prng = new XorShift32(42)
      const pegMap = generatePegMap(prng, 12)

      for (let r = 0; r < 12; r++) {
        for (const peg of pegMap[r]) {
          expect(peg.leftBias).toBeGreaterThanOrEqual(0.4)
          expect(peg.leftBias).toBeLessThanOrEqual(0.6)
        }
      }
    })

    it("should compute stable pegMapHash", () => {
      const seedBytes = TEST_VECTOR.expectedCombinedSeed.substring(0, 8)
      const seed = Number.parseInt(seedBytes, 16)
      const prng = new XorShift32(seed)

      const pegMap = generatePegMap(prng, 12)
      const hash1 = computePegMapHash(pegMap)
      const hash2 = computePegMapHash(pegMap)

      expect(hash1).toBe(hash2)
    })
  })

  describe("Path Calculation", () => {
    it("should produce valid binIndex 0-12", () => {
      const seedBytes = TEST_VECTOR.expectedCombinedSeed.substring(0, 8)
      const seed = Number.parseInt(seedBytes, 16)
      const prng = new XorShift32(seed)

      // Generate peg map first (consumes some PRNG calls)
      generatePegMap(prng, 12)

      // Now calculate path
      const prng2 = new XorShift32(seed)
      const pegMap = generatePegMap(prng2, 12)
      const path = calculatePath(prng2, pegMap, TEST_VECTOR.dropColumn, 12)

      expect(path.binIndex).toBeGreaterThanOrEqual(0)
      expect(path.binIndex).toBeLessThanOrEqual(12)
    })

    it("should have correct number of decisions", () => {
      const seedBytes = TEST_VECTOR.expectedCombinedSeed.substring(0, 8)
      const seed = Number.parseInt(seedBytes, 16)
      const prng = new XorShift32(seed)

      const pegMap = generatePegMap(prng, 12)
      const path = calculatePath(prng, pegMap, 6, 12)

      expect(path.decisions).toHaveLength(12)
      expect(path.decisions.every((d) => d === "L" || d === "R")).toBe(true)
    })
  })

  describe("Payout Multiplier", () => {
    it("should return valid multipliers", () => {
      for (let bin = 0; bin <= 12; bin++) {
        const multiplier = getPayoutMultiplier(bin)
        expect(multiplier).toBeGreaterThan(0)
      }
    })

    it("should have higher multipliers at edges", () => {
      const center = getPayoutMultiplier(6)
      const edge = getPayoutMultiplier(0)

      expect(edge).toBeGreaterThan(center)
    })
  })

  describe("Full Round Computation", () => {
    it("should match test vector", () => {
      const result = computeRound(
        TEST_VECTOR.serverSeed,
        TEST_VECTOR.nonce,
        TEST_VECTOR.clientSeed,
        TEST_VECTOR.dropColumn,
        12,
      )

      expect(result.commitHex).toBe(TEST_VECTOR.expectedCommitHex)
      expect(result.combinedSeed).toBe(TEST_VECTOR.expectedCombinedSeed)
      expect(result.binIndex).toBe(TEST_VECTOR.expectedBinIndex)
    })

    it("should produce deterministic results", () => {
      const result1 = computeRound(
        TEST_VECTOR.serverSeed,
        TEST_VECTOR.nonce,
        TEST_VECTOR.clientSeed,
        TEST_VECTOR.dropColumn,
      )

      const result2 = computeRound(
        TEST_VECTOR.serverSeed,
        TEST_VECTOR.nonce,
        TEST_VECTOR.clientSeed,
        TEST_VECTOR.dropColumn,
      )

      expect(result1.commitHex).toBe(result2.commitHex)
      expect(result1.combinedSeed).toBe(result2.combinedSeed)
      expect(result1.pegMapHash).toBe(result2.pegMapHash)
      expect(result1.binIndex).toBe(result2.binIndex)
    })

    it("should produce different results for different inputs", () => {
      const result1 = computeRound(TEST_VECTOR.serverSeed, TEST_VECTOR.nonce, "seed1", 6)
      const result2 = computeRound(TEST_VECTOR.serverSeed, TEST_VECTOR.nonce, "seed2", 6)

      expect(result1.combinedSeed).not.toBe(result2.combinedSeed)
      expect(result1.binIndex).not.toBe(result2.binIndex) // Usually
    })
  })
})
