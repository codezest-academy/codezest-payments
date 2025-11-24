import { Request, Response } from 'express';
import { WebhookService } from '../../application/services/webhook.service';
import { PaymentGatewayInterface } from '../../domain/repositories/payment-gateway.interface';
import logger from '../../common/logger';

export interface CheckoutSessionResponseDto {
  id: string;
  url: string;
}

/**
 * Webhook Controller
 * Handles Stripe webhook events
 */
export class WebhookController {
  constructor(
    private webhookService: WebhookService,
    private paymentGateway: PaymentGatewayInterface
  ) {}

  /**
   * @swagger
   * /api/webhooks/stripe:
   *   post:
   *     summary: Handle Stripe webhook events
   *     description: Processes Stripe webhook events (checkout completed, payment succeeded/failed, subscription deleted)
   *     tags: [Webhooks]
   *     security: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             description: Stripe webhook event payload
   *     responses:
   *       200:
   *         description: Webhook processed successfully
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success:
   *                   type: boolean
   *                   example: true
   *                 message:
   *                   type: string
   *                   example: Webhook processed successfully
   *       400:
   *         description: Invalid webhook signature or payload
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  async handleStripeWebhook(req: Request, res: Response): Promise<void> {
    try {
      const signature = req.headers['stripe-signature'] as string;

      if (!signature) {
        res.status(400).json({
          success: false,
          error: {
            message: 'Missing stripe-signature header',
            code: 'MISSING_SIGNATURE',
          },
        });
        return;
      }

      // Get raw body (must be configured in Express)
      const payload = (req as any).rawBody || JSON.stringify(req.body);

      logger.info('Received Stripe webhook', { signature: signature.substring(0, 20) });

      // Verify and construct webhook event
      const event = await this.paymentGateway.constructWebhookEvent(payload, signature);

      // Process the event
      await this.webhookService.handleWebhook(event);

      res.status(200).json({
        success: true,
        message: 'Webhook processed successfully',
      });
    } catch (error) {
      logger.error('Failed to process webhook', { error });
      throw error;
    }
  }
}
