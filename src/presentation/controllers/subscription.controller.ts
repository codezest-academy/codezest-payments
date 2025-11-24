import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { SubscriptionService } from '../../application/services/subscription.service';
import logger from '../../common/logger';

/**
 * Subscription Controller
 * Handles subscription management operations
 */
export class SubscriptionController {
  constructor(private subscriptionService: SubscriptionService) {}

  /**
   * @swagger
   * /api/subscriptions/me:
   *   get:
   *     summary: Get current user's subscription
   *     description: Retrieves the authenticated user's active subscription
   *     tags: [Subscriptions]
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: Subscription retrieved successfully
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success:
   *                   type: boolean
   *                   example: true
   *                 data:
   *                   $ref: '#/components/schemas/SubscriptionDto'
   *       404:
   *         description: No subscription found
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
   */
  async getCurrentSubscription(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.userId!;

      logger.info('Getting subscription', { userId });

      const subscription = await this.subscriptionService.getSubscription(userId);

      res.status(200).json({
        success: true,
        data: subscription,
      });
    } catch (error) {
      logger.error('Failed to get subscription', { error });
      throw error;
    }
  }

  /**
   * @swagger
   * /api/subscriptions/cancel:
   *   post:
   *     summary: Cancel current subscription
   *     description: Cancels the authenticated user's active subscription
   *     tags: [Subscriptions]
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: Subscription canceled successfully
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success:
   *                   type: boolean
   *                   example: true
   *                 data:
   *                   $ref: '#/components/schemas/SubscriptionDto'
   *       404:
   *         description: No subscription found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       400:
   *         description: Cannot cancel subscription
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  async cancelSubscription(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.userId!;

      logger.info('Canceling subscription', { userId });

      const subscription = await this.subscriptionService.cancelSubscription(userId);

      res.status(200).json({
        success: true,
        data: subscription,
      });
    } catch (error) {
      logger.error('Failed to cancel subscription', { error });
      throw error;
    }
  }
}
