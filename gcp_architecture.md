# GCP Architecture Design for Tour Costing Calculation System

## System Architecture Overview

This architecture leverages Google Cloud Platform services to build a scalable, secure, and cost-effective tour costing calculation system that automates the existing Excel-based process.

### Architecture Pattern
**Microservices-based Multi-tenant SaaS Architecture**

The system will be designed as a cloud-native application using microservices architecture to ensure:
- **Scalability**: Handle 127+ tour packages with thousands of calculations
- **Maintainability**: Independent deployment and updates of services
- **Reliability**: Fault isolation and high availability
- **Cost-efficiency**: Pay-as-you-go model with auto-scaling

---

## Core GCP Services Stack

### 1. Frontend Layer

#### **Firebase Hosting**
- **Purpose**: Host the web application frontend
- **Features**:
  - Global CDN for fast content delivery
  - SSL certificate management
  - Custom domain support
  - Version control and rollback capabilities
- **Cost**: Free tier available, then $0.026/GB storage + $0.15/GB transfer

#### **Cloud Storage (Static Assets)**
- **Purpose**: Store images, CSS, JavaScript bundles
- **Storage Class**: Standard (for frequently accessed assets)
- **Cost**: ~$0.020/GB/month

### 2. Application Layer

#### **Cloud Run (Primary Compute)**
- **Purpose**: Host containerized microservices
- **Services to Deploy**:
  1. **API Gateway Service**: Request routing and authentication
  2. **Calculation Engine Service**: Core costing calculations
  3. **Quotation Service**: Generate and manage quotations
  4. **Commission Service**: Calculate multi-party commissions
  5. **Exchange Rate Service**: Currency conversion management
  6. **Comparison Service**: Side-by-side quotation comparison
  
- **Benefits**:
  - Auto-scaling from 0 to N instances
  - Pay only for actual usage (per 100ms)
  - Built-in load balancing
  - Container-based deployment (Docker)
  - Support for any programming language

- **Pricing Model**:
  - CPU: $0.00002400/vCPU-second
  - Memory: $0.00000250/GiB-second
  - Requests: $0.40 per million requests
  - Free tier: 2 million requests/month

#### **Cloud Functions (Event-driven Tasks)**
- **Purpose**: Handle asynchronous operations
- **Use Cases**:
  1. Excel file import processing
  2. Email notifications for quotations
  3. Scheduled exchange rate updates
  4. Automated report generation
  5. Webhook handlers for n8n integration

- **Pricing**: 
  - Invocations: $0.40 per million
  - Compute time: Similar to Cloud Run
  - Free tier: 2 million invocations/month

### 3. Data Layer

#### **Cloud SQL (PostgreSQL)**
- **Purpose**: Primary relational database
- **Schema Design**:
  - **Tours**: Tour package master data
  - **CostComponents**: Individual cost items
  - **Quotations**: Generated quotations
  - **Customers**: Client/agent information
  - **Commissions**: Commission structures
  - **PricingScenarios**: Different group size calculations
  - **ExchangeRates**: Historical and current rates
  - **Users**: System users and permissions

- **Configuration**:
  - Instance Type: db-f1-micro (development) → db-n1-standard-2 (production)
  - Storage: 10GB SSD (auto-scaling enabled)
  - High Availability: Multi-zone deployment
  - Automated backups: Daily with 7-day retention

- **Pricing** (db-n1-standard-2):
  - ~$97/month for 2 vCPU, 7.5GB RAM
  - Storage: $0.17/GB/month
  - Backup: $0.08/GB/month

#### **Firestore (NoSQL)**
- **Purpose**: Real-time data and caching
- **Use Cases**:
  1. User sessions and preferences
  2. Real-time collaboration on quotations
  3. Calculation cache for frequently accessed tours
  4. Activity logs and audit trails
  5. Multi-tenant data isolation

- **Multi-tenancy Strategy**:
  ```
  /tenants/{tenantId}/tours/{tourId}
  /tenants/{tenantId}/quotations/{quotationId}
  /tenants/{tenantId}/users/{userId}
  ```

- **Pricing**:
  - Stored data: $0.18/GB/month
  - Document reads: $0.06 per 100,000
  - Document writes: $0.18 per 100,000
  - Free tier: 1GB storage, 50K reads, 20K writes daily

