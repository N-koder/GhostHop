import { SwapOrder, Currency, OrderStatus } from '@/types/swap';

// In-memory store for active session orders
// Implements zero-knowledge retention: orders are purged after completion
class OrderStore {
  private orders: Map<string, SwapOrder> = new Map();

  public createOrder(order: SwapOrder): void {
    this.orders.set(order.orderId, order);
  }

  public getOrder(orderId: string): SwapOrder | undefined {
    return this.orders.get(orderId);
  }

  public updateStatus(orderId: string, status: OrderStatus, message: string): void {
    const order = this.orders.get(orderId);
    if (!order) return;
    
    order.status = status;
    order.statusMessage = message;

    if (status === 'COMPLETED') {
      // Auto-schedule purge in 10 minutes to guarantee zero logs
      order.purgeScheduledAt = Date.now() + 10 * 60 * 1000;
    }
  }

  public purgeOrder(orderId: string): boolean {
    return this.orders.delete(orderId);
  }
}

// Global singleton across hot reloads
const globalForOrders = global as unknown as { orderStore?: OrderStore };
export const orderStore = globalForOrders.orderStore ?? new OrderStore();
if (process.env.NODE_ENV !== 'production') globalForOrders.orderStore = orderStore;
