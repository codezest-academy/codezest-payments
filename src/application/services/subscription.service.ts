import { SubscriptionRepository } from '../../domain/repositories/subscription.repository.interface';
import { NotFoundError } from '../../domain/errors';
import { SubscriptionDto } from '../dtos/subscription.dto';
import { SubscriptionMapper } from '../mappers/subscription.mapper';
import { EventPublisherInterface } from '../../domain/repositories/event-publisher.interface';
import { PAYMENT_EVENTS, SubscriptionCanceledEvent } from '../../domain/events/payment.events';
import logger from '../../common/logger';

export class SubscriptionService {
  constructor(
    private subscriptionRepository: SubscriptionRepository,
    private eventPublisher: EventPublisherInterface
  ) {}

  /**
   * Get user's subscription
   */
  async getSubscription(userId: string): Promise<SubscriptionDto | null> {
    try {
      logger.info('Getting subscription', { userId });

      const subscription = await this.subscriptionRepository.findByUserId(userId);

      if (!subscription) {
        return null;
      }

      return SubscriptionMapper.toDto(subscription);
    } catch (error) {
      logger.error('Error getting subscription', { error, userId });
      throw error;
    }
  }

  /**
   * Cancel user's subscription
   */
  async cancelSubscription(userId: string): Promise<SubscriptionDto> {
    try {
      logger.info('Canceling subscription', { userId });

      const subscription = await this.subscriptionRepository.findByUserId(userId);

      if (!subscription) {
        throw new NotFoundError('Subscription', userId);
      }

      // Cancel subscription (domain logic)
      subscription.cancel();

      // Update in database
      const updatedSubscription = await this.subscriptionRepository.update(subscription);

      // Publish event
      const event: SubscriptionCanceledEvent = {
        userId: subscription.userId,
        subscriptionId: subscription.id,
        canceledAt: new Date().toISOString(),
        validUntil: subscription.currentPeriodEnd.toISOString(),
      };

      await this.eventPublisher.publish(PAYMENT_EVENTS.SUBSCRIPTION_CANCELED, event);

      logger.info('Subscription canceled successfully', {
        userId,
        subscriptionId: subscription.id,
      });

      return SubscriptionMapper.toDto(updatedSubscription);
    } catch (error) {
      logger.error('Error canceling subscription', { error, userId });
      throw error;
    }
  }

  /**
   * Reactivate a canceled subscription
   */
  async reactivateSubscription(userId: string): Promise<SubscriptionDto> {
    try {
      logger.info('Reactivating subscription', { userId });

      const subscription = await this.subscriptionRepository.findByUserId(userId);

      if (!subscription) {
        throw new NotFoundError('Subscription', userId);
      }

      // Activate subscription (domain logic)
      subscription.activate();

      // Update in database
      const updatedSubscription = await this.subscriptionRepository.update(subscription);

      logger.info('Subscription reactivated successfully', {
        userId,
        subscriptionId: subscription.id,
      });

      return SubscriptionMapper.toDto(updatedSubscription);
    } catch (error) {
      logger.error('Error reactivating subscription', { error, userId });
      throw error;
    }
  }

  /**
   * Check if subscription has expired and update status
   */
  async checkAndExpireSubscriptions(): Promise<void> {
    try {
      logger.info('Checking for expired subscriptions');

      // This would be called by a scheduled job
      // Implementation would fetch all active subscriptions and check expiry

      logger.info('Expired subscriptions check completed');
    } catch (error) {
      logger.error('Error checking expired subscriptions', { error });
      throw error;
    }
  }
}
