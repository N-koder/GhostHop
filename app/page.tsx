'use client';

import React, { useState } from 'react';
import { Navbar } from '@/components/Navbar';
import { SwapWidget } from '@/components/SwapWidget';
import { OrderTracker } from '@/components/OrderTracker';
import { PrivacyExplainer } from '@/components/PrivacyExplainer';
import { SwapOrder } from '@/types/swap';
import { ShieldCheck, Shield, Cpu, Lock, ArrowRight, Zap, RefreshCw } from 'lucide-react';

export default function Home() {
  const [activeOrder, setActiveOrder] = useState<SwapOrder | null>(null);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Navbar */}
      <Navbar onReset={() => setActiveOrder(null)} />

      {/* Main Hero & Swap Section */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 pt-10 pb-16">
        <div className="w-full max-w-4xl text-center space-y-3 mb-8">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-accent/10 border border-accent/20 text-accent text-xs font-mono">
            <SparkleIcon />
            <span>NON-CUSTODIAL MULTI-EXCHANGE ROUTER</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
            Private, Instant Crypto Swaps <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent via-privacyGreen to-emerald-400">
              Without Leaving a Trail
            </span>
          </h1>

          <p className="text-sm sm:text-base text-gray-400 max-w-xl mx-auto">
            Trade Bitcoin, Ethereum, Solana, and 50+ assets across chains without KYC. Built with an optional Monero-shielded airlock to decouple wallet tracking.
          </p>
        </div>

        {/* Dynamic Swap Widget or Active Order Screen */}
        <div className="w-full">
          {activeOrder ? (
            <OrderTracker
              order={activeOrder}
              onNewSwap={() => setActiveOrder(null)}
            />
          ) : (
            <SwapWidget onOrderCreated={(order) => setActiveOrder(order)} />
          )}
        </div>

        {/* Live Network Stats Strip */}
        <div className="w-full max-w-3xl mt-12 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center font-mono">
          <div className="p-3 rounded-xl bg-card/40 border border-cardBorder">
            <div className="text-xs text-gray-500">24H VOLUME</div>
            <div className="text-base font-bold text-white mt-0.5">$3,482,910</div>
          </div>
          <div className="p-3 rounded-xl bg-card/40 border border-cardBorder">
            <div className="text-xs text-gray-500">AVG SWAP TIME</div>
            <div className="text-base font-bold text-accent mt-0.5">2.4 mins</div>
          </div>
          <div className="p-3 rounded-xl bg-card/40 border border-cardBorder">
            <div className="text-xs text-gray-500">LIQUIDITY VENUES</div>
            <div className="text-base font-bold text-privacyGreen mt-0.5">14 Active</div>
          </div>
          <div className="p-3 rounded-xl bg-card/40 border border-cardBorder">
            <div className="text-xs text-gray-500">RETAINED LOGS</div>
            <div className="text-base font-bold text-white mt-0.5">0 Bytes</div>
          </div>
        </div>

        {/* The Privacy Explainer Breakdown */}
        <PrivacyExplainer />
      </main>

      {/* Footer */}
      <footer className="border-t border-cardBorder/60 py-8 px-4 text-center text-xs text-gray-500 font-mono space-y-2">
        <div className="flex items-center justify-center gap-4 text-gray-400">
          <a href="#" className="hover:text-white transition">API Docs</a>
          <span>•</span>
          <a href="#" className="hover:text-white transition">Partner Integrations</a>
          <span>•</span>
          <a href="#" className="hover:text-white transition">Terms of Service</a>
          <span>•</span>
          <a href="#" className="hover:text-white transition">Tor (.onion) Mirror</a>
        </div>
        <p>© 2026 HUSHER.IO Clone Engine. Non-custodial, open routing protocol.</p>
      </footer>
    </div>
  );
}

function SparkleIcon() {
  return (
    <svg className="w-3.5 h-3.5 text-accent" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
    </svg>
  );
}