#### **Cloud Storage (File Storage)**
- **Purpose**: Store uploaded Excel files, generated PDFs, exports
- **Buckets**:
  1. `{project}-uploads`: User uploaded files (Standard class)
  2. `{project}-exports`: Generated reports (Nearline class)
  3. `{project}-backups`: Database backups (Coldline class)

- **Lifecycle Policies**:
  - Uploads: Move to Nearline after 30 days
  - Exports: Move to Coldline after 90 days
  - Backups: Delete after 365 days

### 4. Integration & Messaging Layer

#### **Cloud Pub/Sub**
- **Purpose**: Asynchronous message queue and event streaming
- **Topics**:
  1. `quotation-created`: Trigger notifications and workflows
  2. `calculation-requested`: Queue calculation jobs
  3. `exchange-rate-updated`: Broadcast rate changes
  4. `export-requested`: Handle bulk export requests
  5. `n8n-webhook`: Integration with n8n automation

- **Benefits**:
  - Decouples services
  - Guaranteed message delivery
  - At-least-once delivery semantics
  - Integration with n8n via webhooks

- **Pricing**:
  - $40 per TB of data
  - Free tier: 10GB/month

#### **Cloud Scheduler**
- **Purpose**: Cron job management
- **Scheduled Tasks**:
  1. Daily exchange rate updates (8:00 AM)
  2. Weekly cost analysis reports (Monday 9:00 AM)
  3. Monthly commission calculations (1st of month)
  4. Nightly database cleanup and optimization

- **Pricing**: $0.10 per job/month (first 3 jobs free)

#### **Workflows**
- **Purpose**: Orchestrate complex multi-step processes
- **Use Cases**:
  1. Excel import workflow: Upload → Parse → Validate → Import → Notify
  2. Quotation generation: Calculate → Generate PDF → Send Email → Log
  3. Bulk update workflow: Read → Transform → Update → Verify

- **Pricing**: $0.01 per 1,000 internal steps

### 5. API Management & Security

#### **Cloud Endpoints / API Gateway**
- **Purpose**: API management, versioning, and documentation
- **Features**:
  - API key management
  - Rate limiting and quotas
  - Request/response transformation
  - API documentation (OpenAPI/Swagger)
  - Monitoring and analytics

#### **Identity Platform (Firebase Authentication)**
- **Purpose**: User authentication and authorization
- **Authentication Methods**:
  - Email/Password
  - Google Sign-In
  - SAML for enterprise SSO
  - Custom tokens for n8n integration

- **Authorization**:
  - Role-based access control (RBAC)
  - Tenant isolation
  - JWT token validation

- **Pricing**:
  - Free tier: 50,000 MAU (Monthly Active Users)
  - Beyond: $0.0055 per MAU

#### **Secret Manager**
- **Purpose**: Secure storage of API keys, database credentials
- **Secrets to Store**:
  - Database connection strings
  - API keys (exchange rate APIs, email services)
  - n8n webhook URLs
  - OAuth client secrets

- **Pricing**: $0.06 per secret version/month

### 6. Monitoring & Observability

#### **Cloud Logging**
- **Purpose**: Centralized log management
- **Log Types**:
  - Application logs (errors, warnings, info)
  - Access logs (API requests)
  - Audit logs (data changes)
  - Performance logs (calculation times)

- **Retention**: 30 days default, configurable up to 3650 days

#### **Cloud Monitoring (Stackdriver)**
- **Purpose**: Metrics, dashboards, and alerting
- **Key Metrics**:
  - API response times
  - Calculation accuracy rate
  - Error rates by service
  - Database query performance
  - Cost per calculation

- **Alerting Policies**:
  - Error rate > 1%
  - API latency > 2 seconds
  - Database CPU > 80%
  - Storage > 90% capacity

#### **Cloud Trace**
- **Purpose**: Distributed tracing for performance analysis
- **Use Cases**:
  - Trace calculation request flow across services
  - Identify bottlenecks in quotation generation
  - Optimize database query performance

#### **Error Reporting**
- **Purpose**: Automatic error detection and grouping
- **Integration**: Captures exceptions from Cloud Run and Cloud Functions

### 7. CI/CD & DevOps

#### **Cloud Build**
- **Purpose**: Automated build and deployment pipeline
- **Pipeline Stages**:
  1. Source: Pull from GitHub repository
  2. Build: Docker image creation
  3. Test: Run unit and integration tests
  4. Deploy: Push to Cloud Run (staging → production)
  5. Notify: Send deployment status to team

