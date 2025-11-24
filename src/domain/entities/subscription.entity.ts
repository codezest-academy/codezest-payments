import { SubscriptionError } from '../errors';
import { SubscriptionPlan, SubscriptionStatus } from './enums';

export interface SubscriptionProps {
  id: string;
  userId: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  createdAt: Date;
  updatedAt: Date;
}

export class Subscription {
  private _id: string;
  private _userId: string;
  private _plan: SubscriptionPlan;
  private _status: SubscriptionStatus;
  private _stripeCustomerId?: string;
  private _stripeSubscriptionId?: string;
  private _currentPeriodStart: Date;
  private _currentPeriodEnd: Date;
  private _createdAt: Date;
  private _updatedAt: Date;

  constructor(props: SubscriptionProps) {
    this._id = props.id;
    this._userId = props.userId;
    this._plan = props.plan;
    this._status = props.status;
    this._currentPeriodStart = props.currentPeriodStart;
    this._currentPeriodEnd = props.currentPeriodEnd;
    this._createdAt = props.createdAt;
    this._updatedAt = props.updatedAt;

    // Only assign optional properties if they exist
    if (props.stripeCustomerId) {
      this._stripeCustomerId = props.stripeCustomerId;
    }
    if (props.stripeSubscriptionId) {
      this._stripeSubscriptionId = props.stripeSubscriptionId;
    }
  }

  // Getters
  get id(): string {
    return this._id;
  }

  get userId(): string {
    return this._userId;
  }

  get plan(): SubscriptionPlan {
    return this._plan;
  }

  get status(): SubscriptionStatus {
    return this._status;
  }

  get stripeCustomerId(): string | undefined {
    return this._stripeCustomerId;
  }

  get stripeSubscriptionId(): string | undefined {
    return this._stripeSubscriptionId;
  }

  get currentPeriodStart(): Date {
    return this._currentPeriodStart;
  }

  get currentPeriodEnd(): Date {
    return this._currentPeriodEnd;
  }

  get createdAt(): Date {
    return this._createdAt;
  }

  get updatedAt(): Date {
    return this._updatedAt;
  }

  // Business logic methods

  /**
   * Activate the subscription
   */
  activate(): void {
    if (this._status === SubscriptionStatus.Active) {
      throw new SubscriptionError('Subscription is already active', 'ALREADY_ACTIVE');
    }

    this._status = SubscriptionStatus.Active;
    this._updatedAt = new Date();
  }

  /**
   * Cancel the subscription
   */
  cancel(): void {
    if (this._status === SubscriptionStatus.Canceled) {
      throw new SubscriptionError('Subscription is already canceled', 'ALREADY_CANCELED');
    }

    if (this._status === SubscriptionStatus.Expired) {
      throw new SubscriptionError('Cannot cancel an expired subscription', 'CANNOT_CANCEL_EXPIRED');
    }

    this._status = SubscriptionStatus.Canceled;
    this._updatedAt = new Date();
  }

  /**
   * Renew the subscription with a new period end date
   */
  renew(newPeriodEnd: Date): void {
    if (this._status !== SubscriptionStatus.Active) {
      throw new SubscriptionError('Can only renew active subscriptions', 'INVALID_STATUS');
    }

    if (newPeriodEnd <= this._currentPeriodEnd) {
      throw new SubscriptionError(
        'New period end must be after current period end',
        'INVALID_PERIOD'
      );
    }

    this._currentPeriodStart = this._currentPeriodEnd;
    this._currentPeriodEnd = newPeriodEnd;
    this._updatedAt = new Date();
  }

  /**
   * Mark subscription as past due (payment failed)
   */
  markPastDue(): void {
    if (this._status !== SubscriptionStatus.Active) {
      throw new SubscriptionError(
        'Can only mark active subscriptions as past due',
        'INVALID_STATUS'
      );
    }

    this._status = SubscriptionStatus.PastDue;
    this._updatedAt = new Date();
  }

  /**
   * Expire the subscription
   */
  expire(): void {
    if (this._status === SubscriptionStatus.Expired) {
      throw new SubscriptionError('Subscription is already expired', 'ALREADY_EXPIRED');
    }

    this._status = SubscriptionStatus.Expired;
    this._updatedAt = new Date();
  }

  /**
   * Check if subscription is currently active
   */
  isActive(): boolean {
    return this._status === SubscriptionStatus.Active && this._currentPeriodEnd > new Date();
  }

  /**
   * Check if subscription can be upgraded
   */
  canUpgrade(): boolean {
    return this._status === SubscriptionStatus.Active && this._plan !== SubscriptionPlan.Enterprise;
  }

  /**
   * Check if subscription has expired
   */
  hasExpired(): boolean {
    return new Date() > this._currentPeriodEnd;
  }

  /**
   * Update Stripe customer ID
   */
  setStripeCustomerId(customerId: string): void {
    this._stripeCustomerId = customerId;
    this._updatedAt = new Date();
  }

  /**
   * Update Stripe subscription ID
   */
  setStripeSubscriptionId(subscriptionId: string): void {
    this._stripeSubscriptionId = subscriptionId;
    this._updatedAt = new Date();
  }

  /**
   * Upgrade to a new plan
   */
  upgradePlan(newPlan: SubscriptionPlan): void {
    if (!this.canUpgrade()) {
      throw new SubscriptionError('Cannot upgrade this subscription', 'CANNOT_UPGRADE');
    }

    if (newPlan <= this._plan) {
      throw new SubscriptionError('New plan must be higher tier', 'INVALID_UPGRADE');
    }

    this._plan = newPlan;
    this._updatedAt = new Date();
  }
}
