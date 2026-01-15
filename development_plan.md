# Development Plan: Tour Costing & Quotation Automation Platform

**Author**: Manus AI
**Date**: Jan 15, 2026
**Version**: 1.0

---

## 1. Project Overview

### 1.1. Introduction

This document outlines the development plan for a cloud-native **Tour Costing & Quotation Automation Platform**. The project aims to replace the current manual, Excel-based costing process with a scalable, secure, and efficient SaaS application built on the Google Cloud Platform (GCP). The existing process, which involves managing over 127 unique tour packages in a complex spreadsheet, is prone to manual errors, time-consuming, and lacks the flexibility required for dynamic pricing and rapid quotation generation. This new platform will serve as a centralized system for managing tour costs, calculating prices, generating quotations, and analyzing profitability, thereby providing a significant competitive advantage.

### 1.2. Project Goal & Objectives

The primary goal is to **automate and streamline the end-to-end tour costing and quotation lifecycle**. This will be achieved through the following key objectives:

*   **Automate Calculations**: Eliminate manual calculations by creating a robust calculation engine that replicates and enhances the logic from the existing Excel file.
*   **Centralize Data**: Establish a single source of truth for all tour packages, cost components, exchange rates, and quotations, moving away from fragmented spreadsheets.
*   **Improve Efficiency**: Reduce the time required to generate a customer quotation from hours to minutes.
*   **Enhance Accuracy**: Minimize human error in pricing by automating complex calculations, commission structures, and currency conversions.
*   **Enable Dynamic Pricing**: Provide the flexibility to test multiple pricing scenarios and analyze profitability in real-time to optimize revenue.
*   **Provide Actionable Insights**: Deliver comprehensive analytics and reports through dashboards to support data-driven decision-making.

### 1.3. Scope

#### In-Scope

*   **Core Costing Engine**: A microservice dedicated to performing all calculations based on configurable business rules.
*   **Multi-Tenant SaaS Application**: A web-based platform allowing multiple users and agents to access the system securely.
*   **Data Migration**: A one-time migration of all 127+ tour packages and their associated data from the source Excel file.
*   **Quotation Management**: Features for creating, viewing, sending, and tracking quotations.
*   **Commission Calculation**: Automated calculation of commissions for various stakeholders (Sales, Agents, etc.).
*   **User Management**: Role-based access control (RBAC) for different user types.
*   **Reporting & Analytics**: Foundational dashboards for monitoring key business metrics.
*   **Integration**: Basic integration capabilities with external systems like n8n via webhooks.

#### Out-of-Scope (for MVP)

*   Direct integration with third-party accounting software.
*   Advanced AI/ML-based predictive pricing.
*   A native mobile application (the web app will be mobile-responsive).
*   Direct booking and payment processing capabilities.
*   Supplier/vendor portal for direct cost input.

---

## 2. Key Features (Minimum Viable Product - MVP)

The MVP will focus on delivering the core functionalities required to replace the existing Excel workflow and provide immediate value.

| Feature ID | Feature Name | Description | Priority |
| :--- | :--- | :--- | :--- |
| F01 | **Automated Costing Engine** | Replicates all calculation logic from the Excel file, including land costs, airfare, tips, taxes, and variable expenses. Supports multi-currency conversion (RMB to THB). | **High** |
| F02 | **Tour Package Management** | CRUD (Create, Read, Update, Delete) functionality for managing tour packages and their associated cost components. | **High** |
| F03 | **Quotation Generation** | Users can select a tour package, specify the number of passengers (e.g., 10+1, 15+1), and instantly generate a detailed quotation. | **High** |
| F04 | **User Authentication & RBAC** | Secure user login with email/password. Defines roles (Admin, Manager, Sales) with different permissions. | **High** |
| F05 | **Commission Calculation** | Automatically calculates commissions for agents, sales staff, and other stakeholders based on predefined rules. | **Medium** |
| F06 | **Exchange Rate Management** | A module to manually input and manage currency exchange rates. An automated daily update feature will be included. | **Medium** |
| F07 | **Quotation PDF Export** | Ability to download and share a professionally formatted PDF of any generated quotation. | **Medium** |
| F08 | **Basic Analytics Dashboard** | A simple dashboard displaying key metrics such as total quotations generated, conversion rate, and profit per tour. | **Low** |
| F09 | **Quotation Comparison** | A feature to place two or more quotation scenarios side-by-side for easy comparison of pricing and profit margins. | **Low** |

