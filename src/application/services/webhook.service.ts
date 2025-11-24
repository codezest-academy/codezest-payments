import { randomUUID } from 'crypto';
import { WebhookEvent } from '../../domain/repositories/payment-gateway.interface';
import { SubscriptionRepository } from '../../domain/repositories/subscription.repository.interface';
import { EventPublisherInterface } from '../../domain/repositories/event-publisher.interface';
import { Subscription, SubscriptionPlan, SubscriptionStatus } from '../../domain';
import {
  PAYMENT_EVENTS,
  PaymentSucceededEvent,
  PaymentFailedEvent,
  SubscriptionCreatedEvent,
  SubscriptionRenewedEvent,
} from '../../domain/events/payment.events';
import { CouponService } from './coupon.service';
import logger from '../../common/logger';

export class WebhookService {
  constructor(
    private subscriptionRepository: SubscriptionRepository,
    private eventPublisher: EventPublisherInterface,
    private couponService: CouponService
  ) {}

  /**
   * Handle checkout.session.completed event
   */
  async handleCheckoutCompleted(event: WebhookEvent): Promise<void> {
    try {
      const session = event.data.object as any;

      logger.info('Handling checkout.session.completed', { sessionId: session.id });

      const userId = session.metadata?.userId;
      const plan = session.metadata?.plan;
      const couponCode = session.metadata?.couponCode;

      if (!userId || !plan) {
        logger.error('Missing metadata in checkout session', { sessionId: session.id });
        return;
      }

      // Extract Stripe IDs
      const stripeCustomerId = session.customer;
      const stripeSubscriptionId = session.subscription;
      const amountTotal = session.amount_total || 0;

      // Create or update subscription
      let subscription = await this.subscriptionRepository.findByUserId(userId);

      if (subscription) {
        // Update existing subscription
        subscription.activate();
        subscription.setStripeCustomerId(stripeCustomerId);
        subscription.setStripeSubscriptionId(stripeSubscriptionId);
        await this.subscriptionRepository.update(subscription);
      } else {
        // Create new subscription
        const now = new Date();
        const periodEnd = new Date(now);
        periodEnd.setMonth(periodEnd.getMonth() + 1); // 1 month subscription

        subscription = new Subscription({
          id: randomUUID(),
          userId,
          plan: plan as SubscriptionPlan,
          status: SubscriptionStatus.Active,
          stripeCustomerId,
          stripeSubscriptionId,
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
          createdAt: now,
          updatedAt: now,
        });

        await this.subscriptionRepository.create(subscription);
      }

      // Record coupon redemption if coupon was used
      if (couponCode) {
        const coupon = await this.couponService.getCouponByCode(couponCode);
        if (coupon) {
          await this.couponService.recordRedemption(userId, coupon.id, session.id);
        }
      }

      // Publish events
      const paymentEvent: PaymentSucceededEvent = {
        userId,
        subscriptionId: subscription.id,
        plan,
        amount: amountTotal,
        transactionId: session.id,
      };

      await this.eventPublisher.publish(PAYMENT_EVENTS.PAYMENT_SUCCEEDED, paymentEvent);

      const subscriptionEvent: SubscriptionCreatedEvent = {
        userId,
        subscriptionId: subscription.id,
        plan,
        validUntil: subscription.currentPeriodEnd.toISOString(),
      };

      await this.eventPublisher.publish(PAYMENT_EVENTS.SUBSCRIPTION_CREATED, subscriptionEvent);

      logger.info('Checkout completed successfully', { userId, subscriptionId: subscription.id });
    } catch (error) {
      logger.error('Error handling checkout.session.completed', { error, eventId: event.id });
      throw error;
    }
  }

