import { Request, Response, NextFunction } from 'express';
import {
  DomainError,
  PaymentError,
  SubscriptionError,
  CouponError,
  ValidationError,
  NotFoundError,
} from '../../domain/errors';
import logger from '../../common/logger';

/**
 * Global error handling middleware
 * Catches all errors and returns appropriate HTTP responses
 */
export const errorHandler = (
  error: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  logger.error('Error handler caught error', {
    name: error.name,
    message: error.message,
    stack: error.stack,
  });

  // Domain errors
  if (error instanceof NotFoundError) {
    res.status(404).json({
      success: false,
      error: {
        message: error.message,
        code: 'NOT_FOUND',
      },
    });
    return;
  }

  if (error instanceof ValidationError) {
    res.status(400).json({
      success: false,
      error: {
        message: error.message,
        code: 'VALIDATION_ERROR',
        fields: error.fields,
      },
    });
    return;
  }

  if (error instanceof PaymentError) {
    res.status(400).json({
      success: false,
      error: {
        message: error.message,
        code: error.code,
      },
    });
    return;
  }

  if (error instanceof SubscriptionError) {
    res.status(400).json({
      success: false,
      error: {
        message: error.message,
        code: error.code,
      },
    });
    return;
  }

  if (error instanceof CouponError) {
    res.status(400).json({
      success: false,
      error: {
        message: error.message,
        code: error.code,
      },
    });
    return;
  }

  if (error instanceof DomainError) {
    res.status(400).json({
      success: false,
      error: {
        message: error.message,
        code: 'DOMAIN_ERROR',
      },
    });
    return;
  }

  // Generic errors
  res.status(500).json({
    success: false,
    error: {
      message: 'Internal server error',
      code: 'INTERNAL_ERROR',
    },
  });
};
