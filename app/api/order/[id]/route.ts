import { NextRequest, NextResponse } from 'next/server';
import { orderStore } from '@/lib/order-store';
import { getRealShiftStatus } from '@/lib/sideshift';
import { getStealthExchangeStatus } from '@/lib/stealthex';
import { logger } from '@/lib/logger';

export const preferredRegion = 'fra1';
export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const orderId = params.id;
  const order = orderStore.getOrder(orderId);

  if (!order) {
    logger.error('ORDER_STATUS', `Order #${orderId} not found or expired`);
    return NextResponse.json({ error: 'Order not found or purged' }, { status: 404 });
  }

  const prevStatus = order.status;

  // 1. If StealthEX order
  if ((order as any).provider === 'StealthEX') {
    try {
      const stealthStatus = await getStealthExchangeStatus(orderId);
      if (stealthStatus) {
        // StealthEX statuses: 'waiting', 'confirming', 'exchanging', 'sending', 'finished', 'failed', 'refunded'
        if (stealthStatus.status === 'waiting') {
          order.status = 'PENDING_DEPOSIT';
          order.statusMessage = 'Awaiting real blockchain deposit on the network...';
        } else if (stealthStatus.status === 'confirming') {
          order.status = 'DEPOSIT_CONFIRMING';
          order.statusMessage = 'Deposit detected! Confirming blocks on-chain...';
          order.hops[0].status = 'completed';
          if (order.hops[1]) order.hops[1].status = 'active';
          if (stealthStatus.tx_from) order.depositTxHash = stealthStatus.tx_from;

          if (prevStatus !== 'DEPOSIT_CONFIRMING') {
            logger.statusChange(orderId, 'DEPOSIT_CONFIRMING', 'StealthEX deposit confirmed', stealthStatus.tx_from);
          }
        } else if (stealthStatus.status === 'exchanging' || stealthStatus.status === 'sending') {
          order.status = order.isPrivacyEnhanced ? 'PRIVACY_HOP_IN_PROGRESS' : 'PAYOUT_BROADCASTING';
          order.statusMessage = 'Exchange in progress. Routing liquidity to your destination...';
          if (order.hops[1]) order.hops[1].status = 'active';
          if (stealthStatus.tx_from) order.depositTxHash = stealthStatus.tx_from;
        } else if (stealthStatus.status === 'finished') {
          order.status = 'COMPLETED';
          order.statusMessage = 'Exchange complete! Real payout broadcasted to your wallet.';
          order.hops.forEach((h) => (h.status = 'completed'));
          if (stealthStatus.tx_to) order.payoutTxHash = stealthStatus.tx_to;
          if (stealthStatus.amount_to) order.settleAmount = parseFloat(stealthStatus.amount_to);

          if (prevStatus !== 'COMPLETED') {
            logger.orderCompleted(orderId, stealthStatus.tx_to, parseFloat(stealthStatus.amount_to), order.toAsset.symbol);
          }
        }
      }
    } catch (err: any) {
      logger.error('STEALTHEX_STATUS_POLL_ERROR', err.message, { orderId });
    }

    return NextResponse.json(order);
  }

  // 2. Default: SideShift order
  try {
    const liveShift = await getRealShiftStatus(orderId);
    if (liveShift) {
      if (liveShift.status === 'waiting') {
        order.status = 'PENDING_DEPOSIT';
        order.statusMessage = 'Awaiting real blockchain deposit on the network...';
      } else if (liveShift.status === 'pending') {
        order.status = 'DEPOSIT_CONFIRMING';
        order.statusMessage = 'Deposit detected! Confirming blocks on-chain...';
        order.hops[0].status = 'completed';
        if (order.hops[1]) order.hops[1].status = 'active';
        if (liveShift.depositHash) order.depositTxHash = liveShift.depositHash;

        if (prevStatus !== 'DEPOSIT_CONFIRMING') {
          logger.statusChange(orderId, 'DEPOSIT_CONFIRMING', 'Deposit detected on blockchain', liveShift.depositHash);
        }
      } else if (liveShift.status === 'processing' || liveShift.status === 'settling') {
        order.status = order.isPrivacyEnhanced ? 'PRIVACY_HOP_IN_PROGRESS' : 'PAYOUT_BROADCASTING';
        order.statusMessage = 'Exchange in progress. Routing liquidity to your destination...';
        if (order.hops[1]) order.hops[1].status = 'active';
        if (liveShift.depositHash) order.depositTxHash = liveShift.depositHash;

        if (prevStatus !== order.status) {
          logger.statusChange(orderId, order.status, 'Swapping liquidity', liveShift.depositHash);
        }
      } else if (liveShift.status === 'settled') {
        order.status = 'COMPLETED';
        order.statusMessage = 'Exchange complete! Real payout broadcasted to your wallet.';
        order.hops.forEach((h) => (h.status = 'completed'));
        if (liveShift.settleHash) order.payoutTxHash = liveShift.settleHash;
        if (liveShift.settleAmount) order.settleAmount = parseFloat(liveShift.settleAmount);

        if (prevStatus !== 'COMPLETED') {
          logger.orderCompleted(orderId, liveShift.settleHash, parseFloat(liveShift.settleAmount), liveShift.settleCoin);
        }
      }
    }
  } catch (err: any) {
    logger.error('STATUS_POLL_ERROR', err.message, { orderId });
  }

  return NextResponse.json(order);
}

// Zero-knowledge manual purge endpoint
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const orderId = params.id;
  const deleted = orderStore.purgeOrder(orderId);

  if (deleted) {
    logger.purge(orderId);
  }

  return NextResponse.json({
    success: deleted,
    message: deleted ? 'Order metadata permanently erased from memory' : 'Order not found',
  });
}
