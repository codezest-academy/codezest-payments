export enum SubscriptionPlan {
  Free = 'FREE',
  Pro = 'PRO',
  Enterprise = 'ENTERPRISE',
}

export enum SubscriptionStatus {
  Active = 'ACTIVE',
  Canceled = 'CANCELED',
  Expired = 'EXPIRED',
  Paused = 'PAUSED',
  PastDue = 'PAST_DUE',
}

export enum TransactionStatus {
  Pending = 'PENDING',
  Processing = 'PROCESSING',
  Succeeded = 'SUCCEEDED',
  Failed = 'FAILED',
  Refunded = 'REFUNDED',
}

export enum InvoiceStatus {
  Draft = 'DRAFT',
  Sent = 'SENT',
  Paid = 'PAID',
  Overdue = 'OVERDUE',
  Canceled = 'CANCELED',
}

export enum PaymentMethodType {
  Card = 'CARD',
  PayPal = 'PAYPAL',
  BankTransfer = 'BANK_TRANSFER',
}

export enum DiscountType {
  Percentage = 'PERCENTAGE',
  Fixed = 'FIXED',
}
