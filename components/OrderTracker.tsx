'use client';

import React, { useState, useEffect } from 'react';
import { SwapOrder } from '@/types/swap';
import { QRCodeSVG } from 'qrcode.react';
import { 
  CheckCircle2, 
  Copy, 
  ExternalLink, 
  Clock, 
  Trash2, 
  ShieldCheck, 
  RefreshCw, 
  AlertTriangle,
  ArrowRight,
  Shield
} from 'lucide-react';

interface OrderTrackerProps {
  order: SwapOrder & { depositMin?: string; depositMax?: string };
  onNewSwap: () => void;
}

export const OrderTracker: React.FC<OrderTrackerProps> = ({ order: initialOrder, onNewSwap }) => {
  const [order, setOrder] = useState<SwapOrder & { depositMin?: string; depositMax?: string }>(initialOrder);
  const [copied, setCopied] = useState<boolean>(false);
  const [purged, setPurged] = useState<boolean>(false);
  const [isPurging, setIsPurging] = useState<boolean>(false);

  // Poll order status every 3 seconds to catch live blockchain progress
  useEffect(() => {
    if (purged) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/order/${order.orderId}`);
        if (res.ok) {
          const updated = await res.json();
          setOrder(updated);
        }
      } catch (err) {
        console.error('Failed to poll order status:', err);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [order.orderId, purged]);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePurgeNow = async () => {
    if (!confirm('Are you sure? This will immediately and permanently erase all order correlation metadata from memory.')) {
      return;
    }

    setIsPurging(true);
    try {
      const res = await fetch(`/api/order/${order.orderId}`, { method: 'DELETE' });
      if (res.ok) {
        setPurged(true);
      }
    } catch (err) {
      console.error('Failed to purge order:', err);
    } finally {
      setIsPurging(false);
    }
  };

  if (purged) {
    return (
      <div className="w-full max-w-xl mx-auto glass-card rounded-3xl p-8 border border-cardBorder text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-privacyGreen/10 border border-privacyGreen/40 flex items-center justify-center mx-auto text-privacyGreen">
          <Trash2 className="w-7 h-7" />
        </div>
        <h2 className="text-2xl font-bold text-white">Order Record Purged</h2>
        <p className="text-sm text-gray-400 max-w-md mx-auto">
          All session correlation records, temporary mapping, and routing logs have been permanently erased from volatile memory. Zero digital footprint remains.
        </p>
        <button
          onClick={onNewSwap}
          className="mt-4 px-6 py-3 rounded-xl bg-accent text-black font-bold text-sm hover:opacity-90 transition"
        >
          Initiate New Swap
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-xl mx-auto space-y-4">
      {/* Real On-chain Badge */}
      <div className="flex items-center justify-between px-4 py-2 rounded-xl bg-privacyGreen/10 border border-privacyGreen/30 text-xs font-mono text-privacyGreen">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-privacyGreen animate-ping"></span>
          <span>REAL ON-CHAIN LIQUIDITY CHANNEL</span>
        </div>
        <a 
          href={`https://sideshift.ai/orders/${order.orderId}`} 
          target="_blank" 
          rel="noopener noreferrer"
          className="flex items-center gap-1 underline hover:text-white"
        >
          <span>SideShift Receipt</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {/* Main Order Card */}
      <div className="glass-card rounded-3xl p-6 sm:p-7 shadow-2xl border border-cardBorder relative overflow-hidden">
        {/* Header / Order ID */}
        <div className="flex items-center justify-between pb-4 border-b border-cardBorder">
          <div>
            <div className="text-xs text-gray-400 font-mono">ORDER ID</div>
            <div className="text-lg font-bold text-white font-mono flex items-center gap-2">
              #{order.orderId}
              <button
                onClick={() => copyToClipboard(order.orderId)}
                className="text-gray-400 hover:text-white"
                title="Copy Order ID"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="text-right">
            <div className="text-xs text-gray-400 font-mono">STATUS</div>
            <div className="text-xs font-mono font-bold text-privacyGreen flex items-center gap-1.5 justify-end">
              <span className="w-2 h-2 rounded-full bg-privacyGreen animate-ping"></span>
              {order.status.replace(/_/g, ' ')}
            </div>
          </div>
        </div>

        {/* Deposit Box (QR + Real Address) */}
        <div className="my-5 p-5 rounded-2xl bg-background/80 border border-cardBorder/80 flex flex-col sm:flex-row items-center gap-5">
          {/* QR Code */}
          <div className="p-2.5 bg-white rounded-xl shrink-0 shadow-md">
            <QRCodeSVG value={order.depositAddress} size={118} />
          </div>

          {/* Amount and Address */}
          <div className="flex-1 text-center sm:text-left space-y-2 w-full">
            <div className="text-xs text-gray-400 flex items-center justify-between">
              <span>Send deposit in {order.fromAsset.symbol}:</span>
              {order.depositMin && (
                <span className="font-mono text-[11px] text-gray-500">
                  Min: {order.depositMin} {order.fromAsset.symbol}
                </span>
              )}
            </div>
            <div className="text-2xl font-bold text-white flex items-baseline gap-2 justify-center sm:justify-start">
              <span>{order.depositAmount}</span>
              <span className="text-accent text-base">{order.fromAsset.symbol}</span>
              <span className="text-xs text-gray-400 font-mono font-normal">
                ({order.fromAsset.networkName})
              </span>
            </div>

            <div className="space-y-1">
              <div className="text-xs text-gray-400">Live Deposit Address:</div>
              <div className="flex items-center gap-2 bg-card p-2 rounded-lg border border-cardBorder font-mono text-xs text-gray-200 break-all">
                <span className="flex-1">{order.depositAddress}</span>
                <button
                  onClick={() => copyToClipboard(order.depositAddress)}
                  className="p-1.5 rounded hover:bg-cardBorder text-gray-400 hover:text-white transition shrink-0"
                  title="Copy address"
                >
                  <Copy className="w-4 h-4 text-accent" />
                </button>
              </div>
            </div>

            {copied && (
              <div className="text-xs text-privacyGreen font-mono">
                ✓ Copied to clipboard!
              </div>
            )}
          </div>
        </div>

        {/* Routing Timeline / Multi-Hop Status */}
        <div className="space-y-3 mb-6">
          <div className="text-xs font-semibold text-gray-300 flex items-center justify-between">
            <span>Execution Pipeline</span>
            {order.isPrivacyEnhanced && (
              <span className="text-[11px] text-privacyGreen font-mono flex items-center gap-1">
                <Shield className="w-3 h-3" /> Stealth Relay Active
              </span>
            )}
          </div>

          <div className="space-y-2">
            {order.hops.map((hop, index) => {
              const isCompleted = hop.status === 'completed';
              const isActive = hop.status === 'active';

              return (
                <div
                  key={index}
                  className={`p-3 rounded-xl border text-xs flex items-center justify-between transition ${
                    isCompleted
                      ? 'bg-privacyGreen/10 border-privacyGreen/40 text-gray-200'
                      : isActive
                      ? 'bg-accent/10 border-accent/40 text-white font-semibold'
                      : 'bg-card/40 border-cardBorder text-gray-500'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${
                        isCompleted
                          ? 'bg-privacyGreen text-black'
                          : isActive
                          ? 'bg-accent text-black animate-pulse'
                          : 'bg-cardBorder text-gray-400'
                      }`}
                    >
                      {isCompleted ? '✓' : hop.hopNumber}
                    </div>
                    <span>{hop.description}</span>
                  </div>

                  <div className="font-mono text-[11px]">
                    {isCompleted ? 'CONFIRMED' : isActive ? 'PROCESSING...' : 'WAITING'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recipient Details & Tx Hashes */}
        <div className="p-4 rounded-xl bg-card border border-cardBorder/60 space-y-2 text-xs font-mono">
          <div className="flex justify-between text-gray-400">
            <span>Recipient Payout:</span>
            <span className="text-white font-bold">
              ~{order.settleAmount} {order.toAsset.symbol}
            </span>
          </div>
          <div className="flex justify-between text-gray-400 break-all">
            <span>Destination:</span>
            <span className="text-gray-300">{order.recipientAddress}</span>
          </div>

          {order.depositTxHash && (
            <div className="flex justify-between text-gray-400 pt-1 border-t border-cardBorder/40">
              <span>Deposit Tx:</span>
              <span className="text-accent truncate max-w-[200px]">{order.depositTxHash}</span>
            </div>
          )}

          {order.payoutTxHash && (
            <div className="flex justify-between text-gray-400 pt-1 border-t border-cardBorder/40">
              <span>Payout Tx:</span>
              <span className="text-privacyGreen truncate max-w-[200px]">{order.payoutTxHash}</span>
            </div>
          )}
        </div>

        {/* Live Status Message */}
        <div className="mt-4 p-3 rounded-xl bg-accent/5 border border-accent/20 text-xs text-gray-300 flex items-center gap-2">
          <RefreshCw className="w-4 h-4 text-accent animate-spin shrink-0" />
          <span>{order.statusMessage}</span>
        </div>

        {/* Bottom Actions */}
        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <button
            onClick={onNewSwap}
            className="flex-1 py-3 rounded-xl bg-card hover:bg-cardBorder border border-cardBorder text-white text-xs font-bold transition flex items-center justify-center gap-1.5"
          >
            New Swap
          </button>

          <button
            onClick={handlePurgeNow}
            disabled={isPurging}
            className="py-3 px-4 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-bold transition flex items-center justify-center gap-1.5"
            title="Immediately purge all order traces from memory"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Purge Order Metadata</span>
          </button>
        </div>
      </div>
    </div>
  );
};