  /**
   * Handle invoice.payment_succeeded event (renewal)
   */
  async handleInvoicePaymentSucceeded(event: WebhookEvent): Promise<void> {
    try {
      const invoice = event.data.object as any;

      logger.info('Handling invoice.payment_succeeded', { invoiceId: invoice.id });

      const stripeSubscriptionId = invoice.subscription;

      if (!stripeSubscriptionId) {
        logger.warn('No subscription ID in invoice', { invoiceId: invoice.id });
        return;
      }

      // Find subscription by Stripe ID
      const subscription = await this.subscriptionRepository.findByStripeId(stripeSubscriptionId);

      if (!subscription) {
        logger.error('Subscription not found', { stripeSubscriptionId });
        return;
      }

      // Renew subscription
      const newPeriodEnd = new Date(invoice.period_end * 1000);
      subscription.renew(newPeriodEnd);

      await this.subscriptionRepository.update(subscription);

      // Publish event
      const renewalEvent: SubscriptionRenewedEvent = {
        userId: subscription.userId,
        subscriptionId: subscription.id,
        newPeriodEnd: newPeriodEnd.toISOString(),
        amount: invoice.amount_paid || 0,
      };

      await this.eventPublisher.publish(PAYMENT_EVENTS.SUBSCRIPTION_RENEWED, renewalEvent);

      logger.info('Subscription renewed successfully', { subscriptionId: subscription.id });
    } catch (error) {
      logger.error('Error handling invoice.payment_succeeded', { error, eventId: event.id });
      throw error;
    }
  }

  /**
   * Handle invoice.payment_failed event
   */
  async handleInvoicePaymentFailed(event: WebhookEvent): Promise<void> {
    try {
      const invoice = event.data.object as any;

      logger.info('Handling invoice.payment_failed', { invoiceId: invoice.id });

      const stripeSubscriptionId = invoice.subscription;

      if (!stripeSubscriptionId) {
        logger.warn('No subscription ID in invoice', { invoiceId: invoice.id });
        return;
      }

      // Find subscription
      const subscription = await this.subscriptionRepository.findByStripeId(stripeSubscriptionId);

      if (!subscription) {
        logger.error('Subscription not found', { stripeSubscriptionId });
        return;
      }

      // Mark as past due
      subscription.markPastDue();
      await this.subscriptionRepository.update(subscription);

      // Publish event
      const failedEvent: PaymentFailedEvent = {
        userId: subscription.userId,
        subscriptionId: subscription.id,
        reason: 'Payment failed',
        amount: invoice.amount_due || 0,
      };

      await this.eventPublisher.publish(PAYMENT_EVENTS.PAYMENT_FAILED, failedEvent);

      logger.info('Subscription marked as past due', { subscriptionId: subscription.id });
    } catch (error) {
      logger.error('Error handling invoice.payment_failed', { error, eventId: event.id });
      throw error;
    }
  }

  /**
   * Handle customer.subscription.deleted event
   */
  async handleSubscriptionDeleted(event: WebhookEvent): Promise<void> {
    try {
      const stripeSubscription = event.data.object as any;

      logger.info('Handling customer.subscription.deleted', {
        subscriptionId: stripeSubscription.id,
      });

      // Find subscription
      const subscription = await this.subscriptionRepository.findByStripeId(stripeSubscription.id);

      if (!subscription) {
        logger.error('Subscription not found', { stripeSubscriptionId: stripeSubscription.id });
        return;
      }

      // Cancel subscription
      subscription.cancel();
      await this.subscriptionRepository.update(subscription);

      logger.info('Subscription deleted', { subscriptionId: subscription.id });
    } catch (error) {
      logger.error('Error handling customer.subscription.deleted', { error, eventId: event.id });
      throw error;
    }
  }

  /**
   * Main webhook event handler
   * Routes events to appropriate handlers
   */
  async handleWebhook(event: WebhookEvent): Promise<void> {
    logger.info('Processing webhook event', { type: event.type, id: event.id });

    switch (event.type) {
      case 'checkout.session.completed':
        await this.handleCheckoutCompleted(event);
        break;

      case 'invoice.payment_succeeded':
        await this.handleInvoicePaymentSucceeded(event);
        break;

      case 'invoice.payment_failed':
        await this.handleInvoicePaymentFailed(event);
        break;

      case 'customer.subscription.deleted':
        await this.handleSubscriptionDeleted(event);
        break;

      default:
        logger.warn('Unhandled webhook event type', { type: event.type });
    }
  }
}