- **Pricing**: 
  - First 120 build-minutes/day free
  - Then $0.003/build-minute

#### **Artifact Registry**
- **Purpose**: Store Docker images and dependencies
- **Repositories**:
  - Docker images for each microservice
  - npm packages (if using private packages)

- **Pricing**: $0.10/GB/month

#### **Cloud Source Repositories**
- **Alternative**: Use GitHub with Cloud Build integration
- **Purpose**: Version control (if not using GitHub)

### 8. Data Analytics & Reporting

#### **BigQuery**
- **Purpose**: Data warehouse for analytics and reporting
- **Use Cases**:
  1. Historical quotation analysis
  2. Profitability trends by destination
  3. Commission reporting
  4. Exchange rate impact analysis
  5. Customer behavior analytics

- **Data Pipeline**: 
  - Cloud SQL → Dataflow → BigQuery (daily sync)
  - Firestore → BigQuery (streaming via Cloud Functions)

- **Pricing**:
  - Storage: $0.020/GB/month (first 10GB free)
  - Queries: $5 per TB processed (first 1TB/month free)

#### **Looker Studio (formerly Data Studio)**
- **Purpose**: Business intelligence dashboards
- **Dashboards**:
  1. Executive Dashboard: Revenue, profit, top tours
  2. Operations Dashboard: Quotation volume, conversion rates
  3. Finance Dashboard: Commission breakdown, cost analysis
  4. Sales Dashboard: Agent performance, pipeline

- **Pricing**: Free

### 9. External Integrations

#### **n8n Integration Architecture**
- **Integration Method**: Webhook-based
- **Workflow**:
  1. System publishes events to Pub/Sub topic `n8n-webhook`
  2. Cloud Function subscribes and forwards to n8n webhook URL
  3. n8n processes automation (email, CRM updates, notifications)
  4. n8n can trigger system APIs via authenticated requests

- **Use Cases**:
  1. Send quotation emails via Gmail/Outlook
  2. Update CRM when quotation is accepted
  3. Notify LINE/WhatsApp for new quotations
  4. Sync data to Google Sheets for reporting
  5. Trigger approval workflows

#### **Exchange Rate API Integration**
- **Options**:
  1. **ExchangeRate-API.com** (Free tier: 1,500 requests/month)
  2. **Fixer.io** (Free tier: 100 requests/month)
  3. **Open Exchange Rates** (Free tier: 1,000 requests/month)

- **Implementation**: Cloud Function scheduled daily to fetch and cache rates

#### **LINE MCP Integration**
- **Purpose**: Send quotations and notifications via LINE
- **Architecture**:
  1. System generates quotation
  2. Trigger Cloud Function
  3. Call LINE MCP via manus-mcp-cli
  4. Send Flex Message with quotation details

---

## Network Architecture

### VPC Configuration
- **VPC Network**: Custom VPC with private subnets
- **Subnets**:
  - `app-subnet`: 10.0.1.0/24 (Cloud Run, Cloud Functions)
  - `data-subnet`: 10.0.2.0/24 (Cloud SQL, private endpoints)
  - `management-subnet`: 10.0.3.0/24 (Admin access)

### Security
- **Cloud Armor**: DDoS protection and WAF
- **VPC Service Controls**: Perimeter security for sensitive data
- **Private Google Access**: Services access Google APIs without public IPs
- **Cloud NAT**: Outbound internet access for private instances

---

## Multi-Tenancy Strategy

### Tenant Isolation Model: **Hybrid (Pool + Silo)**

#### Pool Model (Shared Resources)
- **Compute**: All tenants share Cloud Run instances
- **Database**: Shared Cloud SQL with tenant_id column
- **Benefits**: Cost-efficient, easier maintenance

#### Silo Model (Isolated Resources)
- **Data**: Firestore uses separate collections per tenant
- **Storage**: Separate Cloud Storage buckets per tenant
- **Benefits**: Data isolation, compliance, custom configurations

### Tenant Identification
- **Method**: Subdomain-based (`tenant1.tourcosting.com`)
- **Alternative**: Path-based (`tourcosting.com/tenant1`)
- **JWT Claims**: Include `tenant_id` in authentication tokens

---

## Backup & Disaster Recovery

