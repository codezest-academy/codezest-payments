import {
  PaymentGatewayInterface,
  CheckoutSessionParams,
} from '../../domain/repositories/payment-gateway.interface';
import { SubscriptionRepository } from '../../domain/repositories/subscription.repository.interface';
import { CreateCheckoutSessionDto, CheckoutSessionResponseDto } from '../dtos/checkout.dto';
import { CouponService } from './coupon.service';
import { PaymentError } from '../../domain/errors';
import config from '../../config';
import logger from '../../common/logger';

export class CheckoutService {
  constructor(
    private paymentGateway: PaymentGatewayInterface,
    private subscriptionRepository: SubscriptionRepository,
    private couponService: CouponService
  ) {}

  /**
   * Create a checkout session for subscription purchase
   */
  async createCheckoutSession(dto: CreateCheckoutSessionDto): Promise<CheckoutSessionResponseDto> {
    try {
      logger.info('Creating checkout session', { userId: dto.userId, plan: dto.plan });

      // Validate coupon if provided
      let stripeCouponId: string | undefined;
      if (dto.couponCode) {
        const validationResult = await this.couponService.validateCoupon({
          userId: dto.userId,
          couponCode: dto.couponCode,
        });

        if (!validationResult.valid) {
          throw new PaymentError(validationResult.message || 'Invalid coupon', 'INVALID_COUPON');
        }

        // Get coupon to retrieve Stripe coupon ID
        const coupon = await this.couponService.getCouponByCode(dto.couponCode);
        if (coupon) {
          stripeCouponId = coupon.stripeCouponId;
        }
      }

      // Check if user already has a subscription
      const existingSubscription = await this.subscriptionRepository.findByUserId(dto.userId);
      let stripeCustomerId: string | undefined;

      if (existingSubscription) {
        stripeCustomerId = existingSubscription.stripeCustomerId;
      }

      // If no Stripe customer ID, we'll create one in the checkout session
      // Stripe will create the customer automatically

      // Get price ID based on plan
      const priceId =
        dto.plan === 'PRO' ? config.stripe.proPriceId : config.stripe.enterprisePriceId;

      if (!priceId) {
        throw new PaymentError('Price ID not configured for plan', 'MISSING_PRICE_ID');
      }

      // Create checkout session parameters
      const params: CheckoutSessionParams = {
        userId: dto.userId,
        priceId,
        plan: dto.plan,
        successUrl: dto.successUrl,
        cancelUrl: dto.cancelUrl,
        ...(stripeCustomerId ? { customerId: stripeCustomerId } : {}),
        ...(stripeCouponId ? { couponId: stripeCouponId } : {}),
      };

      // Create checkout session via payment gateway
      const session = await this.paymentGateway.createCheckoutSession(params);

      logger.info('Checkout session created successfully', {
        userId: dto.userId,
        sessionId: session.id,
        plan: dto.plan,
      });

      return {
        id: session.id,
        url: session.url,
      };
    } catch (error) {
      logger.error('Error creating checkout session', { error, dto });
      throw error;
    }
  }
}
