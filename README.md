# Tour Costing & Quotation Calculator

A modern web application for calculating tour costs, generating quotations, and analyzing profitability for travel companies.

![Tour Costing Calculator](https://via.placeholder.com/800x400/1e293b/38bdf8?text=Tour+Costing+Calculator)

## Features

- **Cost Calculation Engine**: Automatically calculates tour costs including:
  - Air tickets
  - Land packages (with RMB to THB conversion)
  - Insurance, tips, office expenses
  - Commission structures (QE, Agent, Sales, Special)
  - VAT calculations

- **Multi-Tier Pricing**: Support for different group sizes:
  - 10+1 (10 passengers + 1 tour leader)
  - 15+1, 20+1, 25+1 configurations

- **Quotation Management**: Create, save, and track quotations

- **Exchange Rate Management**: Track RMB to THB exchange rates with history

- **Profitability Analysis**: Real-time profit/loss calculations and margin analysis

## Tech Stack

### Backend
- Node.js + TypeScript
- Express.js
- SQLite (better-sqlite3)
- RESTful API

### Frontend
- React 18 + TypeScript
- Vite
- TailwindCSS
- React Router

## Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

1. **Clone the repository**
```bash
cd cost-calculator
```

2. **Install all dependencies**
```bash
npm run install:all
```

Or install separately:
```bash
# Root dependencies
npm install

# Backend dependencies
cd backend && npm install

# Frontend dependencies
cd ../frontend && npm install
```

3. **Start the development servers**
```bash
# From the root directory
npm run dev
```

This will start:
- Backend API server at `http://localhost:3001`
- Frontend dev server at `http://localhost:5173`

4. **Open the application**
Navigate to `http://localhost:5173` in your browser.

## Project Structure

```
cost-calculator/
├── backend/
│   ├── src/
│   │   ├── db/           # Database setup and schema
│   │   ├── routes/       # API route handlers
│   │   ├── services/     # Business logic (calculation engine)
│   │   ├── types/        # TypeScript type definitions
│   │   └── index.ts      # Entry point
│   └── data/             # SQLite database file (auto-created)
│
├── frontend/
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── pages/        # Page components
│   │   ├── services/     # API client
│   │   └── types/        # TypeScript types
│   └── index.html
│
└── package.json          # Root package with workspace scripts
```

## API Endpoints

### Tours
- `GET /api/tours` - List all tour packages
- `GET /api/tours/:id` - Get tour with cost components
- `POST /api/tours` - Create new tour package
- `PUT /api/tours/:id` - Update tour package
- `DELETE /api/tours/:id` - Delete tour package

### Quotations
- `POST /api/quotations/calculate` - Calculate quotation (preview)
- `POST /api/quotations` - Save quotation
- `GET /api/quotations` - List all quotations
- `GET /api/quotations/:id` - Get quotation details
- `DELETE /api/quotations/:id` - Delete quotation

### Exchange Rates
- `GET /api/exchange-rates` - Get current rate
- `GET /api/exchange-rates/history` - Get rate history
- `POST /api/exchange-rates` - Update exchange rate

### Dashboard
- `GET /api/stats` - Get dashboard statistics
- `GET /api/health` - Health check

## Calculation Logic

The calculation engine replicates the Excel-based costing system:

### Cost Components
1. **Air Ticket** - Per person
2. **Land Package** - Per person (converted from RMB)
3. **Advertising** - Per person
4. **Insurance** - Per person
5. **Guide & Driver Tips** - Per person, per day (converted from RMB)
6. **Office Expenses** - Fixed per group
7. **Tour Leader Tips** - Per person
8. **Operations & Sales Commission** - Per person
9. **VAT** - Percentage of subtotal

### Commission Structure
- QE Commission
- Special Commission
- Agent Commission
- Sales Commission

### Profit Calculation
```
Total Revenue = Selling Price × Passengers
Total Cost = Sum of all cost components
Gross Profit = Revenue - Total Cost
Net Profit = Gross Profit - Total Commissions
Profit Margin = (Net Profit / Revenue) × 100
```

## Sample Data

The application comes with a pre-configured sample tour package:
- **Code**: CGO-SL001
- **Name**: Zhengzhou Classic 5D4N
- **Destination**: China - Zhengzhou
- **Duration**: 5 days

## Development

### Running in Development Mode

```bash
# Start both frontend and backend
npm run dev

# Or run separately:
npm run dev:backend
npm run dev:frontend
```

### Building for Production

```bash
# Build frontend
npm run build
```

## License

This project is proprietary software developed for tour costing automation.

## Support

For questions or support, please contact the development team.
