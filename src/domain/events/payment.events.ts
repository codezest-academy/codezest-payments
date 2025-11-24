export interface PaymentSucceededEvent {
  userId: string;
  subscriptionId: string;
  plan: string;
  amount: number;
  transactionId: string;
}

export interface PaymentFailedEvent {
  userId: string;
  subscriptionId?: string;
  reason: string;
  amount: number;
}

export interface SubscriptionCreatedEvent {
  userId: string;
  subscriptionId: string;
  plan: string;
  validUntil: string;
}

export interface SubscriptionCanceledEvent {
  userId: string;
  subscriptionId: string;
  canceledAt: string;
  validUntil: string;
}

export interface SubscriptionRenewedEvent {
  userId: string;
  subscriptionId: string;
  newPeriodEnd: string;
  amount: number;
}

export const PAYMENT_EVENTS = {
  PAYMENT_SUCCEEDED: 'Payment.Succeeded',
  PAYMENT_FAILED: 'Payment.Failed',
  SUBSCRIPTION_CREATED: 'Subscription.Created',
  SUBSCRIPTION_CANCELED: 'Subscription.Canceled',
  SUBSCRIPTION_RENEWED: 'Subscription.Renewed',
} as const;
