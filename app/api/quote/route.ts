import { NextRequest, NextResponse } from 'next/server';
import { fetchLivePair, SIDESHIFT_MAP } from '@/lib/sideshift';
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

  // 1. Validation: Positive amount
  const amount = parseFloat(amountStr);
  if (isNaN(amount) || amount <= 0) {
    logger.error('QUOTE', `Invalid amount provided: "${amountStr}"`);
    return NextResponse.json(
      { error: 'Deposit amount must be a positive number greater than 0' },
      { status: 400 }
    );
  }

  // 2. Same-Currency Privacy Cleaning Mode
  if (from === to) {
    if (!privacy) {
      return NextResponse.json(
        { error: `Direct swap of ${from.toUpperCase()} to ${to.toUpperCase()} is redundant. Turn on Enhanced Privacy to clean and decouple your wallet.` },
        { status: 400 }
      );
    }

    // Two-hop airlock spread (entry gas + exit gas + liquidity fee = 1.25%)
    const feePercent = 1.25;
    const netRate = 1 - feePercent / 100;
    const settleAmount = amount * netRate;

    logger.quote(from, to, amount, parseFloat(netRate.toFixed(4)), parseFloat(settleAmount.toFixed(6)));

    return NextResponse.json({
      fromAsset: from,
      toAsset: to,
      depositAmount: amount,
      settleAmount: parseFloat(settleAmount.toFixed(6)),
      rate: parseFloat(netRate.toFixed(4)),
      minAmount: 0.01,
      maxAmount: 100,
      minerFee: 0.0005,
      serviceFeePercent: feePercent,
      isPrivacyEnhanced: true,
      isAirlockCleaning: true,
      routingPath: [
        `${from.toUpperCase()} (Source Wallet)`,
        'ɱ Stealth Liquidity Airlock',
        `${to.toUpperCase()} (Clean Fresh Wallet)`
      ],
      estimatedDurationMinutes: 12 + delay,
      expiresInSeconds: 600,
    });
  }

  // 3. Validation: Prevent bogus currencies
  const isFromValid = SUPPORTED_CURRENCIES.some(c => c.id === from) || SIDESHIFT_MAP[from];
  const isToValid = SUPPORTED_CURRENCIES.some(c => c.id === to) || SIDESHIFT_MAP[to];

  if (!isFromValid || !isToValid) {
    logger.error('QUOTE', `Unsupported pair (${from} -> ${to})`);
    return NextResponse.json(
      { error: `Unsupported currency pair: ${from} to ${to}` },
      { status: 400 }
    );
  }

  try {
    const pair = await fetchLivePair(from, to);
    const rate = parseFloat(pair.rate);
    const feePercent = privacy ? 0.75 : 0.35;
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
    });
  } catch (err: any) {
    logger.error('QUOTE_API_FALLBACK', err.message);
    const fallback = calculateSwapQuote(from, to, amount, privacy, delay);
    return NextResponse.json(fallback);
  }
}
