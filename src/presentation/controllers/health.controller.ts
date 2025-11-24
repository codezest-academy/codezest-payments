import { Request, Response } from 'express';
import PrismaService from '../../infrastructure/database/prisma.service';
import CacheService from '../../infrastructure/cache/cache.service';
import logger from '../../common/logger';

/**
 * Health Controller
 * Handles health check endpoints
 */
export class HealthController {
  /**
   * @swagger
   * /health:
   *   get:
   *     summary: Health check endpoint
   *     description: Returns the health status of the service and its dependencies
   *     tags: [Health]
   *     security: []
   *     responses:
   *       200:
   *         description: Service is healthy
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success:
   *                   type: boolean
   *                   example: true
   *                 data:
   *                   type: object
   *                   properties:
   *                     status:
   *                       type: string
   *                       example: healthy
   *                     timestamp:
   *                       type: string
   *                       format: date-time
   *                     uptime:
   *                       type: number
   *                       example: 12345
   *                     database:
   *                       type: string
   *                       enum: [connected, disconnected]
   *                     cache:
   *                       type: string
   *                       enum: [connected, disconnected]
   *       503:
   *         description: Service is unhealthy
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success:
   *                   type: boolean
   *                   example: false
   *                 error:
   *                   type: object
   *                   properties:
   *                     message:
   *                       type: string
   *                       example: Service unhealthy
   */
  async check(_req: Request, res: Response): Promise<void> {
    try {
      // Check database connection
      const dbHealthy = await PrismaService.healthCheck();

      // Check cache connection (simple test)
      let cacheHealthy = false;
      try {
        const cache = CacheService.getInstance();
        await cache.set('health:check', 'ok', 10);
        cacheHealthy = true;
      } catch (error) {
        logger.warn('Cache health check failed', { error });
      }

      const isHealthy = dbHealthy && cacheHealthy;

      const response = {
        success: isHealthy,
        data: {
          status: isHealthy ? 'healthy' : 'unhealthy',
          timestamp: new Date().toISOString(),
          uptime: process.uptime(),
          database: dbHealthy ? 'connected' : 'disconnected',
          cache: cacheHealthy ? 'connected' : 'disconnected',
        },
      };

      res.status(isHealthy ? 200 : 503).json(response);
    } catch (error) {
      logger.error('Health check failed', { error });
      res.status(503).json({
        success: false,
        error: {
          message: 'Health check failed',
          code: 'HEALTH_CHECK_FAILED',
        },
      });
    }
  }
}
