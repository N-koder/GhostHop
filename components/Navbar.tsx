'use client';

import React from 'react';
import { Ghost, ShieldCheck, Cpu, Lock } from 'lucide-react';

interface NavbarProps {
  onReset?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onReset }) => {
  return (
    <header className="w-full border-b border-cardBorder/60 bg-background/80 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <div 
          onClick={onReset}
          className="flex items-center gap-2.5 cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-accent via-privacyGreen to-emerald-400 p-[1.5px] flex items-center justify-center">
            <div className="w-full h-full bg-card rounded-[10px] flex items-center justify-center">
              <Ghost className="w-5 h-5 text-accent group-hover:scale-110 transition-transform" />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-xl font-bold tracking-tight text-white flex items-center gap-1.5">
              GHOST<span className="text-privacyGreen">HOP</span>
            </span>
            <span className="text-[10px] tracking-widest text-gray-400 uppercase font-mono">
              Zero-Trace Cross-Chain
            </span>
          </div>
        </div>

        {/* Status Indicators */}
        <div className="hidden md:flex items-center gap-4 text-xs font-mono">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-privacyGreen/10 border border-privacyGreen/20 text-privacyGreen">
            <span className="w-2 h-2 rounded-full bg-privacyGreen animate-ping"></span>
            <span>NO-KYC GUARANTEED</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-accent/10 border border-accent/20 text-accent">
            <Cpu className="w-3.5 h-3.5" />
            <span>14 LIQUIDITY VENUES ACTIVE</span>
          </div>
        </div>

        {/* Right CTA */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-gray-400 border border-cardBorder px-2.5 py-1.5 rounded-lg bg-card/60">
            <Lock className="w-3.5 h-3.5 text-privacyGreen" />
            <span className="hidden sm:inline">Zero-Log</span>
            <span className="text-privacyGreen font-mono">ON</span>
          </div>
        </div>
      </div>
    </header>
  );
};
