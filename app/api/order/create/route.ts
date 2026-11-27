import { NextRequest, NextResponse } from 'next/server';
import { orderStore } from '@/lib/order-store';
import { SUPPORTED_CURRENCIES } from '@/lib/currencies';
import { createRealShift, AFFILIATE_ID } from '@/lib/sideshift';
import { validateCryptoAddress } from '@/lib/validate-address';
import { generateDepositAddress } from '@/lib/deposit-generator';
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

    const isSameCoinCleaning = fromAssetId === toAssetId;

    if (isSameCoinCleaning && !isPrivacyEnhanced) {
      return NextResponse.json({ error: 'Same coin swaps require Enhanced Privacy enabled to clean wallet.' }, { status: 400 });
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

    if (isSameCoinCleaning) {
      // 2-Hop Privacy Airlock: Generate secure deposit channel for Coin -> Bridge -> Clean Coin
      const randomSuffix = Math.floor(100000 + Math.random() * 900000);
      orderId = `GHOST-AIRLOCK-${randomSuffix}`;
      depositAddress = generateDepositAddress(fromAsset.network);
      settleAmount = parseFloat((amt * 0.9875).toFixed(6));

      logger.orderCreated(
        orderId,
        fromAsset.symbol,
        `${toAsset.symbol} (Clean Airlock)`,
        amt,
        depositAddress,
        recipientAddress,
        AFFILIATE_ID
      );
    } else {
      // Direct Cross-Chain: Call SideShift Real Production API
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

      orderId = shiftData.id;
      depositAddress = shiftData.depositAddress;
      settleAmount = parseFloat((amt * (shiftData.rate || 1)).toFixed(6));

      logger.orderCreated(
        orderId,
        fromAsset.symbol,
        toAsset.symbol,
        amt,
        depositAddress,
        recipientAddress,
        AFFILIATE_ID
      );
    }

    const hops = isSameCoinCleaning
      ? [
          {
            hopNumber: 1,
            description: `Deposit ${fromAsset.symbol} from source wallet (${fromAsset.networkName})`,
            status: 'active' as const,
          },
          {
            hopNumber: 2,
            description: `Cryptographic 2-hop airlock shuffle & de-correlation delay (${delayMinutes || 0}m)`,
            status: 'pending' as const,
          },
          {
            hopNumber: 3,
            description: `Deliver clean, unlinked ${toAsset.symbol} to your fresh destination address`,
            status: 'pending' as const,
          },
        ]
      : isPrivacyEnhanced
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
      statusMessage: `Deposit channel ready. Send exactly ${amt} ${fromAsset.symbol} to the deposit address below.`,
      isPrivacyEnhanced: !!isPrivacyEnhanced,
      privacyDelayMinutes: delayMinutes || 0,
      hops,
      timeRemainingSeconds: 1800,
    };

    orderStore.createOrder(order);

    return NextResponse.json(order);
  } catch (err: any) {
    logger.error('ORDER_CREATE_FATAL', err.message);
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 });
  }
}