### Backup Strategy
1. **Cloud SQL**: Automated daily backups, 7-day retention, point-in-time recovery
2. **Firestore**: Automatic replication across regions, manual exports weekly
3. **Cloud Storage**: Versioning enabled, lifecycle management
4. **Configuration**: Store in Cloud Source Repositories with version control

### Disaster Recovery
- **RTO (Recovery Time Objective)**: 4 hours
- **RPO (Recovery Point Objective)**: 24 hours
- **Multi-region Deployment**: Asia-Pacific regions (asia-southeast1, asia-east1)
- **Failover**: Cloud SQL read replicas in secondary region

---

## Estimated Monthly Cost Breakdown

### Development Environment
| Service | Configuration | Monthly Cost |
|---------|--------------|--------------|
| Cloud Run | 100K requests, 1GB RAM | $5 |
| Cloud SQL | db-f1-micro, 10GB | $15 |
| Firestore | 1GB, 500K ops | $2 |
| Cloud Storage | 10GB | $0.20 |
| Cloud Build | 30 builds | Free |
| Monitoring | Basic | Free |
| **Total** | | **~$25/month** |

### Production Environment (Small Scale: 10 users, 1000 quotations/month)
| Service | Configuration | Monthly Cost |
|---------|--------------|--------------|
| Cloud Run | 1M requests, 2GB RAM avg | $35 |
| Cloud SQL | db-n1-standard-1, 50GB | $70 |
| Firestore | 5GB, 5M operations | $15 |
| Cloud Storage | 100GB | $2 |
| Cloud Functions | 500K invocations | $5 |
| Pub/Sub | 50GB messages | $2 |
| Cloud Scheduler | 10 jobs | $1 |
| BigQuery | 10GB storage, 100GB queries | $5 |
| Cloud Build | 100 builds | $10 |
| Monitoring & Logging | Standard | $20 |
| Identity Platform | 50 MAU | Free |
| **Total** | | **~$165/month** |

### Production Environment (Medium Scale: 50 users, 5000 quotations/month)
| Service | Configuration | Monthly Cost |
|---------|--------------|--------------|
| Cloud Run | 5M requests, 4GB RAM avg | $120 |
| Cloud SQL | db-n1-standard-2, 200GB | $150 |
| Firestore | 20GB, 20M operations | $50 |
| Cloud Storage | 500GB | $10 |
| Cloud Functions | 2M invocations | $15 |
| Pub/Sub | 200GB messages | $8 |
| Cloud Scheduler | 20 jobs | $2 |
| BigQuery | 50GB storage, 500GB queries | $25 |
| Cloud Build | 200 builds | $20 |
| Monitoring & Logging | Advanced | $50 |
| Identity Platform | 200 MAU | $1 |
| Cloud Armor | Basic DDoS | $20 |
| **Total** | | **~$471/month** |

### Cost Optimization Strategies
1. **Committed Use Discounts**: 37% discount for 1-year, 55% for 3-year commitments
2. **Sustained Use Discounts**: Automatic discounts for Cloud Run (up to 20%)
3. **Right-sizing**: Monitor and adjust instance sizes based on actual usage
4. **Preemptible Instances**: Use for batch processing (up to 80% discount)
5. **Storage Lifecycle**: Auto-move old data to cheaper storage classes
6. **Cache Strategy**: Use Firestore and Cloud CDN to reduce database queries
7. **Batch Processing**: Group calculations to reduce function invocations

---

## Technology Stack Summary

### Backend
- **Language**: Node.js (TypeScript) or Python 3.11
- **Framework**: Express.js / FastAPI
- **ORM**: Prisma / SQLAlchemy
- **API Style**: RESTful + GraphQL (optional)

### Frontend
- **Framework**: React + TypeScript + Vite
- **UI Library**: TailwindCSS + shadcn/ui
- **State Management**: Zustand / Redux Toolkit
- **Forms**: React Hook Form + Zod validation

### Database
- **Primary**: PostgreSQL (Cloud SQL)
- **Cache/Real-time**: Firestore
- **Analytics**: BigQuery

### DevOps
- **Containerization**: Docker
- **CI/CD**: Cloud Build + GitHub Actions
- **IaC**: Terraform (Infrastructure as Code)
- **Monitoring**: Cloud Monitoring + Sentry

### Testing
- **Unit Tests**: Jest / Pytest
- **Integration Tests**: Supertest / Pytest
- **E2E Tests**: Playwright / Cypress
- **Load Testing**: k6 / Locust

