export interface SideShiftCoinConfig {
  coin: string;
  network: string;
}

// Map internal currency IDs to SideShift's exact coin & network identifiers
export const SIDESHIFT_MAP: Record<string, SideShiftCoinConfig> = {
  btc: { coin: 'BTC', network: 'bitcoin' },
  eth: { coin: 'ETH', network: 'ethereum' },
  sol: { coin: 'SOL', network: 'solana' },
  'usdt-trc20': { coin: 'USDT', network: 'tron' },
  'usdt-erc20': { coin: 'USDT', network: 'ethereum' },
  'usdt-sol': { coin: 'USDT', network: 'solana' },
  'usdc-sol': { coin: 'USDC', network: 'solana' },
  ltc: { coin: 'LTC', network: 'litecoin' },
  doge: { coin: 'DOGE', network: 'dogecoin' },
  trx: { coin: 'TRX', network: 'tron' },
  bnb: { coin: 'BNB', network: 'bsc' },
};

export const AFFILIATE_ID = process.env.SIDESHIFT_AFFILIATE_ID || 'P4awe5boQ';
export const SECRET_KEY = process.env.SIDESHIFT_SECRET_KEY || 'bb2abca2ec270043dda7758fd5fd091769fbc52c962cec048ac1103389f41ba0';

export async function fetchLivePair(fromId: string, toId: string) {
  const from = SIDESHIFT_MAP[fromId] || { coin: fromId.toUpperCase(), network: 'mainnet' };
  const to = SIDESHIFT_MAP[toId] || { coin: toId.toUpperCase(), network: 'mainnet' };

  const pairKey = `${from.coin.toLowerCase()}-${from.network}/${to.coin.toLowerCase()}-${to.network}`;
  const res = await fetch(`https://sideshift.ai/api/v2/pair/${pairKey}`, {
    next: { revalidate: 15 },
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`SideShift pair error: ${errorText}`);
  }

  return await res.json();
}

export async function createRealShift({
  fromId,
  toId,
  recipientAddress,
  refundAddress,
}: {
  fromId: string;
  toId: string;
  recipientAddress: string;
  refundAddress?: string;
}) {
  const from = SIDESHIFT_MAP[fromId];
  const to = SIDESHIFT_MAP[toId];

  if (!from || !to) {
    throw new Error('Unsupported pair for live execution');
  }

  const payload: any = {
    depositCoin: from.coin,
    depositNetwork: from.network,
    settleCoin: to.coin,
    settleNetwork: to.network,
    settleAddress: recipientAddress,
    affiliateId: AFFILIATE_ID,
  };

  if (refundAddress && refundAddress.trim().length > 5) {
    payload.refundAddress = refundAddress.trim();
  }

  const res = await fetch('https://sideshift.ai/api/v2/shifts/variable', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || 'Failed to create real shift on SideShift');
  }

  return data;
}

export async function getRealShiftStatus(shiftId: string) {
  const res = await fetch(`https://sideshift.ai/api/v2/shifts/${shiftId}`, {
    cache: 'no-store',
  });

  if (!res.ok) {
    return null;
  }

  return await res.json();
}
