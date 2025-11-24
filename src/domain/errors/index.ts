export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainError';
    Error.captureStackTrace(this, this.constructor);
  }
}

export class PaymentError extends DomainError {
  constructor(
    message: string,
    public code: string
  ) {
    super(message);
    this.name = 'PaymentError';
  }
}

export class SubscriptionError extends DomainError {
  constructor(
    message: string,
    public code: string
  ) {
    super(message);
    this.name = 'SubscriptionError';
  }
}

export class CouponError extends DomainError {
  constructor(
    message: string,
    public code: string
  ) {
    super(message);
    this.name = 'CouponError';
  }
}

export class ValidationError extends DomainError {
  constructor(
    message: string,
    public fields?: Record<string, string>
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends DomainError {
  constructor(resource: string, identifier: string) {
    super(`${resource} not found: ${identifier}`);
    this.name = 'NotFoundError';
  }
}
