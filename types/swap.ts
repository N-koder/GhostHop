export type Network = 'BTC' | 'ETH' | 'SOL' | 'TRX' | 'BSC' | 'XMR' | 'LTC' | 'DOGE' | 'AVAX' | 'POLYGON' | 'ARB';

export interface Currency {
  id: string;
  symbol: string;
  name: string;
  network: Network;
  networkName: string;
  icon: string;
  decimals: number;
  minAmount: number;
  maxAmount: number;
  isPrivacyToken?: boolean;
}

export type OrderStatus = 
  | 'PENDING_DEPOSIT' 
  | 'DEPOSIT_CONFIRMING' 
  | 'PRIVACY_HOP_IN_PROGRESS' 
  | 'PAYOUT_BROADCASTING' 
  | 'COMPLETED' 
  | 'EXPIRED' 
  | 'PURGED';

export interface SwapQuote {
  fromAsset: string;
  toAsset: string;
  depositAmount: number;
  settleAmount: number;
  rate: number;
  minerFee: number;
  serviceFeePercent: number;
  isPrivacyEnhanced: boolean;
  isAirlockCleaning?: boolean;
  minAmount?: number;
  maxAmount?: number;
  routingPath: string[]; // e.g., ['BTC', 'XMR (Stealth)', 'ETH']
  estimatedDurationMinutes: number;
  expiresInSeconds: number;
}

export interface SwapOrder {
  orderId: string;
  createdAt: number;
  fromAsset: Currency;
  toAsset: Currency;
  depositAmount: number;
  settleAmount: number;
  depositAddress: string;
  recipientAddress: string;
  refundAddress?: string;
  status: OrderStatus;
  statusMessage: string;
  isPrivacyEnhanced: boolean;
  privacyDelayMinutes: number;
  hops: {
    hopNumber: number;
    description: string;
    status: 'pending' | 'active' | 'completed';
    txHash?: string;
  }[];
  depositTxHash?: string;
  payoutTxHash?: string;
  timeRemainingSeconds: number;
  purgeScheduledAt?: number;
  sideShiftId?: string;
  depositMin?: string;
  depositMax?: string;
}
