# CodeZest Payments Service

Production-ready payments microservice for the CodeZest learning platform. Handles subscriptions, billing, payment processing, and coupon management with Stripe integration.

## 🎯 Features

- **Payment Processing**: Secure Stripe integration for subscription payments
- **Subscription Management**: Complete lifecycle management (create, renew, cancel)
- **Coupon System**: Promotional code validation and application
- **Webhook Handling**: Real-time Stripe event processing
- **Event Publishing**: Domain events via Redis Pub/Sub
- **Clean Architecture**: SOLID principles and design patterns

## 🏗️ Architecture

This service follows **Clean Architecture** principles with strict layer separation:

```
src/
├── domain/              # Pure business logic (entities, interfaces, events)
├── application/         # Use cases (services, DTOs, mappers)
├── infrastructure/      # External integrations (database, cache, Stripe)
├── presentation/        # API layer (controllers, routes, middleware)
├── common/              # Shared utilities (logger, helpers)
└── config/              # Configuration management
```

### Design Patterns

- **Repository Pattern**: Abstract database access
- **Strategy Pattern**: Swappable payment providers (Stripe/PayPal)
- **Adapter Pattern**: Adapt third-party APIs to domain interfaces
- **Observer Pattern**: Event-driven communication
- **Mapper Pattern**: Data transformation between layers

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- PostgreSQL 15+
- Redis 7+
- Stripe Account (test mode for development)

### Installation

```bash
# Clone repository
git clone https://github.com/codezest-academy/codezest-payments.git
cd codezest-payments

# Install dependencies
npm install

# Setup environment variables
cp .env.example .env
# Edit .env with your values

# Start dependencies (Docker Compose)
docker-compose up -d postgres redis

# Run migrations
npx prisma migrate deploy --schema=node_modules/@codezest-academy/db/prisma/schema.prisma

# Start development server
npm run dev
```

### Development

```bash
# Run in development mode with hot reload
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run tests
npm test

# Run linter
npm run lint

# Format code
npm run format
```

## 📚 API Endpoints

### Checkout
- `POST /checkout/session` - Create Stripe checkout session

### Subscriptions
- `GET /subscriptions` - Get user's subscription
- `POST /subscriptions/cancel` - Cancel subscription
- `POST /subscriptions/reactivate` - Reactivate canceled subscription

### Coupons
- `GET /coupons/validate?code=SAVE20` - Validate coupon code

### Invoices
- `GET /invoices` - Get user's invoices
- `GET /invoices/:id/download` - Download invoice PDF

### Webhooks
- `POST /webhooks/stripe` - Stripe webhook endpoint

## 🔐 Environment Variables

```bash
# Server
PORT=3003
NODE_ENV=development

# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/codezest

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRO_PRICE_ID=price_...
STRIPE_ENTERPRISE_PRICE_ID=price_...

# JWT
JWT_SECRET=your-secret-key

# Logging
LOG_LEVEL=info
```

## 🧪 Testing

```bash
# Run all tests with coverage
npm test

# Run unit tests only
npm run test:unit

# Run integration tests
npm run test:integration

# Run E2E tests
npm run test:e2e

# Watch mode
npm run test:watch
```

### Test Coverage Goals

- Domain layer: 100%
- Application layer: 90%
- Infrastructure layer: 70%
- Overall: 80%

## 🐳 Docker

```bash
# Build Docker image
docker build -t codezest-payments .

# Run container
docker run -p 3003:3003 --env-file .env codezest-payments

# Docker Compose (includes PostgreSQL and Redis)
docker-compose up
```

## 📦 Dependencies

### Core
- **Express**: Web framework
- **TypeScript**: Type-safe JavaScript
- **Stripe**: Payment processing SDK
- **Zod**: Runtime validation

### Database & Cache
- **@codezest-academy/db**: Shared Prisma schema
- **@codezest-academy/codezest-cache**: Redis client

### Development
- **Jest**: Testing framework
- **ESLint**: Code linting
- **Prettier**: Code formatting
- **Husky**: Git hooks

## 🔄 Domain Events

### Published Events

- `Payment.Succeeded` → Consumed by `codezest-auth`, `codezest-notifications`
- `Payment.Failed` → Consumed by `codezest-notifications`
- `Subscription.Created` → Consumed by `codezest-auth`, `codezest-activity`
- `Subscription.Canceled` → Consumed by `codezest-auth`, `codezest-notifications`
- `Subscription.Renewed` → Consumed by `codezest-notifications`, `codezest-activity`

### Consumed Events

- `User.Created` (from `codezest-auth`) → Create Stripe customer

## 🛡️ Security

- JWT authentication on all endpoints (except webhooks)
- Stripe webhook signature verification
- Rate limiting (100 req/min per IP)
- Helmet.js security headers
- CORS configuration
- No sensitive data in logs

## 📊 Monitoring

### Health Check

```bash
curl http://localhost:3003/health
```

Response:
```json
{
  "status": "healthy",
  "timestamp": "2025-11-24T06:18:14Z",
  "uptime": 12345,
  "database": "connected",
  "cache": "connected"
}
```

## 🔧 Stripe Webhook Testing

```bash
# Install Stripe CLI
brew install stripe/stripe-cli/stripe

# Login to Stripe
stripe login

# Forward webhooks to local server
stripe listen --forward-to localhost:3003/webhooks/stripe

# Trigger test events
stripe trigger checkout.session.completed
stripe trigger invoice.payment_succeeded
```

## 📖 Documentation

- [Implementation Plan](.gemini/antigravity/brain/.../implementation_plan.md)
- [Service Context](.context/this-repo/01_payments-service-context.md)
- [Architecture Design](.context/project-wide/01_architecture.md)
- [Consuming DB Guide](.context/guides/consuming-db.md)
- [Consuming Cache Guide](.context/guides/consuming-cache.md)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Standards

- Follow ESLint rules (enforced naming conventions)
- Write tests for new features
- Update documentation
- Run `npm run lint` and `npm test` before committing

## 📝 License

MIT License - see LICENSE file for details

## 👥 Team

**Service Owner**: Payments Team  
**Slack Channel**: #codezest-payments  
**On-Call**: payments-oncall@codezest.com

## 🗺️ Roadmap

### Phase 1 (Current)
- [x] Project setup and configuration
- [x] Domain layer implementation
- [ ] Application layer (services, DTOs, mappers)
- [ ] Infrastructure layer (repositories, Stripe adapter)
- [ ] Presentation layer (controllers, routes, middleware)
- [ ] Testing suite
- [ ] Docker and CI/CD

### Phase 2 (Future)
- [ ] PayPal integration
- [ ] Seat-based licensing (Team plan)
- [ ] Referral system
- [ ] Geo-pricing (PPP coupons)
- [ ] Tax calculation (Stripe Tax)
- [ ] Payment analytics dashboard
