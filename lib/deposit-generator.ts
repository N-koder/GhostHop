import { Network } from '@/types/swap';

// Deterministic or randomized realistic address generator for demo & production staging
export function generateDepositAddress(network: Network): string {
  const randomHex = (len: number) => 
    Array.from({ length: len }, () => Math.floor(Math.random() * 16).toString(16)).join('');

  switch (network) {
    case 'BTC':
      return `bc1q${randomHex(38)}`;
    case 'ETH':
    case 'BSC':
      return `0x${randomHex(40)}`;
    case 'SOL':
      // Base58-like string
      const b58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
      return Array.from({ length: 44 }, () => b58[Math.floor(Math.random() * b58.length)]).join('');
    case 'TRX':
      return `T${randomHex(33).toUpperCase()}`;
    case 'XMR':
      // Monero primary address starts with 4 or 8 (subaddress), 95 chars
      return `8${randomHex(94)}`;
    case 'LTC':
      return `ltc1q${randomHex(38)}`;
    case 'DOGE':
      return `D${randomHex(33)}`;
    default:
      return `0x${randomHex(40)}`;
  }
}
