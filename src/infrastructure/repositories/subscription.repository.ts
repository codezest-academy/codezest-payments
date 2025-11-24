import { PrismaClient } from '@codezest-academy/db';
import { CacheClientInterface } from '@codezest-academy/codezest-cache';
import { SubscriptionRepository as ISubscriptionRepository } from '../../domain/repositories/subscription.repository.interface';
import { Subscription } from '../../domain/entities/subscription.entity';
import { SubscriptionMapper } from '../../application/mappers/subscription.mapper';
import { NotFoundError } from '../../domain/errors';
import logger from '../../common/logger';

/**
 * Subscription Repository Implementation
 * Implements Repository Pattern with caching
 */
export class SubscriptionRepository implements ISubscriptionRepository {
  private readonly cachePrefix = 'subscription:';
  private readonly cacheTTL = 3600; // 1 hour

  constructor(
    private prisma: PrismaClient,
    private cache: CacheClientInterface
  ) {}

  /**
   * Find subscription by user ID
   */
  async findByUserId(userId: string): Promise<Subscription | null> {
    try {
      // Check cache first
      const cacheKey = `${this.cachePrefix}user:${userId}`;
      const cached = await this.cache.get<any>(cacheKey);

      if (cached) {
        logger.debug('Subscription found in cache', { userId });
        return SubscriptionMapper.toDomain(cached);
      }

      // Query database
      const prismaSubscription = await this.prisma.subscription.findUnique({
        where: { userId },
      });

      if (!prismaSubscription) {
        return null;
      }

      // Cache the result
      await this.cache.set(cacheKey, prismaSubscription, this.cacheTTL);

      return SubscriptionMapper.toDomain(prismaSubscription);
    } catch (error) {
      logger.error('Error finding subscription by user ID', { error, userId });
      throw error;
    }
  }

  /**
   * Find subscription by Stripe subscription ID
   */
  async findByStripeId(stripeSubscriptionId: string): Promise<Subscription | null> {
    try {
      // Check cache
      const cacheKey = `${this.cachePrefix}stripe:${stripeSubscriptionId}`;
      const cached = await this.cache.get<any>(cacheKey);

      if (cached) {
        logger.debug('Subscription found in cache', { stripeSubscriptionId });
        return SubscriptionMapper.toDomain(cached);
      }

      // Query database
      const prismaSubscription = await this.prisma.subscription.findUnique({
        where: { stripeSubscriptionId },
      });

      if (!prismaSubscription) {
        return null;
      }

      // Cache the result
      await this.cache.set(cacheKey, prismaSubscription, this.cacheTTL);

      return SubscriptionMapper.toDomain(prismaSubscription);
    } catch (error) {
      logger.error('Error finding subscription by Stripe ID', { error, stripeSubscriptionId });
      throw error;
    }
  }

  /**
   * Create a new subscription
   */
  async create(subscription: Subscription): Promise<Subscription> {
    try {
      const data = SubscriptionMapper.toPrismaCreate(subscription);

      const prismaSubscription = await this.prisma.subscription.create({
        data,
      });

      // Invalidate cache
      await this.invalidateCache(subscription.userId, subscription.stripeSubscriptionId);

      logger.info('Subscription created', { subscriptionId: prismaSubscription.id });

      return SubscriptionMapper.toDomain(prismaSubscription);
    } catch (error) {
      logger.error('Error creating subscription', { error, userId: subscription.userId });
      throw error;
    }
  }

  /**
   * Update an existing subscription
   */
  async update(subscription: Subscription): Promise<Subscription> {
    try {
      const data = SubscriptionMapper.toPrismaUpdate(subscription);

      const prismaSubscription = await this.prisma.subscription.update({
        where: { id: subscription.id },
        data,
      });

      // Invalidate cache
      await this.invalidateCache(subscription.userId, subscription.stripeSubscriptionId);

      logger.info('Subscription updated', { subscriptionId: subscription.id });

      return SubscriptionMapper.toDomain(prismaSubscription);
    } catch (error) {
      logger.error('Error updating subscription', { error, subscriptionId: subscription.id });
      throw error;
    }
  }

  /**
   * Delete a subscription
   */
  async delete(id: string): Promise<void> {
    try {
      const subscription = await this.prisma.subscription.findUnique({
        where: { id },
      });

      if (!subscription) {
        throw new NotFoundError('Subscription', id);
      }

      await this.prisma.subscription.delete({
        where: { id },
      });

      // Invalidate cache
      await this.invalidateCache(subscription.userId, subscription.stripeSubscriptionId);

      logger.info('Subscription deleted', { subscriptionId: id });
    } catch (error) {
      logger.error('Error deleting subscription', { error, subscriptionId: id });
      throw error;
    }
  }

  /**
   * Find all subscriptions for a user
   */
  async findAllByUserId(userId: string): Promise<Subscription[]> {
    try {
      const prismaSubscriptions = await this.prisma.subscription.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      });

      return prismaSubscriptions.map(
        (sub: {
          id: string;
          userId: string;
          plan: string;
          status: string;
          stripeCustomerId: string | null;
          stripeSubscriptionId: string | null;
          currentPeriodStart: Date;
          currentPeriodEnd: Date;
          createdAt: Date;
          updatedAt: Date;
        }) => SubscriptionMapper.toDomain(sub)
      );
    } catch (error) {
      logger.error('Error finding subscriptions by user ID', { error, userId });
      throw error;
    }
  }

  /**
   * Invalidate cache for a subscription
   */
  private async invalidateCache(userId: string, stripeSubscriptionId?: string): Promise<void> {
    try {
      await this.cache.del(`${this.cachePrefix}user:${userId}`);

      if (stripeSubscriptionId) {
        await this.cache.del(`${this.cachePrefix}stripe:${stripeSubscriptionId}`);
      }

      logger.debug('Subscription cache invalidated', { userId, stripeSubscriptionId });
    } catch (error) {
      logger.warn('Failed to invalidate subscription cache', { error, userId });
      // Don't throw - cache invalidation failures shouldn't break the main flow
    }
  }
}
