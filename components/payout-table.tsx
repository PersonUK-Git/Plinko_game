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
    <div className="w-full">
      <h3 className="text-sm font-semibold mb-3 text-slate-400 uppercase tracking-wider">Payout Multipliers</h3>

      <div className="grid grid-cols-7 gap-2">
        {Object.entries(PAYOUT_TABLE).map(([bin, multiplier]) => {
           const isLanded = Number(bin) === binIndex
           const distanceFromCenter = Math.abs(Number(bin) - 6)
           const isHigh = distanceFromCenter > 4
           
           return (
              <div
                key={bin}
                className={`text-center p-2 rounded border transition-all duration-300 ${
                  isLanded
                    ? "border-green-400 bg-green-500/20 shadow-[0_0_15px_rgba(74,222,128,0.3)] scale-110 z-10"
                    : "border-slate-800 bg-slate-950/50 hover:border-slate-700"
                }`}
              >
                <div className="text-[10px] font-mono text-slate-500 mb-1">Bin {bin}</div>
                <div className={`text-sm font-bold ${
                    isLanded ? "text-green-300" : 
                    isHigh ? "text-pink-400" : "text-yellow-400"
                }`}>
                    {multiplier.toFixed(1)}x
                </div>
              </div>
           )
        })}
      </div>

      {payoutMultiplier && binIndex !== undefined && (
        <div className="mt-4 p-3 bg-green-900/20 border border-green-500/30 rounded animate-pulse">
          <p className="text-sm text-green-300 text-center">
            🎉 Landed in <strong>Bin {binIndex}</strong> &bull; {" "}
            <strong className="text-lg text-green-400 drop-shadow-md">{payoutMultiplier.toFixed(1)}x</strong> PAYOUT!
          </p>
        </div>
      )}
    </div>
  )
}
