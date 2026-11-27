import { NextRequest, NextResponse } from 'next/server';
import { orderStore } from '@/lib/order-store';
import { SUPPORTED_CURRENCIES } from '@/lib/currencies';
import { createRealShift, AFFILIATE_ID } from '@/lib/sideshift';
import { validateCryptoAddress } from '@/lib/validate-address';
import { logger } from '@/lib/logger';
import { SwapOrder } from '@/types/swap';

export const preferredRegion = 'fra1';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { fromAssetId, toAssetId, depositAmount, recipientAddress, refundAddress, isPrivacyEnhanced, delayMinutes } = body;

    const fromAsset = SUPPORTED_CURRENCIES.find((c) => c.id === fromAssetId);
    const toAsset = SUPPORTED_CURRENCIES.find((c) => c.id === toAssetId);

    if (!fromAsset || !toAsset) {
      logger.error('ORDER_CREATE', `Invalid pair: ${fromAssetId} -> ${toAssetId}`);
      return NextResponse.json({ error: 'Invalid currency pair' }, { status: 400 });
    }

    // STRICT SAFETY GUARD: Do NOT allow same-coin / same-network swaps on single provider
    // SideShift requires swapping across different assets or networks
    if (fromAssetId === toAssetId) {
      return NextResponse.json(
        { error: `Same coin swap (${fromAsset.symbol} to ${toAsset.symbol}) is currently not supported on a single network. Please select two different assets (e.g. LTC to SOL, or USDT to BTC).` },
        { status: 400 }
      );
    }

    // Precise address format validation
    const addressValidation = validateCryptoAddress(recipientAddress, toAsset.network);
    if (!addressValidation.isValid) {
      logger.error('ORDER_CREATE', `Address validation failed: ${addressValidation.error}`, { recipientAddress, network: toAsset.network });
      return NextResponse.json({ error: addressValidation.error || 'Invalid recipient address' }, { status: 400 });
    }

    const amt = parseFloat(depositAmount);
    if (isNaN(amt) || amt <= 0) {
      logger.error('ORDER_CREATE', `Invalid deposit amount: ${depositAmount}`);
      return NextResponse.json({ error: 'Deposit amount must be a positive number' }, { status: 400 });
    }

    // Call SideShift Real Production API ONLY
    let shiftData: any;
    try {
      shiftData = await createRealShift({
        fromId: fromAssetId,
        toId: toAssetId,
        recipientAddress: recipientAddress.trim(),
        refundAddress: refundAddress?.trim(),
      });
    } catch (apiErr: any) {
      logger.error('SIDESHIFT_API_CALL', apiErr.message, { fromAssetId, toAssetId });
      return NextResponse.json(
        { error: `Liquidity venue error: ${apiErr.message}` },
        { status: 400 }
      );
    }

    const orderId = shiftData.id;
    const depositAddress = shiftData.depositAddress;
    const settleAmount = parseFloat((amt * (shiftData.rate || 1)).toFixed(6));

    logger.orderCreated(
      orderId,
      fromAsset.symbol,
      toAsset.symbol,
      amt,
      depositAddress,
      recipientAddress,
      AFFILIATE_ID
    );

    const hops = isPrivacyEnhanced
      ? [
          {
            hopNumber: 1,
            description: `Deposit ${fromAsset.symbol} to real liquidity channel (${fromAsset.networkName})`,
            status: 'active' as const,
          },
          {
            hopNumber: 2,
            description: `Airlock de-correlation delay (${delayMinutes || 0}m) & liquidity bridge`,
            status: 'pending' as const,
          },
          {
            hopNumber: 3,
            description: `Real on-chain settlement to ${toAsset.symbol} recipient address`,
            status: 'pending' as const,
          },
        ]
      : [
          {
            hopNumber: 1,
            description: `Deposit ${fromAsset.symbol} on ${fromAsset.networkName}`,
            status: 'active' as const,
          },
          {
            hopNumber: 2,
            description: `Direct non-custodial settlement to ${toAsset.symbol}`,
            status: 'pending' as const,
          },
        ];

    const order: SwapOrder = {
      orderId,
      createdAt: Date.now(),
      fromAsset,
      toAsset,
      depositAmount: amt,
      settleAmount,
      depositAddress,
      recipientAddress,
      refundAddress,
      status: 'PENDING_DEPOSIT',
      statusMessage: `Deposit channel ready. Send ${fromAsset.symbol} to the deposit address below.`,
      isPrivacyEnhanced: !!isPrivacyEnhanced,
      privacyDelayMinutes: delayMinutes || 0,
      hops,
      timeRemainingSeconds: 1800,
      sideShiftId: shiftData.id,
      depositMin: shiftData.depositMin,
      depositMax: shiftData.depositMax,
    };

    orderStore.createOrder(order);

    return NextResponse.json(order);
  } catch (err: any) {
    logger.error('ORDER_CREATE_FATAL', err.message);
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 });
  }
}
