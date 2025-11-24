# CodeZest Payments Service - Context Documentation

**Last Updated**: 2025-11-24  
**Service Owner**: Payments Team  
**Repository**: `codezest-payments`

---

## 1. Service Overview

The `codezest-payments` service is the centralized financial engine of the CodeZest learning platform. It handles all monetary transactions, subscription lifecycle management, coupon/discount logic, and invoice generation.

### Core Responsibilities

1. **Payment Processing**: Secure Stripe integration for charging customers
2. **Subscription Management**: Complete lifecycle (create, update, cancel, renew)
3. **Coupon System**: Validation and application of promotional codes
4. **Invoicing**: Automated invoice generation and storage
5. **Webhook Handling**: Processing Stripe events for state synchronization
6. **Event Publishing**: Publishing domain events to other microservices

### Technology Stack

- **Runtime**: Node.js 20+ with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL (via `@codezest-academy/db` - Prisma)
- **Cache**: Redis (via `@codezest-academy/codezest-cache`)
- **Payment Gateway**: Stripe SDK
- **Validation**: Zod
- **Logging**: Winston
- **Testing**: Jest + Supertest

---

## 2. Architecture

### Clean Architecture Layers

```
src/
├── domain/              # Pure business logic (entities, interfaces, events)
├── application/         # Use cases (services, DTOs, mappers)
├── infrastructure/      # External integrations (database, cache, Stripe, events)
├── presentation/        # API layer (controllers, routes, middleware)
├── common/              # Shared utilities (logger, helpers)
└── config/              # Configuration management
```

### Dependency Flow

```
Presentation → Application → Domain
                ↓
         Infrastructure
```

**Key Principle**: Domain layer has ZERO dependencies. Infrastructure implements domain interfaces.

---

## 3. Database Schema

### Owned Models (`payments.*` namespace)

#### Subscription

```prisma
model Subscription {
  id                   String             @id @default(uuid())
  userId               String             @unique
  plan                 SubscriptionPlan   @default(FREE)
  status               SubscriptionStatus @default(ACTIVE)
  stripeCustomerId     String?            @unique
  stripeSubscriptionId String?            @unique
  currentPeriodStart   DateTime
  currentPeriodEnd     DateTime
  createdAt            DateTime           @default(now())
  updatedAt            DateTime           @updatedAt

  @@map("payments.subscriptions")
}
```

#### Transaction

```prisma
model Transaction {
  id                    String            @id @default(uuid())
  userId                String
  subscriptionId        String?
  amount                Int               // cents
  currency              String            @default("usd")
  status                TransactionStatus @default(PENDING)
  stripePaymentIntentId String?           @unique
  stripeChargeId        String?           @unique
  paymentMethod         String?
  description           String?
  createdAt             DateTime          @default(now())
  paidAt                DateTime?

  @@map("payments.transactions")
}
```

#### Coupon

```prisma
model Coupon {
  id              String       @id @default(uuid())
  code            String       @unique
  stripeCouponId  String       @unique
  discountType    DiscountType
  discountValue   Int
  isActive        Boolean      @default(true)
  maxRedemptions  Int?
  redemptionCount Int          @default(0)
  validFrom       DateTime
  validUntil      DateTime?

  @@map("payments.coupons")
}
```

#### CouponRedemption

```prisma
model CouponRedemption {
  id            String   @id @default(uuid())
  userId        String
  couponId      String
  transactionId String
  redeemedAt    DateTime @default(now())

  @@unique([userId, couponId])
  @@map("payments.coupon_redemptions")
}
```

#### Invoice

```prisma
model Invoice {
  id              String        @id @default(uuid())
  subscriptionId  String
  invoiceNumber   String        @unique
  amount          Int           // cents
  currency        String        @default("usd")
  tax             Int?
  total           Int
  status          InvoiceStatus @default(DRAFT)
  stripeInvoiceId String?       @unique
  invoiceUrl      String?
  issuedAt        DateTime      @default(now())
  dueAt           DateTime?
  paidAt          DateTime?

  @@map("payments.invoices")
}
```

#### PaymentMethod

