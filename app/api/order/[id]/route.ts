import { NextRequest, NextResponse } from 'next/server';
import { orderStore } from '@/lib/order-store';
import { getRealShiftStatus } from '@/lib/sideshift';

export const preferredRegion = 'fra1';
export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const orderId = params.id;
  const order = orderStore.getOrder(orderId);

  if (!order) {
    return NextResponse.json({ error: 'Order not found or purged' }, { status: 404 });
  }

  // Poll real on-chain shift status from SideShift
  try {
    const liveShift = await getRealShiftStatus(orderId);
    if (liveShift) {
      // Map SideShift statuses: 'waiting', 'pending', 'processing', 'settling', 'settled', 'refund'
      if (liveShift.status === 'waiting') {
        order.status = 'PENDING_DEPOSIT';
        order.statusMessage = 'Awaiting real blockchain deposit on the network...';
      } else if (liveShift.status === 'pending') {
        order.status = 'DEPOSIT_CONFIRMING';
        order.statusMessage = 'Deposit detected! Confirming blocks on-chain...';
        order.hops[0].status = 'completed';
        if (order.hops[1]) order.hops[1].status = 'active';
        if (liveShift.depositHash) order.depositTxHash = liveShift.depositHash;
      } else if (liveShift.status === 'processing' || liveShift.status === 'settling') {
        order.status = order.isPrivacyEnhanced ? 'PRIVACY_HOP_IN_PROGRESS' : 'PAYOUT_BROADCASTING';
        order.statusMessage = 'Exchange in progress. Routing liquidity to your destination...';
        if (order.hops[1]) order.hops[1].status = 'active';
        if (liveShift.depositHash) order.depositTxHash = liveShift.depositHash;
      } else if (liveShift.status === 'settled') {
        order.status = 'COMPLETED';
        order.statusMessage = 'Exchange complete! Real payout broadcasted to your wallet.';
        order.hops.forEach((h) => (h.status = 'completed'));
        if (liveShift.settleHash) order.payoutTxHash = liveShift.settleHash;
        if (liveShift.settleAmount) order.settleAmount = parseFloat(liveShift.settleAmount);
      }
    }
  } catch (err) {
    console.error('Failed to poll real SideShift status:', err);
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

  return NextResponse.json({
    success: deleted,
    message: deleted ? 'Order metadata permanently erased from memory' : 'Order not found',
  });
}
