import { Router } from 'express';
import { SubscriptionController } from '../controllers/subscription.controller';
import { authenticate } from '../middleware/auth.middleware';

export const createSubscriptionRoutes = (
  subscriptionController: SubscriptionController
): Router => {
  const router = Router();

  router.get('/me', authenticate, (req, res) =>
    subscriptionController.getCurrentSubscription(req, res)
  );

  router.post('/cancel', authenticate, (req, res) =>
    subscriptionController.cancelSubscription(req, res)
  );

  return router;
};
