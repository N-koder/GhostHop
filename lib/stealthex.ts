export const STEALTHEX_MAP: Record<string, string> = {
  btc: 'btc',
  eth: 'eth',
  sol: 'sol',
  xmr: 'xmr',
  'usdt-trc20': 'usdttrc20',
  'usdt-erc20': 'usdterc20',
  'usdt-sol': 'usdtsol',
  'usdc-sol': 'usdcsol',
  ltc: 'ltc',
  doge: 'doge',
  trx: 'trx',
  bnb: 'bnbbsc',
};

export const STEALTHEX_API_KEY = process.env.STEALTHEX_API_KEY || '66d3d341-637f-4acc-99bd-f96f667d2792';

export async function fetchStealthEstimate(fromId: string, toId: string, amount: number) {
  const fromSymbol = STEALTHEX_MAP[fromId] || fromId;
  const toSymbol = STEALTHEX_MAP[toId] || toId;

  const url = `https://api.stealthex.io/api/v2/estimate/${fromSymbol}/${toSymbol}?amount=${amount}`;
  const res = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${STEALTHEX_API_KEY}`,
    },
    next: { revalidate: 15 },
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`StealthEX estimate error: ${errorText}`);
  }

  const data = await res.json();
  const settleAmount = parseFloat(data.estimated_amount);
  const rate = settleAmount / amount;

  return {
    settleAmount,
    rate,
  };
}

export async function createStealthExchange({
  fromId,
  toId,
  amount,
  recipientAddress,
  refundAddress,
}: {
  fromId: string;
  toId: string;
  amount: number;
  recipientAddress: string;
  refundAddress?: string;
}) {
  const fromSymbol = STEALTHEX_MAP[fromId] || fromId;
  const toSymbol = STEALTHEX_MAP[toId] || toId;

  const payload: any = {
    currency_from: fromSymbol,
    currency_to: toSymbol,
    amount_from: amount.toString(),
    address_to: recipientAddress.trim(),
  };

  if (refundAddress && refundAddress.trim().length > 5) {
    payload.refund_address = refundAddress.trim();
  }

  const res = await fetch('https://api.stealthex.io/api/v2/exchange', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${STEALTHEX_API_KEY}`,
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.err?.details || data?.error || 'Failed to create exchange on StealthEX');
  }

  return {
    id: data.id,
    depositAddress: data.address_from,
    recipientAddress: data.address_to,
    depositAmount: parseFloat(data.amount_from),
    settleAmount: parseFloat(data.amount_to || data.expected_amount),
    status: data.status, // 'waiting', 'confirming', 'exchanging', 'sending', 'finished'
    provider: 'StealthEX',
  };
}

export async function getStealthExchangeStatus(exchangeId: string) {
  const res = await fetch(`https://api.stealthex.io/api/v2/exchange/${exchangeId}`, {
    headers: {
      'Authorization': `Bearer ${STEALTHEX_API_KEY}`,
    },
    cache: 'no-store',
  });

  if (!res.ok) return null;
  return await res.json();
}
