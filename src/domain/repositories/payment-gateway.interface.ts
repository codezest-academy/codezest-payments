export interface CheckoutSessionParams {
  userId: string;
  customerId?: string;
  priceId: string;
  plan: string;
  couponId?: string;
  successUrl: string;
  cancelUrl: string;
}

export interface CheckoutSession {
  id: string;
  url: string;
}

export interface Customer {
  id: string;
  email: string;
}

export interface WebhookEvent {
  id: string;
  type: string;
  data: {
    object: unknown;
  };
}

/**
 * Payment Gateway Interface (Strategy Pattern)
 * Allows swapping payment providers (Stripe, PayPal) without changing business logic
 */
export interface PaymentGatewayInterface {
  /**
   * Create a checkout session for subscription purchase
   */
  createCheckoutSession(params: CheckoutSessionParams): Promise<CheckoutSession>;

  /**
   * Create a customer in the payment gateway
   */
  createCustomer(email: string, metadata?: Record<string, string>): Promise<Customer>;

  /**
   * Cancel a subscription
   */
  cancelSubscription(subscriptionId: string): Promise<void>;

  /**
   * Construct and verify webhook event
   */
  constructWebhookEvent(payload: string, signature: string): Promise<WebhookEvent>;

  /**
   * Get customer by ID
   */
  getCustomer(customerId: string): Promise<Customer>;
}
