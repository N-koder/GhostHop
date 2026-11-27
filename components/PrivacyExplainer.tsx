import React from 'react';
import { ShieldCheck, EyeOff, Shuffle, ArrowRight, Zap, Lock } from 'lucide-react';

export const PrivacyExplainer: React.FC = () => {
  return (
    <section className="w-full max-w-5xl mx-auto py-12 px-4">
      {/* Title */}
      <div className="text-center space-y-2 mb-10">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-privacyGreen/10 border border-privacyGreen/30 text-privacyGreen text-xs font-mono">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>THE HUSHER PRIVACY PIPELINE</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          How Your Funds Become Untraceable
        </h2>
        <p className="text-sm text-gray-400 max-w-2xl mx-auto">
          Public blockchains (BTC, ETH, SOL) record every transaction forever. Husher uses a multi-hop cryptographic airlock to eliminate the connection between sender and receiver.
        </p>
      </div>

      {/* Visual Pipeline Comparison */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Conventional Bridges (Traceable) */}
        <div className="p-6 rounded-2xl bg-card/60 border border-red-500/20 space-y-4">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-red-400 font-bold uppercase tracking-wider">
              Standard Bridges & Swaps
            </span>
            <span className="text-red-400/80">100% Traceable</span>
          </div>

          <div className="space-y-3 font-mono text-xs">
            <div className="p-3 rounded-xl bg-background border border-cardBorder text-gray-300">
              1. Your Personal Wallet A (Public Ledger)
            </div>
            <div className="text-center text-gray-500">↓ Public On-Chain Tx</div>
            <div className="p-3 rounded-xl bg-background border border-cardBorder text-gray-300">
              2. Bridge Contract / Centralized Custody
            </div>
            <div className="text-center text-gray-500">↓ Public On-Chain Tx</div>
            <div className="p-3 rounded-xl bg-background border border-cardBorder text-gray-300">
              3. Destination Wallet B (Direct Chainlink Recorded)
            </div>
          </div>

          <p className="text-xs text-gray-400 pt-2 border-t border-cardBorder/60">
            ❌ Chainalysis, Arkham, and regulators easily trace Wallet A directly to Wallet B using transaction graph heuristics.
          </p>
        </div>

        {/* Husher Multi-Hop Privacy (Untraceable) */}
        <div className="p-6 rounded-2xl bg-card border border-privacyGreen/40 space-y-4 neon-glow-green/10">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-privacyGreen font-bold uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" /> Husher Privacy Tunnel
            </span>
            <span className="text-privacyGreen font-bold">Mathematical Blindspot</span>
          </div>

          <div className="space-y-3 font-mono text-xs">
            <div className="p-3 rounded-xl bg-background border border-cardBorder text-gray-300">
              1. Deposit from Source Wallet (BTC/SOL/USDT)
            </div>
            <div className="text-center text-privacyGreen">↓ Automatic Entry Swap</div>
            
            {/* The Monero Black Hole */}
            <div className="p-3.5 rounded-xl bg-orange-500/10 border border-orange-500/40 text-orange-300 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <span>ɱ Monero RingCT Privacy Shield</span>
              </div>
              <div className="text-[11px] text-orange-200/80 font-sans">
                Sender, receiver, and amount are mathematically hidden. Chain of custody hits an absolute cryptographic wall.
              </div>
            </div>

            <div className="text-center text-privacyGreen">↓ Randomized Timing Delay + Clean Exit</div>
            <div className="p-3 rounded-xl bg-background border border-cardBorder text-gray-300">
              2. Clean Payout to Fresh Wallet (Zero Link to Source)
            </div>
          </div>

          <p className="text-xs text-gray-300 pt-2 border-t border-cardBorder/60">
            ✓ The entry liquidity provider never knows the destination. The exit provider never knows the source. Zero logs kept.
          </p>
        </div>
      </div>

      {/* 3 Pillars */}
      <div className="grid sm:grid-cols-3 gap-4 mt-8">
        <div className="p-4 rounded-xl bg-card/60 border border-cardBorder space-y-1.5">
          <div className="w-8 h-8 rounded-lg bg-accent/10 border border-accent/30 flex items-center justify-center text-accent">
            <EyeOff className="w-4 h-4" />
          </div>
          <h4 className="text-sm font-bold text-white">No KYC / No Accounts</h4>
          <p className="text-xs text-gray-400">
            No emails, no passwords, no phone numbers, and no cookies. Instant swaps with pure wallet-to-wallet execution.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-card/60 border border-cardBorder space-y-1.5">
          <div className="w-8 h-8 rounded-lg bg-privacyGreen/10 border border-privacyGreen/30 flex items-center justify-center text-privacyGreen">
            <Shuffle className="w-4 h-4" />
          </div>
          <h4 className="text-sm font-bold text-white">Timing De-correlation</h4>
          <p className="text-xs text-gray-400">
            Defeats timestamp clustering attacks by delaying and batching the outbound hop across independent liquidity pools.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-card/60 border border-cardBorder space-y-1.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-400/10 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
            <Lock className="w-4 h-4" />
          </div>
          <h4 className="text-sm font-bold text-white">Zero-Knowledge Database</h4>
          <p className="text-xs text-gray-400">
            Orders are kept strictly in volatile RAM and automatically purged minutes after completion.
          </p>
        </div>
      </div>
    </section>
  );
};
