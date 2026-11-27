'use client';

import React, { useState } from 'react';
import { SUPPORTED_CURRENCIES } from '@/lib/currencies';
import { Currency } from '@/types/swap';
import { Search, X, Check, Shield } from 'lucide-react';

interface CurrencyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (currency: Currency) => void;
  selectedCurrency: Currency;
  title: string;
}

export const CurrencyModal: React.FC<CurrencyModalProps> = ({
  isOpen,
  onClose,
  onSelect,
  selectedCurrency,
  title,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedNetwork, setSelectedNetwork] = useState<string>('ALL');

  if (!isOpen) return null;

  const networks = ['ALL', 'BTC', 'ETH', 'SOL', 'TRX', 'XMR', 'BSC', 'LTC'];

  const filtered = SUPPORTED_CURRENCIES.filter((c) => {
    const matchesSearch =
      c.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.networkName.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesNetwork =
      selectedNetwork === 'ALL' || c.network === selectedNetwork;

    return matchesSearch && matchesNetwork;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-md bg-card border border-cardBorder rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="p-4 border-b border-cardBorder flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">{title}</h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search */}
        <div className="p-4 border-b border-cardBorder/60 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by coin name, symbol, or network..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-background border border-cardBorder rounded-xl text-white placeholder-gray-500 text-sm focus:outline-none focus:border-accent"
              autoFocus
            />
          </div>

          {/* Network Filter Pills */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 text-xs">
            {networks.map((net) => (
              <button
                key={net}
                onClick={() => setSelectedNetwork(net)}
                className={`px-2.5 py-1 rounded-lg font-mono transition shrink-0 ${
                  selectedNetwork === net
                    ? 'bg-accent/20 border border-accent/40 text-accent font-semibold'
                    : 'bg-cardBorder/40 text-gray-400 hover:text-white'
                }`}
              >
                {net}
              </button>
            ))}
          </div>
        </div>

        {/* Currency List */}
        <div className="overflow-y-auto divide-y divide-cardBorder/40 flex-1 p-2">
          {filtered.map((curr) => {
            const isSelected = curr.id === selectedCurrency.id;
            return (
              <div
                key={curr.id}
                onClick={() => {
                  onSelect(curr);
                  onClose();
                }}
                className={`p-3 rounded-xl flex items-center justify-between cursor-pointer transition ${
                  isSelected
                    ? 'bg-accent/10 border border-accent/30'
                    : 'hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-cardBorder flex items-center justify-center font-bold text-accent text-lg">
                    {curr.icon}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-base">
                        {curr.symbol}
                      </span>
                      {curr.isPrivacyToken && (
                        <span className="text-[10px] bg-privacyGreen/20 text-privacyGreen border border-privacyGreen/40 px-1.5 py-0.5 rounded font-mono flex items-center gap-1">
                          <Shield className="w-2.5 h-2.5" /> PRIVACY
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-gray-400 flex items-center gap-2">
                      <span>{curr.name}</span>
                      <span className="text-[11px] text-gray-500 font-mono">
                        ({curr.networkName})
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  {isSelected && (
                    <Check className="w-5 h-5 text-accent inline-block" />
                  )}
                </div>
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="p-8 text-center text-gray-400 text-sm">
              No matching currencies found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
