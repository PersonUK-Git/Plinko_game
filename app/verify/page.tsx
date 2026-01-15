"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import Link from "next/link"

interface VerificationResult {
  computed: {
    commitHex: string
    combinedSeed: string
    pegMapHash: string
    binIndex: number
    payoutMultiplier: number
  }
  match: boolean | null
  stored: any
}

export default function VerifyPage() {
  const [serverSeed, setServerSeed] = useState("")
  const [clientSeed, setClientSeed] = useState("")
  const [nonce, setNonce] = useState("")
  const [dropColumn, setDropColumn] = useState("6")
  const [roundId, setRoundId] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState<VerificationResult | null>(null)
  const [error, setError] = useState("")

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")
    setResult(null)

    try {
      const params = new URLSearchParams({
        serverSeed,
        clientSeed,
        nonce,
        dropColumn,
      })

      if (roundId) {
        params.append("roundId", roundId)
      }

      const res = await fetch(`/api/verify?${params}`)
      if (!res.ok) {
        const errorData = await res.json()
        setError(errorData.error || "Verification failed")
        return
      }

      const data = await res.json()
      setResult(data)
    } catch (err) {
      setError("Failed to verify round")
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-blue-50 to-indigo-100">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-gray-900">Verify a Round</h1>
          <p className="text-gray-600 mt-2">Prove the fairness of your Plinko game outcome</p>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <Link href="/" className="text-blue-600 hover:underline font-medium mb-6 inline-block">
          ← Back to Game
        </Link>

        <Card className="p-8 bg-white shadow-lg">
          <form onSubmit={handleVerify} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Server Seed (hex)</label>
                <input
                  type="text"
                  value={serverSeed}
                  onChange={(e) => setServerSeed(e.target.value)}
                  placeholder="b2a5f3f32a4d9c6ee7a8c1d33456677890abcdeffedcba0987654321ffeeddcc"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md font-mono text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Client Seed</label>
                <input
                  type="text"
                  value={clientSeed}
                  onChange={(e) => setClientSeed(e.target.value)}
                  placeholder="candidate-hello"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Nonce (hex)</label>
                <input
                  type="text"
                  value={nonce}
                  onChange={(e) => setNonce(e.target.value)}
                  placeholder="42"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md font-mono text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Drop Column (0-12)</label>
                <input
                  type="number"
                  min="0"
                  max="12"
                  value={dropColumn}
                  onChange={(e) => setDropColumn(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Round ID (optional)</label>
              <input
                type="text"
                value={roundId}
                onChange={(e) => setRoundId(e.target.value)}
                placeholder="Leave empty to just compute, or enter ID to verify against stored data"
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>

            <Button type="submit" disabled={isLoading} size="lg" className="w-full">
              {isLoading ? "Verifying..." : "Verify Round"}
            </Button>
          </form>
        </Card>

        {error && (
          <Card className="p-4 bg-red-50 border-red-200 shadow-lg mt-6">
            <p className="text-red-700 font-medium">Error: {error}</p>
          </Card>
        )}

        {result && (
          <div className="mt-6 space-y-4">
            {/* Match Status */}
            {result.match !== null && (
              <Card
                className={`p-6 shadow-lg border-2 ${
                  result.match ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"
                }`}
              >
                <h3 className="text-lg font-bold mb-2">
                  {result.match ? "✅ Verification Passed" : "❌ Verification Failed"}
                </h3>
                <p className={result.match ? "text-green-700" : "text-red-700"}>
                  {result.match
                    ? "The computed result matches the stored data. This round is provably fair."
                    : "The computed result does not match the stored data. Something is wrong."}
                </p>
              </Card>
            )}

            {/* Computed Values */}
            <Card className="p-6 bg-white shadow-lg">
              <h3 className="text-lg font-bold mb-4 text-gray-900">Computed Values</h3>
              <div className="space-y-3">
                <div className="p-3 bg-gray-50 rounded border border-gray-200">
                  <p className="text-xs font-medium text-gray-600">commitHex</p>
                  <p className="text-sm font-mono text-gray-900 break-all">{result.computed.commitHex}</p>
                </div>

                <div className="p-3 bg-gray-50 rounded border border-gray-200">
                  <p className="text-xs font-medium text-gray-600">combinedSeed</p>
                  <p className="text-sm font-mono text-gray-900 break-all">{result.computed.combinedSeed}</p>
                </div>

                <div className="p-3 bg-gray-50 rounded border border-gray-200">
                  <p className="text-xs font-medium text-gray-600">pegMapHash</p>
                  <p className="text-sm font-mono text-gray-900 break-all">{result.computed.pegMapHash}</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-gray-50 rounded border border-gray-200">
                    <p className="text-xs font-medium text-gray-600">Bin Index</p>
                    <p className="text-lg font-bold text-gray-900">{result.computed.binIndex}</p>
                  </div>

                  <div className="p-3 bg-gray-50 rounded border border-gray-200">
                    <p className="text-xs font-medium text-gray-600">Payout Multiplier</p>
                    <p className="text-lg font-bold text-gray-900">{result.computed.payoutMultiplier.toFixed(1)}x</p>
                  </div>
                </div>
              </div>
            </Card>

            {/* Stored Values (if roundId provided) */}
            {result.stored && (
              <Card className="p-6 bg-white shadow-lg">
                <h3 className="text-lg font-bold mb-4 text-gray-900">Stored Values</h3>
                <div className="space-y-3">
                  <div className="p-3 bg-blue-50 rounded border border-blue-200">
                    <p className="text-xs font-medium text-blue-600">commitHex</p>
                    <p className="text-sm font-mono text-blue-900 break-all">{result.stored.commitHex}</p>
                  </div>

                  <div className="p-3 bg-blue-50 rounded border border-blue-200">
                    <p className="text-xs font-medium text-blue-600">combinedSeed</p>
                    <p className="text-sm font-mono text-blue-900 break-all">{result.stored.combinedSeed}</p>
                  </div>

                  <div className="p-3 bg-blue-50 rounded border border-blue-200">
                    <p className="text-xs font-medium text-blue-600">pegMapHash</p>
                    <p className="text-sm font-mono text-blue-900 break-all">{result.stored.pegMapHash}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-blue-50 rounded border border-blue-200">
                      <p className="text-xs font-medium text-blue-600">Bin Index</p>
                      <p className="text-lg font-bold text-blue-900">{result.stored.binIndex}</p>
                    </div>
                  </div>
                </div>
              </Card>
            )}

            {/* Test Vector Info */}
            <Card className="p-6 bg-indigo-50 border border-indigo-200 shadow-lg">
              <h3 className="font-bold text-indigo-900 mb-2">Test Vector</h3>
              <p className="text-sm text-indigo-800 mb-3">
                To test with the assignment's reference test vector, use these values:
              </p>
              <button
                onClick={() => {
                  setServerSeed("b2a5f3f32a4d9c6ee7a8c1d33456677890abcdeffedcba0987654321ffeeddcc")
                  setClientSeed("candidate-hello")
                  setNonce("42")
                  setDropColumn("6")
                  setRoundId("")
                }}
                className="text-blue-600 hover:underline font-medium text-sm"
              >
                Load Test Vector
              </button>
            </Card>
          </div>
        )}
      </main>
    </div>
  )
}
