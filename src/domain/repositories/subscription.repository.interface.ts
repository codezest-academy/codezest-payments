import { Subscription } from '../entities/subscription.entity';

export interface SubscriptionRepository {
  /**
   * Find subscription by user ID
   */
  findByUserId(userId: string): Promise<Subscription | null>;

  /**
   * Find subscription by Stripe subscription ID
   */
  findByStripeId(stripeSubscriptionId: string): Promise<Subscription | null>;

  /**
   * Create a new subscription
   */
  create(subscription: Subscription): Promise<Subscription>;

  /**
   * Update an existing subscription
   */
  update(subscription: Subscription): Promise<Subscription>;

  /**
   * Delete a subscription
   */
  delete(id: string): Promise<void>;

  /**
   * Find all subscriptions for a user (for history)
   */
  findAllByUserId(userId: string): Promise<Subscription[]>;
}
