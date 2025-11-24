import { Subscription, SubscriptionProps } from '../../domain/entities/subscription.entity';
import { SubscriptionDto } from '../dtos/subscription.dto';

export class SubscriptionMapper {
  /**
   * Convert Prisma subscription to Domain entity
   */
  static toDomain(prismaSubscription: any): Subscription {
    const props: SubscriptionProps = {
      id: prismaSubscription.id,
      userId: prismaSubscription.userId,
      plan: prismaSubscription.plan,
      status: prismaSubscription.status,
      currentPeriodStart: new Date(prismaSubscription.currentPeriodStart),
      currentPeriodEnd: new Date(prismaSubscription.currentPeriodEnd),
      createdAt: new Date(prismaSubscription.createdAt),
      updatedAt: new Date(prismaSubscription.updatedAt),
      // Only include optional properties if they exist
      ...(prismaSubscription.stripeCustomerId
        ? { stripeCustomerId: prismaSubscription.stripeCustomerId }
        : {}),
      ...(prismaSubscription.stripeSubscriptionId
        ? { stripeSubscriptionId: prismaSubscription.stripeSubscriptionId }
        : {}),
    };

    return new Subscription(props);
  }

  /**
   * Convert Domain entity to DTO for API response
   */
  static toDto(subscription: Subscription): SubscriptionDto {
    return {
      id: subscription.id,
      userId: subscription.userId,
      plan: subscription.plan,
      status: subscription.status,
      currentPeriodStart: subscription.currentPeriodStart.toISOString(),
      currentPeriodEnd: subscription.currentPeriodEnd.toISOString(),
      createdAt: subscription.createdAt.toISOString(),
      updatedAt: subscription.updatedAt.toISOString(),
    };
  }

  /**
   * Convert Domain entity to Prisma create input
   */
  static toPrismaCreate(subscription: Subscription): any {
    return {
      id: subscription.id,
      userId: subscription.userId,
      plan: subscription.plan,
      status: subscription.status,
      stripeCustomerId: subscription.stripeCustomerId,
      stripeSubscriptionId: subscription.stripeSubscriptionId,
      currentPeriodStart: subscription.currentPeriodStart,
      currentPeriodEnd: subscription.currentPeriodEnd,
    };
  }

  /**
   * Convert Domain entity to Prisma update input
   */
  static toPrismaUpdate(subscription: Subscription): any {
    return {
      plan: subscription.plan,
      status: subscription.status,
      stripeCustomerId: subscription.stripeCustomerId,
      stripeSubscriptionId: subscription.stripeSubscriptionId,
      currentPeriodStart: subscription.currentPeriodStart,
      currentPeriodEnd: subscription.currentPeriodEnd,
      updatedAt: subscription.updatedAt,
    };
  }
}
