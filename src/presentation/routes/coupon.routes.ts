import { Router } from 'express';
import { CouponController } from '../controllers/coupon.controller';
import { authenticate } from '../middleware/auth.middleware';

export const createCouponRoutes = (couponController: CouponController): Router => {
  const router = Router();

  router.get('/validate/:code', authenticate, (req, res) =>
    couponController.validateCoupon(req, res)
  );

  return router;
};