---

## Security Considerations

### Authentication & Authorization
- Multi-factor authentication (MFA) support
- Role-based access control (Admin, Manager, Sales, Viewer)
- API key rotation policy (90 days)
- Session timeout (30 minutes inactive)

### Data Security
- Encryption at rest (Cloud SQL, Firestore, Storage)
- Encryption in transit (TLS 1.3)
- Field-level encryption for sensitive data (credit cards, personal info)
- PII data handling compliance (GDPR, PDPA)

### Application Security
- Input validation and sanitization
- SQL injection prevention (parameterized queries)
- XSS protection (Content Security Policy)
- CSRF protection (tokens)
- Rate limiting (100 requests/minute per user)

### Compliance
- SOC 2 Type II compliance
- ISO 27001 certification
- Regular security audits
- Penetration testing (quarterly)

---

## Scalability Considerations

### Horizontal Scaling
- **Cloud Run**: Auto-scales from 0 to 1000 instances
- **Cloud SQL**: Read replicas for read-heavy workloads
- **Firestore**: Automatically scales with demand

### Vertical Scaling
- **Cloud SQL**: Easy instance type upgrades
- **Cloud Run**: Adjust CPU and memory per service

### Performance Optimization
- **Caching**: Redis (Cloud Memorystore) for frequently accessed calculations
- **CDN**: Cloud CDN for static assets and API responses
- **Database Indexing**: Optimize queries with proper indexes
- **Connection Pooling**: PgBouncer for Cloud SQL connections
- **Async Processing**: Use Pub/Sub for long-running calculations

### Load Testing Targets
- **API Response Time**: < 500ms (p95)
- **Calculation Time**: < 2 seconds for complex scenarios
- **Concurrent Users**: Support 500+ simultaneous users
- **Throughput**: 1000+ quotations per hour

---

## Migration Strategy from Excel

### Phase 1: Data Import
1. Parse existing 127 Excel sheets
2. Extract tour master data, cost components, formulas
3. Import into Cloud SQL database
4. Validate data integrity

### Phase 2: Formula Migration
1. Convert Excel formulas to calculation engine logic
2. Implement exchange rate calculations
3. Implement commission calculations
4. Implement profitability analysis

### Phase 3: Testing & Validation
1. Run parallel calculations (Excel vs System)
2. Compare results for accuracy
3. Identify and fix discrepancies
4. User acceptance testing

### Phase 4: Cutover
1. Freeze Excel updates
2. Final data sync
3. Go-live with new system
4. Monitor and support

---

## Integration Points

### Inbound Integrations (Data In)
1. **Excel Import**: Upload and parse existing Excel files
2. **Exchange Rate APIs**: Daily rate updates
3. **n8n Webhooks**: Trigger calculations from external workflows
4. **LINE MCP**: Receive requests via LINE bot
5. **Email**: Parse quotation requests from email

### Outbound Integrations (Data Out)
1. **PDF Generation**: Export quotations as PDF
2. **Excel Export**: Generate Excel reports
3. **Email**: Send quotations via SMTP
4. **n8n**: Trigger workflows on events
5. **LINE MCP**: Send quotations via LINE
6. **Webhook**: Notify external systems
7. **API**: Expose REST API for third-party integrations

---

## Future Enhancements

### AI/ML Capabilities (Cloud AI Platform)
1. **Demand Forecasting**: Predict popular tours and optimal pricing
2. **Dynamic Pricing**: AI-powered price optimization
3. **Anomaly Detection**: Identify unusual cost patterns
4. **Recommendation Engine**: Suggest similar tours to customers

### Advanced Features
1. **Multi-currency Support**: Expand beyond RMB/THB
2. **Mobile App**: React Native app for on-the-go access
3. **Offline Mode**: PWA with offline calculation capability
4. **Collaboration**: Real-time multi-user editing
5. **Version Control**: Track quotation revisions
6. **Approval Workflows**: Multi-level approval process
7. **Contract Management**: Link quotations to contracts
8. **Supplier Portal**: Allow suppliers to update costs directly

### Analytics Enhancements
1. **Predictive Analytics**: Forecast profitability trends
2. **Customer Segmentation**: Analyze customer behavior
3. **Market Analysis**: Compare pricing with competitors
4. **Performance Dashboards**: Real-time KPI tracking
