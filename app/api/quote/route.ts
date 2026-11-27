import { NextRequest, NextResponse } from 'next/server';
import { fetchLivePair, SIDESHIFT_MAP } from '@/lib/sideshift';
import { fetchStealthEstimate, STEALTHEX_MAP } from '@/lib/stealthex';
import { SUPPORTED_CURRENCIES } from '@/lib/currencies';
import { calculateSwapQuote } from '@/lib/rates';
import { logger } from '@/lib/logger';

export const preferredRegion = 'fra1';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const from = (searchParams.get('from') || 'btc').toLowerCase();
  const to = (searchParams.get('to') || 'eth').toLowerCase();
  const amountStr = searchParams.get('amount') || '0.1';
  const privacy = searchParams.get('privacy') === 'true';
  const delay = parseInt(searchParams.get('delay') || '0', 10);

  // 1. Block identical currency
  if (from === to) {
    return NextResponse.json(
      { error: 'Source and destination assets cannot be identical. Please select a different coin to receive (e.g. SOL, BTC, USDT, LTC).' },
      { status: 400 }
    );
  }

  // 2. Validation: Positive amount
  const amount = parseFloat(amountStr);
  if (isNaN(amount) || amount <= 0) {
    logger.error('QUOTE', `Invalid amount provided: "${amountStr}"`);
    return NextResponse.json(
      { error: 'Deposit amount must be a positive number greater than 0' },
      { status: 400 }
    );
  }

  // 3. Validation: Prevent bogus currencies
  const isFromValid = SUPPORTED_CURRENCIES.some(c => c.id === from) || SIDESHIFT_MAP[from] || STEALTHEX_MAP[from];
  const isToValid = SUPPORTED_CURRENCIES.some(c => c.id === to) || SIDESHIFT_MAP[to] || STEALTHEX_MAP[to];

  if (!isFromValid || !isToValid) {
    logger.error('QUOTE', `Unsupported pair (${from} -> ${to})`);
    return NextResponse.json(
      { error: `Unsupported currency pair: ${from} to ${to}` },
      { status: 400 }
    );
  }

  const feePercent = privacy ? 0.75 : 0.35;

  // Try StealthEX directly if pair involves Monero (XMR)
  if (from === 'xmr' || to === 'xmr') {
    try {
      const stealthQuote = await fetchStealthEstimate(from, to, amount);
      const netRate = stealthQuote.rate * (1 - feePercent / 100);
      const netSettle = amount * netRate;

      logger.quote(from, to, amount, parseFloat(netRate.toFixed(6)), parseFloat(netSettle.toFixed(6)));

      return NextResponse.json({
        fromAsset: from,
        toAsset: to,
        depositAmount: amount,
        settleAmount: parseFloat(netSettle.toFixed(6)),
        rate: parseFloat(netRate.toFixed(6)),
        minAmount: 0.05,
        maxAmount: 200,
        minerFee: 0.0001,
        serviceFeePercent: feePercent,
        isPrivacyEnhanced: privacy,
        routingPath: [from.toUpperCase(), 'StealthEX Privacy Pool', to.toUpperCase()],
        estimatedDurationMinutes: privacy ? 15 + delay : 5,
        expiresInSeconds: 600,
        provider: 'StealthEX',
      });
    } catch (err: any) {
      logger.error('STEALTHEX_QUOTE_FALLBACK', err.message);
    }
  }

  // Default: Try SideShift first
  try {
    const pair = await fetchLivePair(from, to);
    const rate = parseFloat(pair.rate);
    const netRate = rate * (1 - feePercent / 100);
    const settleAmount = amount * netRate;

    logger.quote(from, to, amount, parseFloat(netRate.toFixed(6)), parseFloat(settleAmount.toFixed(6)));

    return NextResponse.json({
      fromAsset: from,
      toAsset: to,
      depositAmount: amount,
      settleAmount: parseFloat(settleAmount.toFixed(6)),
      rate: parseFloat(netRate.toFixed(6)),
      minAmount: parseFloat(pair.min),
      maxAmount: parseFloat(pair.max),
      minerFee: 0.0001,
      serviceFeePercent: feePercent,
      isPrivacyEnhanced: privacy,
      routingPath: privacy 
        ? [from.toUpperCase(), 'Decoy Multi-Hop Relay', to.toUpperCase()]
        : [from.toUpperCase(), to.toUpperCase()],
      estimatedDurationMinutes: privacy ? 15 + delay : 3,
      expiresInSeconds: 600,
      provider: 'SideShift',
    });
  } catch (sideShiftErr: any) {
    // Secondary: Try StealthEX fallback
    try {
      const stealthQuote = await fetchStealthEstimate(from, to, amount);
      const netRate = stealthQuote.rate * (1 - feePercent / 100);
      const netSettle = amount * netRate;

      logger.quote(from, to, amount, parseFloat(netRate.toFixed(6)), parseFloat(netSettle.toFixed(6)));

      return NextResponse.json({
        fromAsset: from,
        toAsset: to,
        depositAmount: amount,
        settleAmount: parseFloat(netSettle.toFixed(6)),
        rate: parseFloat(netRate.toFixed(6)),
        minAmount: 0.01,
        maxAmount: 1000,
        minerFee: 0.0001,
        serviceFeePercent: feePercent,
        isPrivacyEnhanced: privacy,
        routingPath: [from.toUpperCase(), 'StealthEX Liquidity', to.toUpperCase()],
        estimatedDurationMinutes: privacy ? 15 + delay : 5,
        expiresInSeconds: 600,
        provider: 'StealthEX',
      });
    } catch (stealthErr: any) {
      logger.error('QUOTE_API_FALLBACK', `${sideShiftErr.message} | ${stealthErr.message}`);
      const fallback = calculateSwapQuote(from, to, amount, privacy, delay);
      return NextResponse.json(fallback);
    }
  }
}
