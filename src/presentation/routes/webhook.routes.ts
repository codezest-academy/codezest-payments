import { Router } from 'express';
import { WebhookController } from '../controllers/webhook.controller';

export const createWebhookRoutes = (webhookController: WebhookController): Router => {
  const router = Router();

  // No authentication for webhooks - verified by Stripe signature
  router.post('/stripe', (req, res) => webhookController.handleStripeWebhook(req, res));

  return router;
};
