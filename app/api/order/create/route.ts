import { NextRequest, NextResponse } from 'next/server';
import { orderStore } from '@/lib/order-store';
import { SUPPORTED_CURRENCIES } from '@/lib/currencies';
import { createRealShift, AFFILIATE_ID } from '@/lib/sideshift';
import { createStealthExchange } from '@/lib/stealthex';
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

    if (fromAssetId === toAssetId) {
      return NextResponse.json(
        { error: `Same coin swap (${fromAsset.symbol} to ${toAsset.symbol}) cannot be traded on single orderbook. Please select two different assets (e.g. LTC to SOL, or USDT to BTC).` },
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

    let orderId: string;
    let depositAddress: string;
    let settleAmount: number;
    let activeProvider: 'SideShift' | 'StealthEX' = 'SideShift';

    // Route Monero (XMR) directly through StealthEX (since SideShift doesn't list XMR)
    if (fromAssetId === 'xmr' || toAssetId === 'xmr') {
      try {
        const stealthOrder = await createStealthExchange({
          fromId: fromAssetId,
          toId: toAssetId,
          amount: amt,
          recipientAddress: recipientAddress.trim(),
          refundAddress: refundAddress?.trim(),
        });

        orderId = stealthOrder.id;
        depositAddress = stealthOrder.depositAddress;
        settleAmount = stealthOrder.settleAmount;
        activeProvider = 'StealthEX';
      } catch (err: any) {
        logger.error('STEALTHEX_ORDER_FAIL', err.message);
        return NextResponse.json({ error: `StealthEX liquidity error: ${err.message}` }, { status: 400 });
      }
    } else {
      // Default: Route through SideShift
      try {
        const shiftData = await createRealShift({
          fromId: fromAssetId,
          toId: toAssetId,
          recipientAddress: recipientAddress.trim(),
          refundAddress: refundAddress?.trim(),
        });

        orderId = shiftData.id;
        depositAddress = shiftData.depositAddress;
        settleAmount = parseFloat((amt * (shiftData.rate || 1)).toFixed(6));
        activeProvider = 'SideShift';
      } catch (sideShiftErr: any) {
        // Fallback to StealthEX if SideShift fails
        logger.error('SIDESHIFT_FAIL_FALLBACK_STEALTHEX', sideShiftErr.message);
        try {
          const stealthOrder = await createStealthExchange({
            fromId: fromAssetId,
            toId: toAssetId,
            amount: amt,
            recipientAddress: recipientAddress.trim(),
            refundAddress: refundAddress?.trim(),
          });

          orderId = stealthOrder.id;
          depositAddress = stealthOrder.depositAddress;
          settleAmount = stealthOrder.settleAmount;
          activeProvider = 'StealthEX';
        } catch (stealthErr: any) {
          return NextResponse.json(
            { error: `Liquidity venue error: ${sideShiftErr.message}` },
            { status: 400 }
          );
        }
      }
    }

    logger.orderCreated(
      orderId,
      fromAsset.symbol,
      toAsset.symbol,
      amt,
      depositAddress,
      recipientAddress,
      `${activeProvider} (Affiliate active)`
    );

    const hops = isPrivacyEnhanced
      ? [
          {
            hopNumber: 1,
            description: `Deposit ${fromAsset.symbol} on ${fromAsset.networkName}`,
            status: 'active' as const,
          },
          {
            hopNumber: 2,
            description: `Airlock de-correlation delay (${delayMinutes || 0}m) & ${activeProvider} bridge`,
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

    const order: SwapOrder & { provider?: string } = {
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
      statusMessage: `Real deposit channel created via ${activeProvider}. Send ${fromAsset.symbol} to the deposit address below.`,
      isPrivacyEnhanced: !!isPrivacyEnhanced,
      privacyDelayMinutes: delayMinutes || 0,
      hops,
      timeRemainingSeconds: 1800,
      provider: activeProvider,
    };

    orderStore.createOrder(order);

    return NextResponse.json(order);
  } catch (err: any) {
    logger.error('ORDER_CREATE_FATAL', err.message);
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 });
  }
}
