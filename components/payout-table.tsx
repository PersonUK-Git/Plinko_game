"use client"

import type React from "react"
import { Card } from "@/components/ui/card"

interface PayoutTableProps {
  payoutMultiplier?: number
  binIndex?: number
}

const PAYOUT_TABLE: { [key: number]: number } = {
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

export const PayoutTable: React.FC<PayoutTableProps> = ({ payoutMultiplier, binIndex }) => {
  return (
    <Card className="p-4 bg-white shadow-lg">
      <h3 className="text-lg font-semibold mb-4 text-gray-900">Payout Multipliers</h3>

      <div className="grid grid-cols-7 gap-2">
        {Object.entries(PAYOUT_TABLE).map(([bin, multiplier]) => (
          <div
            key={bin}
            className={`text-center p-2 rounded border-2 ${
              Number(bin) === binIndex ? "border-yellow-500 bg-yellow-100" : "border-gray-200 bg-gray-50"
            }`}
          >
            <div className="text-xs font-medium text-gray-600">Bin {bin}</div>
            <div className="text-sm font-bold text-gray-900">{multiplier.toFixed(1)}x</div>
          </div>
        ))}
      </div>

      {payoutMultiplier && binIndex !== undefined && (
        <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded">
          <p className="text-sm text-gray-700">
            Landed in <strong>bin {binIndex}</strong> -{" "}
            <strong className="text-green-600">{payoutMultiplier.toFixed(1)}x</strong> payout!
          </p>
        </div>
      )}
    </Card>
  )
}
