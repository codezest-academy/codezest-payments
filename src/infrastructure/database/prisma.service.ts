import { PrismaClient } from '@codezest-academy/db';
import logger from '../../common/logger';

/**
 * Prisma Service Singleton
 * Manages database connection lifecycle
 */
class PrismaService {
  private static instance: PrismaClient | null = null;
  private static isConnected = false;

  /**
   * Get Prisma client instance
   */
  static getInstance(): PrismaClient {
    if (!this.instance) {
      this.instance = new PrismaClient({
        log: [
          { level: 'error', emit: 'event' },
          { level: 'warn', emit: 'event' },
        ],
      });

      // Log errors
      this.instance.$on('error' as never, (e: any) => {
        logger.error('Prisma error', { error: e });
      });

      // Log warnings
      this.instance.$on('warn' as never, (e: any) => {
        logger.warn('Prisma warning', { warning: e });
      });

      logger.info('Prisma client initialized');
    }

    return this.instance;
  }

  /**
   * Connect to database
   */
  static async connect(): Promise<void> {
    if (this.isConnected) {
      return;
    }

    try {
      const client = this.getInstance();
      await client.$connect();
      this.isConnected = true;
      logger.info('Database connected successfully');
    } catch (error) {
      logger.error('Failed to connect to database', { error });
      throw error;
    }
  }

  /**
   * Disconnect from database
   */
  static async disconnect(): Promise<void> {
    if (!this.instance || !this.isConnected) {
      return;
    }

    try {
      await this.instance.$disconnect();
      this.isConnected = false;
      this.instance = null;
      logger.info('Database disconnected successfully');
    } catch (error) {
      logger.error('Failed to disconnect from database', { error });
      throw error;
    }
  }

  /**
   * Check if database is connected
   */
  static async healthCheck(): Promise<boolean> {
    try {
      const client = this.getInstance();
      await client.$queryRaw`SELECT 1`;
      return true;
    } catch (error) {
      logger.error('Database health check failed', { error });
      return false;
    }
  }
}

export default PrismaService;