```prisma
model PaymentMethod {
  id                    String            @id @default(uuid())
  userId                String
  type                  PaymentMethodType
  stripePaymentMethodId String?           @unique
  last4                 String?
  brand                 String?
  expiryMonth           Int?
  expiryYear            Int?
  paypalEmail           String?
  isDefault             Boolean           @default(false)
  createdAt             DateTime          @default(now())

  @@map("payments.payment_methods")
}
```

### Enums

```prisma
enum SubscriptionPlan {
  FREE
  PRO
  ENTERPRISE
}

enum SubscriptionStatus {
  ACTIVE
  CANCELED
  EXPIRED
  PAUSED
  PAST_DUE
}

enum TransactionStatus {
  PENDING
  PROCESSING
  SUCCEEDED
  FAILED
  REFUNDED
}

enum InvoiceStatus {
  DRAFT
  SENT
  PAID
  OVERDUE
  CANCELED
}

enum PaymentMethodType {
  CARD
  PAYPAL
  BANK_TRANSFER
}

enum DiscountType {
  PERCENTAGE
  FIXED
}
```

---

## 4. API Endpoints

### Checkout

- `POST /checkout/session` - Create Stripe checkout session
  - **Auth**: Required (JWT)
  - **Body**: `{ userId, plan, couponCode?, successUrl, cancelUrl }`
  - **Response**: `{ sessionUrl: string }`

### Subscriptions

- `GET /subscriptions` - Get user's subscription

  - **Auth**: Required (JWT)
  - **Response**: `SubscriptionDto`

- `POST /subscriptions/cancel` - Cancel subscription

  - **Auth**: Required (JWT)
  - **Response**: `{ success: boolean }`

- `POST /subscriptions/reactivate` - Reactivate canceled subscription
  - **Auth**: Required (JWT)
  - **Response**: `SubscriptionDto`

### Coupons

- `GET /coupons/validate?code=SAVE20` - Validate coupon code
  - **Auth**: Required (JWT)
  - **Response**: `{ valid: boolean, discount: string, newPrice: number }`

### Invoices

- `GET /invoices` - Get user's invoices

  - **Auth**: Required (JWT)
  - **Response**: `Invoice[]`

- `GET /invoices/:id/download` - Download invoice PDF
  - **Auth**: Required (JWT)
  - **Response**: PDF file

### Payment Methods

- `GET /payment-methods` - Get user's payment methods

  - **Auth**: Required (JWT)
  - **Response**: `PaymentMethod[]`

- `POST /payment-methods` - Add payment method

  - **Auth**: Required (JWT)
  - **Body**: `{ stripePaymentMethodId }`
  - **Response**: `PaymentMethod`

- `DELETE /payment-methods/:id` - Remove payment method
  - **Auth**: Required (JWT)
  - **Response**: `{ success: boolean }`

### Webhooks

- `POST /webhooks/stripe` - Stripe webhook endpoint
  - **Auth**: Signature verification (Stripe)
  - **Body**: Raw Stripe event
  - **Response**: `{ received: true }`

---

## 5. Domain Events

### Published Events

Events are published via Redis Pub/Sub to the `events:*` channels.

#### PaymentSucceeded

```typescript
{
  eventName: 'Payment.Succeeded',
  payload: {
    userId: string,
    subscriptionId: string,
    plan: 'PRO' | 'ENTERPRISE',
    amount: number,
    transactionId: string,
  },
  timestamp: string,
  service: 'codezest-payments',
}
```

**Consumers**: `codezest-auth` (update role), `codezest-notifications` (send receipt)

#### PaymentFailed

```typescript
{
  eventName: 'Payment.Failed',
  payload: {
    userId: string,
    subscriptionId: string,
    reason: string,
    amount: number,
  },
  timestamp: string,
  service: 'codezest-payments',
}
```

**Consumers**: `codezest-notifications` (send "update card" email)

#### SubscriptionCreated

```typescript
{
  eventName: 'Subscription.Created',
  payload: {
    userId: string,
    subscriptionId: string,
    plan: 'PRO' | 'ENTERPRISE',
    validUntil: string,
  },
  timestamp: string,
  service: 'codezest-payments',
}
```

**Consumers**: `codezest-auth` (update user role), `codezest-activity` (log event)