---

## 3. System Architecture & Technology Stack

The platform will be built on a modern, scalable, and serverless architecture using Google Cloud Platform (GCP) to ensure high availability and cost-efficiency. A detailed architecture document is available in `gcp_architecture.md`.

### 3.1. Architecture Summary

*   **Pattern**: Microservices-based, Multi-tenant SaaS.
*   **Frontend**: A responsive web application hosted on **Firebase Hosting**.
*   **Backend**: A set of containerized microservices deployed on **Cloud Run**, handling specific business logic (e.g., calculations, quotations, commissions).
*   **Database**: A hybrid approach using **Cloud SQL (PostgreSQL)** for structured relational data and **Firestore** for real-time features and tenant configuration.
*   **Integration**: Asynchronous communication between services will be managed by **Cloud Pub/Sub**, with **Cloud Scheduler** for cron jobs and **Workflows** for orchestrating complex processes.
*   **Security**: User identity will be managed by **Identity Platform**, with secrets stored in **Secret Manager**. **Cloud Armor** will provide WAF and DDoS protection.
*   **Analytics**: Data will be warehoused in **BigQuery** and visualized using **Looker Studio**.

### 3.2. Technology Stack

| Layer | Technology | Justification |
| :--- | :--- | :--- |
| **Frontend** | React, TypeScript, Vite, TailwindCSS | Modern, efficient, and highly scalable UI development with strong typing. |
| **Backend** | Node.js (TypeScript), Express.js / Python, FastAPI | High-performance, non-blocking I/O suitable for API-driven microservices. |
| **Database** | PostgreSQL (Cloud SQL), Firestore | Robust relational integrity for core data, combined with NoSQL flexibility for scalability. |
| **DevOps** | Docker, Cloud Build, GitHub, Terraform | Standardized containerization, automated CI/CD, and Infrastructure as Code for consistency. |

---

## 4. Development Roadmap

The project will be executed in four distinct phases over an estimated 14-week timeline.

### Phase 1: Foundation & Core Engine (Weeks 1-4)

*   **Goal**: Set up the complete GCP infrastructure and develop the core calculation engine.
*   **Key Activities**:
    *   Set up GCP project, VPC, and IAM roles using Terraform.
    *   Develop and test the **Calculation Engine** microservice (F01).
    *   Design and implement the Cloud SQL database schema.
    *   Develop the **Tour Package Management** service and UI (F02).
    *   Set up CI/CD pipeline with Cloud Build and GitHub.
*   **Milestone**: Core calculation engine successfully replicates Excel logic for 5 representative tour packages.

### Phase 2: Quotation & User Management (Weeks 5-8)

*   **Goal**: Build the user-facing application for generating quotations.
*   **Key Activities**:
    *   Implement **User Authentication** and RBAC (F04).
    *   Develop the **Quotation Generation** service and UI (F03).
    *   Implement **PDF Export** functionality for quotations (F07).
    *   Develop the **Exchange Rate Management** module (F06).
*   **Milestone**: Users can log in, select a tour, and generate an accurate, downloadable PDF quotation.

### Phase 3: Data Migration & Advanced Features (Weeks 9-12)

*   **Goal**: Migrate all existing data and build out commission and comparison features.
*   **Key Activities**:
    *   Develop scripts to parse and migrate data from all 127 Excel sheets.
    *   Execute and validate the full data migration.
    *   Develop the **Commission Calculation** service (F05).
    *   Develop the **Quotation Comparison** feature (F09).
    *   Conduct thorough end-to-end testing and bug fixing.
