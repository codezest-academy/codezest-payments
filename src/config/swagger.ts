import swaggerJsdoc from 'swagger-jsdoc';
import config from '../config';

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'CodeZest Payments API',
    version: '1.0.0',
    description:
      'Payment processing, subscription management, and billing API for CodeZest platform',
    contact: {
      name: 'CodeZest Team',
      email: 'support@codezest.com',
    },
    license: {
      name: 'MIT',
      url: 'https://opensource.org/licenses/MIT',
    },
  },
  servers: [
    {
      url: `http://localhost:${config.port}`,
      description: 'Development server',
    },
    {
      url: 'https://api.codezest.com/payments',
      description: 'Production server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter your JWT token',
      },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          success: {
            type: 'boolean',
            example: false,
          },
          error: {
            type: 'object',
            properties: {
              message: {
                type: 'string',
                example: 'Error message',
              },
              code: {
                type: 'string',
                example: 'ERROR_CODE',
              },
            },
          },
        },
      },
      SubscriptionDto: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            format: 'uuid',
            example: '123e4567-e89b-12d3-a456-426614174000',
          },
          userId: {
            type: 'string',
            format: 'uuid',
            example: '123e4567-e89b-12d3-a456-426614174001',
          },
          plan: {
            type: 'string',
            enum: ['FREE', 'PRO', 'ENTERPRISE'],
            example: 'PRO',
          },
          status: {
            type: 'string',
            enum: ['ACTIVE', 'CANCELED', 'EXPIRED', 'PAUSED', 'PAST_DUE'],
            example: 'ACTIVE',
          },
          currentPeriodStart: {
            type: 'string',
            format: 'date-time',
            example: '2025-11-24T00:00:00Z',
          },
          currentPeriodEnd: {
            type: 'string',
            format: 'date-time',
            example: '2025-12-24T00:00:00Z',
          },
          createdAt: {
            type: 'string',
            format: 'date-time',
            example: '2025-11-24T00:00:00Z',
          },
          updatedAt: {
            type: 'string',
            format: 'date-time',
            example: '2025-11-24T00:00:00Z',
          },
        },
      },
      CheckoutSessionRequest: {
        type: 'object',
        required: ['plan', 'successUrl', 'cancelUrl'],
        properties: {
          plan: {
            type: 'string',
            enum: ['PRO', 'ENTERPRISE'],
            example: 'PRO',
            description: 'Subscription plan to purchase',
          },
          couponCode: {
            type: 'string',
            example: 'SAVE20',
            description: 'Optional coupon code for discount',
          },
          successUrl: {
            type: 'string',
            format: 'uri',
            example: 'https://codezest.com/success',
            description: 'URL to redirect after successful payment',
          },
          cancelUrl: {
            type: 'string',
            format: 'uri',
            example: 'https://codezest.com/cancel',
            description: 'URL to redirect if payment is canceled',
          },
        },
      },
      CheckoutSessionResponse: {
        type: 'object',
        properties: {
          success: {
            type: 'boolean',
            example: true,
          },
          data: {
            type: 'object',
            properties: {
              sessionId: {
                type: 'string',
                example: 'cs_test_a1b2c3d4e5f6',
                description: 'Stripe checkout session ID',
              },
              sessionUrl: {
                type: 'string',
                format: 'uri',
                example: 'https://checkout.stripe.com/pay/cs_test_a1b2c3d4e5f6',
                description: 'URL to redirect user for payment',
              },
            },
          },
        },
      },
      CouponValidationResponse: {
        type: 'object',
        properties: {
          success: {
            type: 'boolean',
            example: true,
          },
          data: {
            type: 'object',
            properties: {
              valid: {
                type: 'boolean',
                example: true,
              },
              discount: {
                type: 'string',
                example: '20% off',
              },
              discountAmount: {
                type: 'number',
                example: 20,
              },
              message: {
                type: 'string',
                example: 'Coupon is valid',
              },
            },
          },
        },
      },
    },
  },
  security: [
    {
      bearerAuth: [],
    },
  ],
  tags: [
    {
      name: 'Checkout',
      description: 'Checkout and payment session management',
    },
    {
      name: 'Subscriptions',
      description: 'Subscription lifecycle management',
    },
    {
      name: 'Coupons',
      description: 'Coupon validation and management',
    },
    {
      name: 'Webhooks',
      description: 'Stripe webhook endpoints (no auth required)',
    },
    {
      name: 'Health',
      description: 'Service health and status',
    },
  ],
};

const options = {
  swaggerDefinition,
  apis: ['./src/presentation/controllers/*.ts', './src/presentation/routes/*.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);