#### SubscriptionCanceled

```typescript
{
  eventName: 'Subscription.Canceled',
  payload: {
    userId: string,
    subscriptionId: string,
    canceledAt: string,
    validUntil: string, // Access until period end
  },
  timestamp: string,
  service: 'codezest-payments',
}
```

**Consumers**: `codezest-auth` (schedule role downgrade), `codezest-notifications` (send confirmation)

#### SubscriptionRenewed

```typescript
{
  eventName: 'Subscription.Renewed',
  payload: {
    userId: string,
    subscriptionId: string,
    newPeriodEnd: string,
    amount: number,
  },
  timestamp: string,
  service: 'codezest-payments',
}
```

**Consumers**: `codezest-notifications` (send receipt), `codezest-activity` (log renewal)

### Consumed Events

#### UserCreated (from `codezest-auth`)

```typescript
{
  eventName: 'User.Created',
  payload: {
    userId: string,
    email: string,
  },
}
```

**Action**: Create Stripe customer (lazy creation - can also be done at first checkout)

---

## 6. Design Patterns

### Repository Pattern

**Purpose**: Abstract database access  
**Implementation**: Domain defines interfaces, Infrastructure implements them  
**Example**: `SubscriptionRepository` interface → `SubscriptionRepositoryImpl`

### Strategy Pattern

**Purpose**: Swap payment providers  
**Implementation**: `PaymentGatewayInterface` → `StripePaymentGateway`, `PayPalPaymentGateway`  
**Benefit**: Can switch from Stripe to PayPal without changing business logic

### Adapter Pattern

**Purpose**: Adapt third-party APIs to domain interfaces  
**Implementation**: `StripePaymentGateway` adapts Stripe SDK to `PaymentGatewayInterface`  
**Benefit**: Domain layer doesn't depend on Stripe SDK

### Observer Pattern (Pub/Sub)

**Purpose**: Decouple services via events  
**Implementation**: `RedisEventPublisher` publishes domain events  
**Benefit**: Other services can react to payment events without tight coupling

### Mapper Pattern

**Purpose**: Transform data between layers  
**Implementation**: `SubscriptionMapper` converts Prisma types ↔ Domain entities ↔ DTOs  
**Benefit**: Clean separation between database schema and business logic

### Singleton Pattern

**Purpose**: Single instance management  
**Implementation**: `PrismaService`, `CacheService`  
**Benefit**: Efficient resource usage (connection pooling)

### Command Pattern

**Purpose**: Encapsulate webhook event handling  
**Implementation**: Each Stripe event type has a dedicated handler method  
**Benefit**: Easy to add new webhook handlers

---

## 7. SOLID Principles Application

### Single Responsibility Principle (SRP)

- `CheckoutService` only handles checkout orchestration
- `WebhookService` only processes Stripe webhooks
- `SubscriptionRepository` only manages subscription data

### Open/Closed Principle (OCP)

- `PaymentGatewayInterface` allows adding new payment providers without modifying existing code
- Event system allows adding new event consumers without changing publishers

### Liskov Substitution Principle (LSP)

- Any `PaymentGatewayInterface` implementation can be substituted
- `StripePaymentGateway` and `PayPalPaymentGateway` are interchangeable

### Interface Segregation Principle (ISP)

- `PaymentGatewayInterface` only has payment-related methods
- `SubscriptionRepository` only has subscription data methods
- No "fat" interfaces

### Dependency Inversion Principle (DIP)

- Application services depend on abstractions (interfaces), not concrete implementations
- Infrastructure layer implements domain interfaces
- Domain layer has zero dependencies on external libraries

---

## 8. Stripe Integration

### Stripe-First Coupon Strategy

We use a "Stripe-first" approach for coupons:

1. **Create coupon in Stripe Dashboard** (or via Stripe API)
2. **Sync to our database** (via webhook or manual sync)
3. **Validate locally** (fast check in our DB)
4. **Apply in Stripe** (pass `stripeCouponId` to checkout session)

**Benefits**:

- Stripe handles all discount calculations (no math errors)
- We track redemptions for analytics
- Fast validation (local DB check)

### Webhook Events We Handle