*   **Milestone**: All 127+ tour packages are successfully migrated and validated. Commission calculations are accurate.

### Phase 4: Deployment & Launch (Weeks 13-14)

*   **Goal**: Deploy the application to production and onboard users.
*   **Key Activities**:
    *   Finalize production environment configuration (security, monitoring, alerting).
    *   Deploy all services to production.
    *   Conduct User Acceptance Testing (UAT) with key stakeholders.
    *   Develop the initial **Analytics Dashboard** (F08).
    *   Provide user training and create documentation.
*   **Milestone**: The platform is live and operational for all users. The Excel-based workflow is officially retired.

---

## 5. Resource Requirements

A lean, agile team is recommended for this project.

| Role | # | Responsibilities |
| :--- | :--- | :--- |
| **Project Manager** | 1 | Oversees the project timeline, budget, and resources. Acts as the primary point of contact. |
| **Full-Stack Developer** | 2 | Responsible for both frontend and backend development, including microservices, UI, and database interaction. |
| **DevOps/Cloud Engineer** | 1 | Sets up and manages the GCP infrastructure, CI/CD pipelines, and monitoring. |
| **QA Engineer** | 1 | Develops and executes the testing strategy, including unit, integration, and end-to-end tests. |
| **UI/UX Designer** | 0.5 (Part-time) | Creates wireframes, mockups, and ensures a user-friendly interface. |

---

## 6. Budget and Cost Estimation

Costs are based on the GCP architecture design and are estimates. Actual costs may vary based on usage.

### 6.1. One-Time Costs (Development)

*   **Personnel Costs**: Estimated based on team size and 14-week timeline. (To be calculated based on market rates).
*   **Software/Tools**: Licenses for any third-party tools (if not using open-source).

### 6.2. Recurring Monthly Costs (GCP)

| Environment | Estimated Monthly Cost | Notes |
| :--- | :--- | :--- |
| **Development** | ~$25 / month | Minimal resources for development and testing. |
| **Staging** | ~$80 / month | A scaled-down replica of production for UAT. |
| **Production (Initial)** | ~$165 / month | For a small user base (~10 users, 1000 quotes/month). |
| **Production (Scaled)** | ~$471+ / month | For a medium user base (~50 users, 5000 quotes/month). Scales with usage. |

*Note: These costs can be significantly reduced by leveraging GCP's Committed Use Discounts (up to 55% for a 3-year term).*

---

## 7. Success Metrics & KPIs

The success of the platform will be measured against the following Key Performance Indicators (KPIs).

| Category | KPI | Target (Year 1) |
| :--- | :--- | :--- |
| **Efficiency** | Time to Generate Quotation | < 5 minutes |
| | Manual Rework Rate | < 2% |
| **Accuracy** | Calculation Error Rate | < 0.1% |
| **Adoption** | User Adoption Rate | 95% of relevant staff |
| | Daily Active Users (DAU) | 10+ |
| **Business Impact** | Quotation Throughput | +200% |
| | Profit Margin Improvement | +5% (through better pricing) |
| **Performance** | API Response Time (p95) | < 500ms |
| | System Uptime | 99.9% |

---

## 8. Risks and Mitigation Strategies

| Risk Category | Risk Description | Likelihood | Impact | Mitigation Strategy |
| :--- | :--- | :--- | :--- | :--- |
| **Technical** | Calculation logic from Excel is more complex than anticipated, leading to delays. | Medium | High | Allocate extra time in Phase 1 for a dedicated 
analysis sprint. Involve business stakeholders early for validation. |
| **Technical** | Data migration from Excel results in data loss or corruption. | Low | High | Implement a comprehensive validation framework. Run parallel systems during the transition period. |
| **Technical** | GCP service outages affect system availability. | Low | Medium | Design for multi-region redundancy. Implement comprehensive monitoring and alerting. |
| **Business** | User resistance to change from familiar Excel workflow. | Medium | Medium | Invest in thorough user training. Provide a side-by-side comparison period. Highlight efficiency gains. |
| **Business** | Scope creep leads to budget and timeline overruns. | High | Medium | Maintain a strict change control process. Defer non-critical features to post-MVP releases. |
| **Security** | Unauthorized access to sensitive pricing data. | Low | High | Implement robust RBAC, MFA, and audit logging. Conduct regular security audits. |
| **Integration** | n8n integration fails or is unreliable. | Low | Low | Design the system to be functional without n8n. Use Pub/Sub for loose coupling. |

