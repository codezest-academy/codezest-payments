import { createCacheClient, CacheClientInterface } from '@codezest-academy/codezest-cache';
import config from '../../config';
import logger from '../../common/logger';

/**
 * Cache Service Singleton
 * Manages Redis connection
 */
class CacheService {
  private static instance: CacheClientInterface | null = null;

  /**
   * Get cache client instance
   */
  static getInstance(): CacheClientInterface {
    if (!this.instance) {
      this.instance = createCacheClient({
        host: config.redis.host,
        port: config.redis.port,
        ...(config.redis.password ? { password: config.redis.password } : {}),
        logger: logger,
      });

      logger.info('Cache client initialized', {
        host: config.redis.host,
        port: config.redis.port,
      });
    }

    return this.instance!;
  }

  /**
   * Disconnect from cache
   */
  static async disconnect(): Promise<void> {
    if (!this.instance) {
      return;
    }

    try {
      await this.instance.disconnect();
      this.instance = null;
      logger.info('Cache disconnected successfully');
    } catch (error) {
      logger.error('Failed to disconnect from cache', { error });
      throw error;
    }
  }

  /**
   * Clear all cache
   */
  static async clearAll(): Promise<void> {
    const client = this.getInstance();
    await client.clear();
    logger.info('Cache cleared');
  }
}

export default CacheService;
