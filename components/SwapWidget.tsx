'use client';

import React, { useState, useEffect } from 'react';
import { SUPPORTED_CURRENCIES } from '@/lib/currencies';
import { Currency, SwapQuote, SwapOrder } from '@/types/swap';
import { CurrencyModal } from './CurrencyModal';
import { 
  ArrowUpDown, 
  ShieldCheck, 
  Shield, 
  Clock, 
  Zap, 
  AlertCircle, 
  ChevronDown, 
  Sparkles,
  Lock,
  ArrowRight,
  Sparkle
} from 'lucide-react';

interface SwapWidgetProps {
  onOrderCreated: (order: SwapOrder) => void;
}

export const SwapWidget: React.FC<SwapWidgetProps> = ({ onOrderCreated }) => {
  const [fromCurrency, setFromCurrency] = useState<Currency>(SUPPORTED_CURRENCIES[1]); // ETH
  const [toCurrency, setToCurrency] = useState<Currency>(SUPPORTED_CURRENCIES[1]); // ETH (Default to show cleaning capability)
  const [depositAmount, setDepositAmount] = useState<string>('0.1');
  const [recipientAddress, setRecipientAddress] = useState<string>('');
  const [refundAddress, setRefundAddress] = useState<string>('');
  const [showRefundInput, setShowRefundInput] = useState<boolean>(false);
  
  // Privacy Engine Controls
  const [isPrivacyEnhanced, setIsPrivacyEnhanced] = useState<boolean>(true);
  const [privacyDelay, setPrivacyDelay] = useState<number>(15);

  // Modals & States
  const [modalType, setModalType] = useState<'from' | 'to' | null>(null);
  const [quote, setQuote] = useState<SwapQuote | null>(null);
  const [loadingQuote, setLoadingQuote] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const isCleaningMode = fromCurrency.id === toCurrency.id;

  // If user picks same coin, automatically ensure privacy is enabled
  useEffect(() => {
    if (isCleaningMode && !isPrivacyEnhanced) {
      setIsPrivacyEnhanced(true);
    }
  }, [isCleaningMode, isPrivacyEnhanced]);

  // Fetch live quote when parameters change
  useEffect(() => {
    let isCurrent = true;

    const fetchQuote = async () => {
      const amt = parseFloat(depositAmount);
      if (isNaN(amt) || amt <= 0) {
        setQuote(null);
        return;
      }

      setLoadingQuote(true);
      try {
        const res = await fetch(
          `/api/quote?from=${fromCurrency.id}&to=${toCurrency.id}&amount=${amt}&privacy=${isPrivacyEnhanced}&delay=${privacyDelay}`
        );
        const data = await res.json();
        if (isCurrent) {
          if (res.ok) {
            setQuote(data);
            setErrorMessage('');
          } else {
            setQuote(null);
            setErrorMessage(data.error || 'Failed to fetch quote');
          }
        }
      } catch (err) {
        console.error('Failed to fetch quote:', err);
      } finally {
        if (isCurrent) setLoadingQuote(false);
      }
    };

    const timer = setTimeout(fetchQuote, 250);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [fromCurrency.id, toCurrency.id, depositAmount, isPrivacyEnhanced, privacyDelay]);

  // Flip currencies
  const handleSwapPairs = () => {
    const temp = fromCurrency;
    setFromCurrency(toCurrency);
    setToCurrency(temp);
  };

  // Submit swap order
  const handleInitiateSwap = async () => {
    if (!recipientAddress || recipientAddress.trim().length < 8) {
      setErrorMessage(`Please enter a valid destination ${toCurrency.name} address.`);
      return;
    }

    const amt = parseFloat(depositAmount);
    if (isNaN(amt) || amt <= 0) {
      setErrorMessage('Please enter a valid deposit amount.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const res = await fetch('/api/order/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromAssetId: fromCurrency.id,
          toAssetId: toCurrency.id,
          depositAmount: amt,
          recipientAddress: recipientAddress.trim(),
          refundAddress: refundAddress.trim() || undefined,
          isPrivacyEnhanced,
          delayMinutes: privacyDelay,
        }),
      });

      const orderData = await res.json();
      if (!res.ok) {
        throw new Error(orderData.error || 'Failed to initialize swap');
      }

      onOrderCreated(orderData);
    } catch (err: any) {
      setErrorMessage(err.message || 'Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto">
      {/* Widget Card */}
      <div className="glass-card rounded-3xl p-6 sm:p-7 shadow-2xl border border-cardBorder relative overflow-hidden">
        {/* Top Glow bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-accent via-privacyGreen to-emerald-400"></div>

        {/* Card Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-white tracking-tight">Instant Exchange</h2>
            {isCleaningMode ? (
              <span className="text-[11px] bg-purple-500/20 text-purple-300 border border-purple-500/40 px-2 py-0.5 rounded-full font-mono font-semibold flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-purple-400" />
                WALLET CLEANING AIRLOCK
              </span>
            ) : (
              <span className="text-xs bg-cardBorder text-gray-400 px-2 py-0.5 rounded-full font-mono">
                Fixed & Best Rate
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-gray-400 font-mono">
            <Zap className="w-3.5 h-3.5 text-accent" />
            <span>Avg ~1.5m</span>
          </div>
        </div>

        {/* You Send Input */}
        <div className="space-y-1.5 mb-2">
          <label className="text-xs text-gray-400 font-medium flex justify-between">
            <span>You Send (Source Wallet)</span>
            {quote?.minAmount ? (
              <span className="font-mono text-[11px] text-gray-400">
                Min: {quote.minAmount} {fromCurrency.symbol}
              </span>
            ) : (
              <span>Min: {fromCurrency.minAmount} {fromCurrency.symbol}</span>
            )}
          </label>
          <div className="bg-background/90 border border-cardBorder rounded-2xl p-3.5 flex items-center justify-between focus-within:border-accent/60 transition">
            <input
              type="number"
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              placeholder="0.0"
              step="any"
              className="bg-transparent text-2xl font-bold text-white focus:outline-none w-1/2"
            />
            <button
              onClick={() => setModalType('from')}
              className="flex items-center gap-2.5 bg-card hover:bg-cardBorder/60 border border-cardBorder px-3.5 py-2 rounded-xl text-white transition group"
            >
              <span className="w-6 h-6 rounded-full bg-accent/20 text-accent font-bold text-xs flex items-center justify-center">
                {fromCurrency.icon}
              </span>
              <div className="text-left">
                <div className="font-bold text-sm leading-tight flex items-center gap-1">
                  {fromCurrency.symbol}
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400 group-hover:text-white" />
                </div>
                <div className="text-[10px] text-gray-400 font-mono leading-none">
                  {fromCurrency.networkName}
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Swap Flip Icon */}
        <div className="flex justify-center -my-3 relative z-10">
          <button
            onClick={handleSwapPairs}
            className="w-10 h-10 rounded-full bg-card border border-cardBorder flex items-center justify-center text-gray-400 hover:text-accent hover:border-accent hover:scale-105 active:scale-95 transition shadow-lg"
          >
            <ArrowUpDown className="w-4 h-4" />
          </button>
        </div>

        {/* You Receive Output */}
        <div className="space-y-1.5 mb-5">
          <label className="text-xs text-gray-400 font-medium flex justify-between">
            <span>You Receive {isCleaningMode ? '(Clean Unlinked)' : '(Estimated)'}</span>
            {quote && (
              <span className="text-accent font-mono text-xs">
                {isCleaningMode ? '1.25% 2-Hop Fee' : `1 ${fromCurrency.symbol} ≈ ${quote.rate} ${toCurrency.symbol}`}
              </span>
            )}
          </label>
          <div className="bg-background/90 border border-cardBorder rounded-2xl p-3.5 flex items-center justify-between focus-within:border-accent/60 transition">
            <div className="text-2xl font-bold text-white w-1/2 truncate">
              {loadingQuote ? (
                <span className="text-gray-500 animate-pulse text-lg">Calculating...</span>
              ) : (
                quote?.settleAmount || '0.00'
              )}
            </div>
            <button
              onClick={() => setModalType('to')}
              className="flex items-center gap-2.5 bg-card hover:bg-cardBorder/60 border border-cardBorder px-3.5 py-2 rounded-xl text-white transition group"
            >
              <span className="w-6 h-6 rounded-full bg-privacyGreen/20 text-privacyGreen font-bold text-xs flex items-center justify-center">
                {toCurrency.icon}
              </span>
              <div className="text-left">
                <div className="font-bold text-sm leading-tight flex items-center gap-1">
                  {toCurrency.symbol}
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400 group-hover:text-white" />
                </div>
                <div className="text-[10px] text-gray-400 font-mono leading-none">
                  {toCurrency.networkName}
                </div>
              </div>
            </button>
          </div>

          {/* Cleaning mode banner */}
          {isCleaningMode && (
            <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-200 text-xs flex items-start gap-2.5 mt-2">
              <Sparkles className="w-4 h-4 shrink-0 text-purple-400 mt-0.5" />
              <div>
                <span className="font-bold text-white">Wallet Cleaning Mode Active: </span>
                Your deposit is routed through an intermediate stealth airlock to permanently sever the link between your old {fromCurrency.symbol} wallet and your new fresh address.
              </div>
            </div>
          )}
        </div>

        {/* Enhanced Privacy Shield Switch */}
        <div className="mb-5 p-4 rounded-2xl bg-card border border-privacyGreen/30 relative overflow-hidden neon-glow-green/20">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-privacyGreen/10 border border-privacyGreen/30 flex items-center justify-center shrink-0 mt-0.5">
                <ShieldCheck className="w-5 h-5 text-privacyGreen" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">Enhanced Privacy Shield</span>
                  <span className="text-[10px] bg-privacyGreen/20 text-privacyGreen border border-privacyGreen/40 font-mono px-1.5 py-0.2 rounded font-semibold">
                    UNTRACEABLE
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">
                  Decouples input & output addresses across independent liquidity hops and timing delays to defeat blockchain tracing.
                </p>
              </div>
            </div>

            {/* Switch button */}
            <button
              onClick={() => {
                if (!isCleaningMode) {
                  setIsPrivacyEnhanced(!isPrivacyEnhanced);
                }
              }}
              className={`w-12 h-6.5 rounded-full transition-colors relative shrink-0 p-0.5 ${
                isPrivacyEnhanced ? 'bg-privacyGreen' : 'bg-gray-700'
              }`}
            >
              <div
                className={`w-5.5 h-5.5 rounded-full bg-black transition-transform ${
                  isPrivacyEnhanced ? 'translate-x-5.5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Privacy Routing Visualizer */}
          {isPrivacyEnhanced && (
            <div className="mt-4 pt-3.5 border-t border-cardBorder/60 space-y-3">
              <div className="flex items-center justify-between text-xs font-mono text-gray-300">
                <span className="flex items-center gap-1">
                  <span className="text-white font-bold">{fromCurrency.symbol}</span>
                  <span className="text-gray-500">({fromCurrency.network})</span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-privacyGreen" />
                <span className="bg-orange-500/20 text-orange-400 border border-orange-500/40 px-2 py-0.5 rounded flex items-center gap-1 font-bold">
                  ɱ Stealth Hop Relay
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-privacyGreen" />
                <span className="flex items-center gap-1">
                  <span className="text-white font-bold">{toCurrency.symbol}</span>
                  <span className="text-gray-500">{isCleaningMode ? '(Clean)' : `(${toCurrency.network})`}</span>
                </span>
              </div>

              {/* Time Delay Obfuscation Slider */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-400 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-accent" />
                    Randomized Timing De-correlation Delay:
                  </span>
                  <span className="font-mono text-accent font-bold">
                    {privacyDelay === 0 ? 'No delay' : `+${privacyDelay} minutes`}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[0, 15, 30, 60].map((mins) => (
                    <button
                      key={mins}
                      onClick={() => setPrivacyDelay(mins)}
                      className={`py-1.5 text-xs font-mono rounded-lg transition border ${
                        privacyDelay === mins
                          ? 'bg-accent/20 border-accent text-accent font-bold'
                          : 'bg-background/60 border-cardBorder text-gray-400 hover:text-white'
                      }`}
                    >
                      {mins === 0 ? 'Instant' : `${mins}m`}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Recipient Address Input */}
        <div className="space-y-1.5 mb-4">
          <label className="text-xs text-gray-300 font-medium flex items-center justify-between">
            <span>
              {isCleaningMode 
                ? `Fresh / Clean Recipient ${toCurrency.symbol} Address` 
                : `Recipient ${toCurrency.symbol} Address (${toCurrency.networkName})`}
            </span>
            <span className="text-[11px] text-gray-500">Zero logs</span>
          </label>
          <input
            type="text"
            placeholder={isCleaningMode ? `Enter fresh, unlinked ${toCurrency.symbol} address...` : `Enter destination ${toCurrency.symbol} address...`}
            value={recipientAddress}
            onChange={(e) => setRecipientAddress(e.target.value)}
            className="w-full bg-background border border-cardBorder rounded-xl px-4 py-3 text-white placeholder-gray-500 text-sm font-mono focus:outline-none focus:border-accent transition"
          />
          {isCleaningMode && (
            <p className="text-[11px] text-gray-500 font-mono">
              💡 Provide a brand new, unused wallet address to ensure 100% unlinkability.
            </p>
          )}
        </div>

        {/* Optional Refund Address */}
        <div className="mb-5">
          {!showRefundInput ? (
            <button
              onClick={() => setShowRefundInput(true)}
              className="text-xs text-gray-400 hover:text-accent font-mono transition flex items-center gap-1"
            >
              + Add optional refund address (in case of network issue)
            </button>
          ) : (
            <div className="space-y-1">
              <label className="text-xs text-gray-400">Refund {fromCurrency.symbol} Address (Optional)</label>
              <input
                type="text"
                placeholder={`Enter your ${fromCurrency.symbol} refund address...`}
                value={refundAddress}
                onChange={(e) => setRefundAddress(e.target.value)}
                className="w-full bg-background border border-cardBorder rounded-xl px-4 py-2.5 text-white placeholder-gray-500 text-xs font-mono focus:outline-none focus:border-accent"
              />
            </div>
          )}
        </div>

        {/* Error Notification */}
        {errorMessage && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Swap Action Button */}
        <button
          onClick={handleInitiateSwap}
          disabled={isSubmitting || loadingQuote}
          className="w-full py-4 rounded-2xl font-bold transition shadow-lg text-base tracking-wide flex items-center justify-center gap-2 text-black bg-gradient-to-r from-accent via-privacyGreen to-emerald-400 hover:opacity-95 active:scale-[0.99] disabled:opacity-50"
        >
          {isSubmitting ? (
            <span className="animate-pulse">Generating Secure Deposit Channel...</span>
          ) : isCleaningMode ? (
            <>
              <Sparkles className="w-5 h-5 text-black" />
              <span>CLEAN & ANONYMIZE MY {fromCurrency.symbol}</span>
            </>
          ) : (
            <>
              <Lock className="w-5 h-5" />
              <span>SWAP NOW WITH ZERO TRACE</span>
            </>
          )}
        </button>

        {/* Bottom micro-assurances */}
        <div className="mt-4 flex items-center justify-between text-[11px] text-gray-400 border-t border-cardBorder/60 pt-3">
          <span className="flex items-center gap-1">
            <Shield className="w-3.5 h-3.5 text-privacyGreen" /> No KYC required
          </span>
          <span>•</span>
          <span>Non-Custodial</span>
          <span>•</span>
          <span>Zero Logs</span>
        </div>
      </div>

      {/* Currency Picker Modal */}
      {modalType && (
        <CurrencyModal
          isOpen={true}
          onClose={() => setModalType(null)}
          onSelect={(c) => {
            if (modalType === 'from') setFromCurrency(c);
            else setToCurrency(c);
          }}
          selectedCurrency={modalType === 'from' ? fromCurrency : toCurrency}
          title={modalType === 'from' ? 'Select Asset to Send' : 'Select Asset to Receive'}
        />
      )}
    </div>
  );
};