---

## 9. Integration Strategy

The platform is designed to integrate seamlessly with existing and future tools in the organization's ecosystem.

### 9.1. n8n Workflow Automation

The platform will publish events to a dedicated **Cloud Pub/Sub** topic. A **Cloud Function** will subscribe to this topic and forward events to n8n via webhooks. This architecture ensures loose coupling and allows n8n to orchestrate complex workflows such as:

*   Sending quotation emails via Gmail or Outlook.
*   Updating a CRM system when a quotation is accepted.
*   Posting notifications to LINE or Slack.
*   Syncing quotation data to Google Sheets for external reporting.

n8n can also trigger actions within the platform by making authenticated API calls, enabling bidirectional communication.

### 9.2. LINE Messaging Integration

Using the LINE MCP (Model Context Protocol) connector, the system can send quotations and notifications directly to customers or agents via LINE. This is particularly valuable for markets where LINE is a primary communication channel. A Cloud Function will be triggered when a quotation is generated, format the data into a LINE Flex Message, and send it via the MCP connector.

### 9.3. Exchange Rate API

A **Cloud Function** will be scheduled to run daily using **Cloud Scheduler**. This function will fetch the latest exchange rates from a third-party API (e.g., ExchangeRate-API.com or Open Exchange Rates) and update the rates in the Cloud SQL database. The system will maintain a historical record of exchange rates for audit and analysis purposes.

### 9.4. Future Integrations

The platform's API-first design makes it easy to integrate with additional systems in the future, such as:

*   Accounting software (e.g., QuickBooks, Xero).
*   Customer Relationship Management (CRM) systems (e.g., Salesforce, HubSpot).
*   Payment gateways for online booking.
*   Supplier portals for real-time cost updates.

---

## 10. Data Migration Plan

Migrating data from the existing Excel file is a critical step that requires careful planning and execution.

### 10.1. Migration Approach

The migration will follow a **four-phase approach**: Parse, Transform, Load, and Validate (PTLV).

1.  **Parse**: Use Python (with libraries like `openpyxl` and `pandas`) to read each of the 127 sheets in the Excel file. Extract all relevant data, including tour codes, cost components, formulas, exchange rates, and pricing scenarios.
2.  **Transform**: Map the extracted data to the target Cloud SQL database schema. Convert Excel formulas into parameterized calculation rules that the Calculation Engine can execute. Normalize data to eliminate redundancy and ensure consistency.
3.  **Load**: Use batch insert operations to populate the Cloud SQL database with the transformed data. This will be done in a staging environment first.
4.  **Validate**: Run a comprehensive validation process that compares the output of the new system with the original Excel calculations for all 127 tour packages. Any discrepancies will be flagged for manual review and correction.

### 10.2. Migration Timeline

*   **Week 9**: Develop and test the migration scripts on a sample of 10 tour packages.
*   **Week 10**: Execute the full migration in the staging environment.
*   **Week 11**: Conduct validation and resolve any discrepancies.
*   **Week 12**: Perform a final migration to the production environment.

### 10.3. Rollback Plan

In the event of a critical issue during or after migration, the original Excel file will be maintained as a backup. The system will support a manual data entry mode, allowing users to input tour data directly if needed.

---

## 11. Testing Strategy

A rigorous testing strategy will ensure the platform is reliable, accurate, and user-friendly.

### 11.1. Testing Levels

