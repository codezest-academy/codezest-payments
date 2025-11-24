import { createApp } from './app';
import config from './config';
import PrismaService from './infrastructure/database/prisma.service';
import CacheService from './infrastructure/cache/cache.service';
import logger from './common/logger';

/**
 * Start the server
 */
const startServer = async (): Promise<void> => {
  try {
    // Connect to database
    await PrismaService.connect();
    logger.info('Database connected');

    // Initialize cache
    CacheService.getInstance();
    logger.info('Cache initialized');

    // Create Express app
    const app = createApp();

    // Start listening
    const server = app.listen(config.port, () => {
      logger.info(`Server started on port ${config.port}`, {
        environment: config.env,
        port: config.port,
        documentation: `http://localhost:${config.port}/api-docs`,
      });
    });

    // Graceful shutdown
    const shutdown = async (signal: string) => {
      logger.info(`${signal} received, shutting down gracefully`);

      server.close(async () => {
        logger.info('HTTP server closed');

        try {
          await PrismaService.disconnect();
          logger.info('Database disconnected');

          await CacheService.disconnect();
          logger.info('Cache disconnected');

          process.exit(0);
        } catch (error) {
          logger.error('Error during shutdown', { error });
          process.exit(1);
        }
      });

      // Force shutdown after 10 seconds
      setTimeout(() => {
        logger.error('Forced shutdown after timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    logger.error('Failed to start server', { error });
    process.exit(1);
  }
};

// Start the server
startServer();
