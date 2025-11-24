import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './config/swagger';
import { errorHandler } from './presentation/middleware/error.middleware';
import {
  createCheckoutRoutes,
  createSubscriptionRoutes,
  createCouponRoutes,
  createWebhookRoutes,
  createHealthRoutes,
} from './presentation/routes';
import {
  CheckoutController,
  SubscriptionController,
  CouponController,
  WebhookController,
  HealthController,
} from './presentation/controllers';
import {
  CheckoutService,
  SubscriptionService,
  CouponService,
  WebhookService,
} from './application/services';
import { SubscriptionRepository, CouponRepository } from './infrastructure/repositories';
import { stripeGateway } from './infrastructure/external';
import { RedisEventPublisher } from './infrastructure/events';
import PrismaService from './infrastructure/database/prisma.service';
import CacheService from './infrastructure/cache/cache.service';
import logger from './common/logger';

/**
 * Create and configure Express application
 */
export const createApp = (): Express => {
  const app = express();

  // Security middleware
  app.use(helmet());
  app.use(cors());

  // Body parsing middleware
  // For webhooks, we need raw body for signature verification
  app.use(
    '/api/webhooks',
    express.raw({
      type: 'application/json',
      verify: (req: any, _res, buf) => {
        req.rawBody = buf.toString();
      },
    })
  );
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Request logging middleware
  app.use((req, _res, next) => {
    logger.info('Incoming request', {
      method: req.method,
      path: req.path,
      query: req.query,
      ip: req.ip,
    });
    next();
  });

  // Swagger UI
  app.use(
    '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
      customCss: '.swagger-ui .topbar { display: none }',
      customSiteTitle: 'CodeZest Payments API',
    })
  );

  // Swagger JSON endpoint
  app.get('/api-docs.json', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });

  // Initialize dependencies
  const prisma = PrismaService.getInstance();
  const cache = CacheService.getInstance();

  // Initialize repositories
  const subscriptionRepository = new SubscriptionRepository(prisma, cache);
  const couponRepository = new CouponRepository(prisma, cache);

  // Initialize event publisher
  const eventPublisher = new RedisEventPublisher(cache);

  // Initialize services
  const couponService = new CouponService(couponRepository);

  const checkoutService = new CheckoutService(stripeGateway, subscriptionRepository, couponService);

  const webhookService = new WebhookService(subscriptionRepository, eventPublisher, couponService);

  const subscriptionService = new SubscriptionService(subscriptionRepository, eventPublisher);

  // Initialize controllers
  const checkoutController = new CheckoutController(checkoutService);
  const subscriptionController = new SubscriptionController(subscriptionService);
  const couponController = new CouponController(couponService);
  const webhookController = new WebhookController(webhookService, stripeGateway);
  const healthController = new HealthController();

  // Register routes
  app.use('/health', createHealthRoutes(healthController));
  app.use('/api/checkout', createCheckoutRoutes(checkoutController));
  app.use('/api/subscriptions', createSubscriptionRoutes(subscriptionController));
  app.use('/api/coupons', createCouponRoutes(couponController));
  app.use('/api/webhooks', createWebhookRoutes(webhookController));

  // Root endpoint
  app.get('/', (_req: Request, res: Response) => {
    res.json({
      success: true,
      message: 'CodeZest Payments API',
      version: '1.0.0',
      documentation: '/api-docs',
    });
  });

  // 404 handler
  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      error: {
        message: 'Route not found',
        code: 'NOT_FOUND',
      },
    });
  });

  // Global error handler (must be last)
  app.use(errorHandler);

  return app;
};