| Test Type | Scope | Responsibility | Tools |
| :--- | :--- | :--- | :--- |
| **Unit Testing** | Individual functions and methods within each microservice. | Developers | Jest (Node.js), Pytest (Python) |
| **Integration Testing** | Interactions between microservices, database, and external APIs. | Developers | Supertest, Pytest |
| **End-to-End (E2E) Testing** | Complete user workflows from login to quotation generation. | QA Engineer | Playwright, Cypress |
| **Load Testing** | System performance under expected and peak loads. | DevOps Engineer | k6, Locust |
| **User Acceptance Testing (UAT)** | Validation by actual end-users that the system meets business requirements. | Business Stakeholders | Manual |

### 11.2. Test Coverage Goals

*   **Unit Tests**: 80% code coverage.
*   **Integration Tests**: All critical API endpoints and service interactions.
*   **E2E Tests**: All primary user workflows (login, create quotation, export PDF, etc.).

### 11.3. Validation Testing

A dedicated validation suite will be developed to compare the output of the new Calculation Engine with the original Excel file for all 127 tour packages. This suite will be run after every major code change to ensure calculation accuracy is maintained.

---

## 12. Deployment Strategy

The platform will be deployed using a **blue-green deployment** strategy to minimize downtime and risk.

### 12.1. Blue-Green Deployment

*   **Blue Environment**: The current production environment serving live traffic.
*   **Green Environment**: A new environment with the latest code changes.
*   **Process**:
    1.  Deploy the new version to the Green environment.
    2.  Run smoke tests and health checks on the Green environment.
    3.  Gradually shift traffic from Blue to Green using Cloud Run's traffic splitting feature.
    4.  Monitor for errors or performance issues.
    5.  If issues are detected, instantly roll back by shifting traffic back to Blue.
    6.  If successful, the Green environment becomes the new Blue, and the old Blue is decommissioned.

### 12.2. Rollback Procedure

In the event of a critical failure in production, the rollback process is as follows:

1.  Immediately shift 100% of traffic back to the previous stable version (Blue).
2.  Investigate the root cause of the failure.
3.  Fix the issue in the development environment.
4.  Re-deploy to the Green environment and repeat the deployment process.

---

## 13. Training and Change Management

Successful adoption of the new platform requires a comprehensive training and change management plan.

### 13.1. Training Plan

*   **Administrator Training**: A 2-hour session for system administrators covering user management, tour package configuration, and system monitoring.
*   **End-User Training**: A 1-hour session for sales and operations staff covering how to generate quotations, compare scenarios, and export PDFs.
*   **Documentation**: A comprehensive user manual and video tutorials will be provided.
*   **Support**: A dedicated support channel (e.g., Slack, email) will be established for the first 30 days post-launch.

### 13.2. Change Management

*   **Communication**: Regular updates will be provided to all stakeholders throughout the development process.
*   **Pilot Program**: A small group of power users will be given early access to provide feedback.
*   **Parallel Run**: For the first two weeks after launch, users will be encouraged to generate quotations in both the old Excel system and the new platform to build confidence.
*   **Feedback Loop**: A formal mechanism for collecting user feedback and prioritizing enhancements will be established.

---

## 14. Maintenance and Support

Post-launch, the platform will require ongoing maintenance and support to ensure optimal performance and user satisfaction.

### 14.1. Support Tiers

*   **Tier 1 (User Support)**: Handles basic user inquiries, password resets, and how-to questions. Response time: 4 hours.
*   **Tier 2 (Technical Support)**: Addresses bugs, data issues, and integration problems. Response time: 8 hours.
*   **Tier 3 (Development Team)**: Resolves critical system failures and implements bug fixes. Response time: 2 hours for critical issues.

### 14.2. Maintenance Activities

*   **Security Patches**: Applied monthly or as needed for critical vulnerabilities.
*   **Feature Enhancements**: Deployed quarterly based on user feedback and business priorities.
*   **Performance Optimization**: Ongoing monitoring and tuning to maintain sub-500ms API response times.
*   **Data Backups**: Automated daily backups with 7-day retention. Weekly backups retained for 90 days.

