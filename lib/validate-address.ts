import { Network } from '@/types/swap';

export function validateCryptoAddress(address: string, network: Network): { isValid: boolean; error?: string } {
  if (!address || typeof address !== 'string') {
    return { isValid: false, error: 'Address is required' };
  }

  const clean = address.trim();

  switch (network) {
    case 'BTC':
      // Bitcoin: Legacy (1...), SegWit P2SH (3...), Native SegWit (bc1q...), Taproot (bc1p...)
      const btcRegex = /^(1[a-km-zA-HJ-NP-Z1-9]{25,34}|3[a-km-zA-HJ-NP-Z1-9]{25,34}|bc1[a-z0-9]{39,59})$/i;
      if (!btcRegex.test(clean)) {
        return { isValid: false, error: 'Invalid Bitcoin address (must start with 1, 3, or bc1)' };
      }
      return { isValid: true };

    case 'ETH':
    case 'BSC':
      // EVM: 0x followed by 40 hex chars
      const evmRegex = /^0x[a-fA-F0-9]{40}$/;
      if (!evmRegex.test(clean)) {
        return { isValid: false, error: 'Invalid Ethereum/EVM address (must start with 0x and be 42 characters)' };
      }
      return { isValid: true };

    case 'SOL':
      // Solana: Base58 string, 32-44 characters
      const solRegex = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
      if (!solRegex.test(clean)) {
        return { isValid: false, error: 'Invalid Solana address (Base58, 32-44 characters)' };
      }
      return { isValid: true };

    case 'TRX':
      // TRON: starts with T, 34 characters
      const trxRegex = /^T[a-km-zA-HJ-NP-Z1-9]{33}$/;
      if (!trxRegex.test(clean)) {
        return { isValid: false, error: 'Invalid TRON address (must start with T and be 34 characters)' };
      }
      return { isValid: true };

    case 'LTC':
      // Litecoin: L..., M..., ltc1...
      const ltcRegex = /^(L[a-km-zA-HJ-NP-Z1-9]{26,35}|M[a-km-zA-HJ-NP-Z1-9]{26,35}|ltc1[a-z0-9]{39,59})$/i;
      if (!ltcRegex.test(clean)) {
        return { isValid: false, error: 'Invalid Litecoin address (must start with L, M, or ltc1)' };
      }
      return { isValid: true };

    case 'DOGE':
      // Dogecoin: D...
      const dogeRegex = /^D[5-9A-HJ-NP-U]{1}[1-9A-HJ-NP-Za-km-z]{32}$/;
      if (!dogeRegex.test(clean)) {
        return { isValid: false, error: 'Invalid Dogecoin address (must start with D)' };
      }
      return { isValid: true };

    default:
      if (clean.length < 15) {
        return { isValid: false, error: 'Address is too short' };
      }
      return { isValid: true };
  }
}
