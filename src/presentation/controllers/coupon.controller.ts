import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { CouponService } from '../../application/services/coupon.service';
import logger from '../../common/logger';

/**
 * Coupon Controller
 * Handles coupon validation
 */
export class CouponController {
  constructor(private couponService: CouponService) {}

  /**
   * @swagger
   * /api/coupons/validate/{code}:
   *   get:
   *     summary: Validate a coupon code
   *     description: Checks if a coupon code is valid and returns discount information
   *     tags: [Coupons]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: code
   *         required: true
   *         schema:
   *           type: string
   *         description: Coupon code to validate
   *         example: SAVE20
   *     responses:
   *       200:
   *         description: Coupon validation result
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/CouponValidationResponse'
   *       401:
   *         description: Unauthorized
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  async validateCoupon(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const code = req.params.code as string;

      logger.info('Validating coupon', { userId, code });

      const result = await this.couponService.validateCoupon({
        userId,
        couponCode: code,
      });

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      logger.error('Failed to validate coupon', { error });
      throw error;
    }
  }
}
