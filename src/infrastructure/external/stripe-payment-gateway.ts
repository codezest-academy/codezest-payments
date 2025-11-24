import Stripe from 'stripe';
import {
  PaymentGatewayInterface,
  CheckoutSessionParams,
  CheckoutSession,
  Customer,
  WebhookEvent,
} from '../../domain/repositories/payment-gateway.interface';
import { PaymentError } from '../../domain/errors';
import config from '../../config';
import logger from '../../common/logger';

/**
 * Stripe Payment Gateway Adapter
 * Implements PaymentGatewayInterface using Strategy Pattern
 * Allows swapping to PayPal or other providers without changing business logic
 */
export class StripePaymentGateway implements PaymentGatewayInterface {
  private stripe: Stripe;

  constructor(apiKey: string) {
    this.stripe = new Stripe(apiKey, {
      apiVersion: '2023-10-16',
      typescript: true,
    });

    logger.info('Stripe payment gateway initialized');
  }

  /**
   * Create a checkout session for subscription purchase
   */
  async createCheckoutSession(params: CheckoutSessionParams): Promise<CheckoutSession> {
    try {
      logger.info('Creating Stripe checkout session', {
        userId: params.userId,
        plan: params.plan,
      });

      const sessionParams: Stripe.Checkout.SessionCreateParams = {
        mode: 'subscription',
        line_items: [
          {
            price: params.priceId,
            quantity: 1,
          },
        ],
        success_url: params.successUrl,
        cancel_url: params.cancelUrl,
        metadata: {
          userId: params.userId,
          plan: params.plan,
        },
      };

      // Add customer if provided
      if (params.customerId) {
        sessionParams.customer = params.customerId;
      } else {
        // Stripe will create a new customer
        sessionParams.customer_creation = 'always';
      }

      // Add discount if coupon provided
      if (params.couponId) {
        sessionParams.discounts = [
          {
            coupon: params.couponId,
          },
        ];
      }

      const session = await this.stripe.checkout.sessions.create(sessionParams);

      if (!session.url) {
        throw new PaymentError('Checkout session URL not generated', 'SESSION_URL_MISSING');
      }

      logger.info('Stripe checkout session created', {
        sessionId: session.id,
        userId: params.userId,
      });

      return {
        id: session.id,
        url: session.url,
      };
    } catch (error) {
      logger.error('Failed to create Stripe checkout session', { error, params });
      if (error instanceof Stripe.errors.StripeError) {
        throw new PaymentError(error.message, error.code || 'STRIPE_ERROR');
      }
      throw error;
    }
  }

  /**
   * Create a customer in Stripe
   */
  async createCustomer(email: string, metadata?: Record<string, string>): Promise<Customer> {
    try {
      logger.info('Creating Stripe customer', { email });

      const customerParams: Stripe.CustomerCreateParams = {
        email,
        ...(metadata ? { metadata } : {}),
      };

      const customer = await this.stripe.customers.create(customerParams);

      logger.info('Stripe customer created', { customerId: customer.id, email });

      return {
        id: customer.id,
        email: customer.email || email,
      };
    } catch (error) {
      logger.error('Failed to create Stripe customer', { error, email });
      if (error instanceof Stripe.errors.StripeError) {
        throw new PaymentError(error.message, error.code || 'STRIPE_ERROR');
      }
      throw error;
    }
  }

  /**
   * Cancel a subscription in Stripe
   */
  async cancelSubscription(subscriptionId: string): Promise<void> {
    try {
      logger.info('Canceling Stripe subscription', { subscriptionId });

      await this.stripe.subscriptions.cancel(subscriptionId);

      logger.info('Stripe subscription canceled', { subscriptionId });
    } catch (error) {
      logger.error('Failed to cancel Stripe subscription', { error, subscriptionId });
      if (error instanceof Stripe.errors.StripeError) {
        throw new PaymentError(error.message, error.code || 'STRIPE_ERROR');
      }
      throw error;
    }
  }

  /**
   * Construct and verify webhook event
   * CRITICAL: This verifies the webhook signature to prevent malicious requests
   */
  async constructWebhookEvent(payload: string, signature: string): Promise<WebhookEvent> {
    try {
      const event = this.stripe.webhooks.constructEvent(
        payload,
        signature,
        config.stripe.webhookSecret
      );

      logger.info('Webhook event verified', { eventId: event.id, type: event.type });

      return {
        id: event.id,
        type: event.type,
        data: {
          object: event.data.object,
        },
      };
    } catch (error) {
      logger.error('Webhook signature verification failed', { error });
      if (error instanceof Stripe.errors.StripeSignatureVerificationError) {
        throw new PaymentError('Invalid webhook signature', 'INVALID_SIGNATURE');
      }
      throw error;
    }
  }

  /**
   * Get customer by ID
   */
  async getCustomer(customerId: string): Promise<Customer> {
    try {
      logger.info('Getting Stripe customer', { customerId });

      const customer = await this.stripe.customers.retrieve(customerId);

      if (customer.deleted) {
        throw new PaymentError('Customer has been deleted', 'CUSTOMER_DELETED');
      }

      return {
        id: customer.id,
        email: (customer as Stripe.Customer).email || '',
      };
    } catch (error) {
      logger.error('Failed to get Stripe customer', { error, customerId });
      if (error instanceof Stripe.errors.StripeError) {
        throw new PaymentError(error.message, error.code || 'STRIPE_ERROR');
      }
      throw error;
    }
  }
}

// Export singleton instance
export const stripeGateway = new StripePaymentGateway(config.stripe.apiKey);
