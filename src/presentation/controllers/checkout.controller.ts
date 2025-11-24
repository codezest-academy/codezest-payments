import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { CheckoutService } from '../../application/services/checkout.service';
import logger from '../../common/logger';

/**
 * Checkout Controller
 * Handles checkout session creation
 */
export class CheckoutController {
  constructor(private checkoutService: CheckoutService) {}

  /**
   * @swagger
   * /api/checkout/create-session:
   *   post:
   *     summary: Create a Stripe checkout session
   *     description: Creates a new Stripe checkout session for subscription purchase
   *     tags: [Checkout]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/CheckoutSessionRequest'
   *     responses:
   *       200:
   *         description: Checkout session created successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/CheckoutSessionResponse'
   *       400:
   *         description: Invalid request or coupon
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       401:
   *         description: Unauthorized
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       500:
   *         description: Internal server error
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  async createSession(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const { plan, couponCode, successUrl, cancelUrl } = req.body;

      logger.info('Creating checkout session', { userId, plan, couponCode });

      const result = await this.checkoutService.createCheckoutSession({
        userId,
        plan,
        couponCode,
        successUrl,
        cancelUrl,
      });

      res.status(200).json({
        success: true,
        data: {
          sessionId: result.id,
          sessionUrl: result.url,
        },
      });
    } catch (error) {
      logger.error('Failed to create checkout session', { error });
      throw error; // Will be caught by error middleware
    }
  }
}
