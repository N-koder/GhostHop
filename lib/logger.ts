// Formatted structured logger for Vercel Runtime Logs
export const logger = {
  quote: (from: string, to: string, amount: number, rate: number, settleAmount: number) => {
    console.log(
      `[GHOSTHOP:QUOTE] 📊 Request: ${amount} ${from.toUpperCase()} ➔ ${to.toUpperCase()} | Rate: ${rate} | Settle: ~${settleAmount}`
    );
  },

  orderCreated: (orderId: string, from: string, to: string, depositAmount: number, depositAddress: string, recipientAddress: string, affiliateId: string) => {
    // Truncate recipient address for user privacy in logs
    const maskedRecipient = recipientAddress.length > 10 
      ? `${recipientAddress.slice(0, 6)}...${recipientAddress.slice(-4)}`
      : recipientAddress;

    console.log(
      `[GHOSTHOP:ORDER_CREATE] 🚀 Order #${orderId} CREATED\n` +
      `  • Pair: ${depositAmount} ${from.toUpperCase()} ➔ ${to.toUpperCase()}\n` +
      `  • Real Deposit Address: ${depositAddress}\n` +
      `  • Recipient: ${maskedRecipient}\n` +
      `  • Affiliate Credited: ${affiliateId}`
    );
  },

  statusChange: (orderId: string, status: string, message: string, txHash?: string) => {
    console.log(
      `[GHOSTHOP:STATUS] 🔄 Order #${orderId} ➔ ${status} | "${message}"${txHash ? ` | Tx: ${txHash}` : ''}`
    );
  },

  orderCompleted: (orderId: string, payoutTxHash?: string, settleAmount?: number, settleCoin?: string) => {
    console.log(
      `[GHOSTHOP:COMPLETED] ✅ Order #${orderId} SUCCESSFULLY DELIVERED!\n` +
      `  • Payout: ${settleAmount || 'N/A'} ${settleCoin || ''}\n` +
      `  • Payout Tx Hash: ${payoutTxHash || 'Broadcasted'}`
    );
  },

  purge: (orderId: string) => {
    console.log(`[GHOSTHOP:PURGE] 🧹 Order #${orderId} correlation memory permanently wiped.`);
  },

  error: (context: string, message: string, details?: any) => {
    console.error(
      `[GHOSTHOP:ERROR] ❌ ${context}: ${message}`,
      details ? `\n  Details: ${typeof details === 'object' ? JSON.stringify(details) : details}` : ''
    );
  },
};
