import { Router } from 'express';
import { CheckoutController } from '../controllers/checkout.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';
import { createCheckoutSessionSchema } from '../../application/dtos/checkout.dto';

export const createCheckoutRoutes = (checkoutController: CheckoutController): Router => {
  const router = Router();

  router.post('/create-session', authenticate, validate(createCheckoutSessionSchema), (req, res) =>
    checkoutController.createSession(req, res)
  );

  return router;
};