| Event Type                      | Handler                         | Action                                                 |
| ------------------------------- | ------------------------------- | ------------------------------------------------------ |
| `checkout.session.completed`    | `handleCheckoutCompleted`       | Create subscription, record transaction, publish event |
| `invoice.payment_succeeded`     | `handleInvoicePaymentSucceeded` | Extend subscription period, record transaction         |
| `invoice.payment_failed`        | `handleInvoicePaymentFailed`    | Mark subscription as PAST_DUE, publish event           |
| `customer.subscription.deleted` | `handleSubscriptionDeleted`     | Mark subscription as CANCELED                          |
| `customer.subscription.updated` | `handleSubscriptionUpdated`     | Update subscription details                            |

### Webhook Security

**CRITICAL**: All webhooks MUST verify Stripe signature before processing.

```typescript
const event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
```

**Why**: Prevents malicious requests from fake "Stripe" webhooks.

---

## 9. Caching Strategy

### What We Cache

| Data              | Key Pattern             | TTL        | Invalidation     |
| ----------------- | ----------------------- | ---------- | ---------------- |
| User subscription | `subscription:{userId}` | 1 hour     | On update/cancel |
| Coupon validation | `coupon:{code}`         | 5 minutes  | On coupon update |
| User invoices     | `invoices:{userId}`     | 30 minutes | On new invoice   |

### Cache Invalidation

```typescript
// On subscription update
await cache.del(`subscription:${userId}`);

// On coupon update
await cache.del(`coupon:${couponCode}`);

// Pattern deletion for user data
await cache.delPattern(`invoices:${userId}*`);
```

---

## 10. Error Handling

### Domain Errors

```typescript
class PaymentError extends Error {
  constructor(message: string, public code: string) {
    super(message);
    this.name = "PaymentError";
  }
}

class SubscriptionError extends Error {
  /* ... */
}
class CouponError extends Error {
  /* ... */
}
```

### Error Response Format

```json
{
  "error": "Payment failed",
  "code": "PAYMENT_FAILED",
  "details": {
    "reason": "Insufficient funds"
  }
}
```

### Centralized Error Handler

```typescript
app.use((err, req, res, next) => {
  logger.error("Request error", { error: err.message, stack: err.stack });

  if (err instanceof PaymentError) {
    return res.status(400).json({ error: err.message, code: err.code });
  }

  res.status(500).json({ error: "Internal server error" });
});
```

---

## 11. Testing Strategy

### Unit Tests

- Domain entity business logic
- Application service orchestration (with mocks)
- Mappers
- Validation schemas

### Integration Tests

- API endpoints (Supertest)
- Database operations (test database)
- Stripe webhook handling (mock webhooks)
- Cache operations

### E2E Tests

- Complete checkout flow
- Subscription lifecycle (create → renew → cancel)
- Coupon redemption flow

### Test Coverage Target

- **Minimum**: 80% overall
- **Domain layer**: 100% (pure business logic)
- **Application layer**: 90%
- **Infrastructure layer**: 70%

---

## 12. Environment Variables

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

# JWT (for auth middleware)
JWT_SECRET=your-secret-key

# Logging
LOG_LEVEL=info
```

---

## 13. Deployment

### Docker

```bash
# Build image
docker build -t codezest-payments .