### 14.3. Monitoring and Alerting

The following metrics will be continuously monitored, with alerts configured for anomalies:

*   **System Health**: API uptime, error rates, response times.
*   **Business Metrics**: Number of quotations generated per day, conversion rate, average profit margin.
*   **Security**: Failed login attempts, unauthorized access attempts, unusual data access patterns.

---

## 15. Post-MVP Enhancements

After the successful launch of the MVP, the following features are recommended for future releases.

### 15.1. Phase 2 Features (3-6 months post-MVP)

*   **Advanced Analytics**: Predictive analytics for demand forecasting and dynamic pricing.
*   **Mobile Application**: A native mobile app for iOS and Android using React Native.
*   **Multi-Language Support**: Internationalization (i18n) to support multiple languages.
*   **Approval Workflows**: Multi-level approval process for high-value quotations.
*   **Contract Management**: Link quotations to contracts and track contract lifecycle.

### 15.2. Phase 3 Features (6-12 months post-MVP)

*   **AI-Powered Pricing**: Machine learning models to recommend optimal pricing based on historical data.
*   **Supplier Portal**: Allow suppliers to log in and update their costs directly.
*   **Customer Self-Service**: A customer-facing portal where clients can view quotations and request changes.
*   **Integration with Accounting Software**: Direct sync with QuickBooks or Xero.
*   **Advanced Collaboration**: Real-time multi-user editing of quotations with conflict resolution.

---

## 16. Conclusion

This development plan provides a comprehensive roadmap for building a modern, cloud-native **Tour Costing & Quotation Automation Platform** on Google Cloud Platform. By replacing the manual, error-prone Excel-based process with an automated, scalable system, the organization will achieve significant gains in efficiency, accuracy, and profitability. The phased approach ensures that the most critical features are delivered first, allowing for early value realization and iterative improvement based on user feedback.

The estimated 14-week timeline is aggressive but achievable with a dedicated team and strong stakeholder engagement. The use of GCP's serverless and managed services minimizes operational overhead and allows the team to focus on delivering business value. With a clear understanding of the risks, a robust testing strategy, and a well-defined deployment plan, this project is positioned for success.

The platform is not just a replacement for an existing tool; it is a strategic investment that will enable the organization to scale operations, respond more quickly to market changes, and provide a superior experience to customers and partners. By following this plan, the organization will establish a solid foundation for digital transformation in its tour operations.

---

## 17. Appendices

### Appendix A: Glossary

*   **API**: Application Programming Interface, a set of protocols for building and integrating application software.
*   **CI/CD**: Continuous Integration/Continuous Deployment, a method to frequently deliver apps to customers by introducing automation into the stages of app development.
*   **CRM**: Customer Relationship Management, a technology for managing all your company's relationships and interactions with customers and potential customers.
*   **GCP**: Google Cloud Platform, a suite of cloud computing services offered by Google.
*   **JWT**: JSON Web Token, a compact, URL-safe means of representing claims to be transferred between two parties.
*   **KPI**: Key Performance Indicator, a measurable value that demonstrates how effectively a company is achieving key business objectives.
*   **MVP**: Minimum Viable Product, a version of a product with just enough features to be usable by early customers who can then provide feedback for future product development.
*   **RBAC**: Role-Based Access Control, a method of regulating access to computer or network resources based on the roles of individual users.
*   **SaaS**: Software as a Service, a software licensing and delivery model in which software is licensed on a subscription basis and is centrally hosted.
*   **UAT**: User Acceptance Testing, the last phase of the software testing process where actual software users test the software to make sure it can handle required tasks in real-world scenarios.

### Appendix B: Reference Documents

*   `costing_analysis.md`: Detailed analysis of the source Excel file.
*   `gcp_architecture.md`: Comprehensive GCP architecture design document.

### Appendix C: Contact Information

*   **Project Sponsor**: [To be filled]
*   **Project Manager**: [To be filled]
*   **Technical Lead**: [To be filled]

---

**End of Document**
