import { BASELINE_USD_PRICES } from './currencies';
import { SwapQuote } from '@/types/swap';

export function calculateSwapQuote(
  fromId: string,
  toId: string,
  amount: number,
  isPrivacyEnhanced: boolean,
  delayMinutes: number = 0
): SwapQuote {
  const fromPrice = BASELINE_USD_PRICES[fromId] || 1;
  const toPrice = BASELINE_USD_PRICES[toId] || 1;

  const totalUsdValue = amount * fromPrice;
  
  // Standard spread: 0.35%
  // Privacy enhanced spread: 0.75% (includes XMR bridge gas + double hop)
  const feePercent = isPrivacyEnhanced ? 0.75 : 0.35;
  const netUsdValue = totalUsdValue * (1 - feePercent / 100);
  
  const rawSettleAmount = netUsdValue / toPrice;
  const rate = (fromPrice / toPrice) * (1 - feePercent / 100);

  // Determine routing hops
  let routingPath: string[];
  let estimatedDuration = 3; // minutes

  if (isPrivacyEnhanced) {
    routingPath = [fromId.toUpperCase(), 'XMR (Stealth RingCT)', toId.toUpperCase()];
    estimatedDuration = 10 + delayMinutes;
  } else {
    routingPath = [fromId.toUpperCase(), toId.toUpperCase()];
    estimatedDuration = 4;
  }

  return {
    fromAsset: fromId,
    toAsset: toId,
    depositAmount: amount,
    settleAmount: parseFloat(rawSettleAmount.toFixed(6)),
    rate: parseFloat(rate.toFixed(6)),
    minerFee: parseFloat((totalUsdValue * 0.001 / toPrice).toFixed(6)),
    serviceFeePercent: feePercent,
    isPrivacyEnhanced,
    routingPath,
    estimatedDurationMinutes: estimatedDuration,
    expiresInSeconds: 600, // 10 min quote lock
  };
}