# Run container
docker run -p 3003:3003 --env-file .env codezest-payments
```

### Docker Compose (Local Development)

```bash
docker-compose up
```

Includes: PostgreSQL, Redis, and the payments service.

### Production Deployment

1. **Build**: `npm run build`
2. **Migrations**: `npx prisma migrate deploy`
3. **Start**: `node dist/index.js`

### Health Check

```bash
curl http://localhost:3003/health
```

Response:

```json
{
  "status": "healthy",
  "timestamp": "2025-11-24T06:13:35Z",
  "uptime": 12345,
  "database": "connected",
  "cache": "connected"
}
```

---

## 14. Monitoring & Observability

### Logging

**Format**: Structured JSON logs (Winston)

```json
{
  "level": "info",
  "message": "Payment succeeded",
  "timestamp": "2025-11-24T06:13:35Z",
  "userId": "user123",
  "subscriptionId": "sub_abc",
  "amount": 1500
}
```

### Metrics (Future)

- Payment success/failure rate
- Checkout session conversion rate
- Coupon redemption rate
- Average transaction value
- Webhook processing latency

### Alerts (Future)

- Payment failure rate > 5%
- Webhook processing failures
- Database connection errors
- High error rate (> 1% of requests)

---

## 15. Security Considerations

### Authentication

- All endpoints (except webhooks) require JWT authentication
- JWT validated via middleware
- User ID extracted from token

### Webhook Security

- Stripe signature verification (CRITICAL)
- Raw body required for signature validation
- Reject unsigned requests

### Rate Limiting

- 100 requests per minute per IP
- 10 checkout sessions per hour per user (prevent abuse)

### Data Protection

- Never log full credit card numbers
- Never log Stripe API keys
- Encrypt sensitive data at rest (database encryption)

### PCI Compliance

- We don't store card details (Stripe handles this)
- We only store Stripe payment method IDs
- All card data flows through Stripe Checkout (PCI-compliant)

---

## 16. Known Limitations & Future Enhancements

### Current Limitations

- Only Stripe supported (no PayPal yet)
- No proration for plan changes
- No tax calculation (Stripe Tax not integrated)
- No dunning management (failed payment recovery)
- No referral system

### Future Enhancements (Phase 2)

- [ ] PayPal integration
- [ ] Seat-based licensing (Team plan)
- [ ] Referral system (dynamic coupons)
- [ ] Geo-pricing (PPP coupons)
- [ ] Proration for plan upgrades/downgrades
- [ ] Tax calculation (Stripe Tax)
- [ ] Dunning management
- [ ] Payment analytics dashboard
- [ ] Retry logic for failed payments
- [ ] Multi-currency support

---

## 17. Related Documentation

- [Architecture Design](../project-wide/01_architecture.md) - Overall system architecture
- [Platform Overview](../project-wide/platform-overview.md) - CodeZest platform details
- [Consuming DB Guide](../guides/consuming-db.md) - How to use `@codezest-academy/db`
- [Consuming Cache Guide](../guides/consuming-cache.md) - How to use `@codezest-academy/codezest-cache`
- [Implementation Plan](../../.gemini/antigravity/brain/d6dfdb81-7436-46e3-98a3-21dcb04732e8/implementation_plan.md) - Detailed implementation plan

---

## 18. Quick Start

### Local Development Setup

```bash
# 1. Clone repository
git clone https://github.com/codezest-academy/codezest-payments.git
cd codezest-payments

# 2. Install dependencies
npm install

# 3. Setup environment variables
cp .env.example .env
# Edit .env with your values

# 4. Start dependencies (Docker Compose)
docker-compose up -d postgres redis

# 5. Run migrations
npx prisma migrate deploy

# 6. Start development server
npm run dev
```

### Running Tests

```bash
# Unit tests
npm run test:unit

# Integration tests
npm run test:integration

# E2E tests
npm run test:e2e

# All tests with coverage
npm test
```

### Stripe Webhook Testing (Local)

```bash
# Install Stripe CLI
brew install stripe/stripe-cli/stripe

# Login to Stripe
stripe login

# Forward webhooks to local server
stripe listen --forward-to localhost:3003/webhooks/stripe

# Trigger test events
stripe trigger checkout.session.completed
```

---

## 19. Troubleshooting

### Common Issues

**Issue**: `Error: Missing required environment variable: STRIPE_SECRET_KEY`  
**Solution**: Ensure `.env` file exists and contains all required variables

**Issue**: `Database connection failed`  
**Solution**: Check `DATABASE_URL` and ensure PostgreSQL is running

**Issue**: `Webhook signature verification failed`  
**Solution**: Ensure `STRIPE_WEBHOOK_SECRET` matches the webhook endpoint secret in Stripe Dashboard

**Issue**: `Redis connection timeout`  
**Solution**: Check `REDIS_HOST` and `REDIS_PORT`, ensure Redis is running

---

## 20. Contact & Support

**Service Owner**: Payments Team  
**Slack Channel**: #codezest-payments  
**On-Call**: payments-oncall@codezest.com  
**Documentation**: https://docs.codezest.com/payments
