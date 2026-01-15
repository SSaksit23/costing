# Costing Calculation Excel File Analysis

## Overview
The Excel file contains **127 sheets**, each representing a different tour package with unique costing calculations. This is a comprehensive tour costing system for a travel company operating tours to various destinations in China and Asia.

## Sheet Naming Convention
Sheets are named using a combination of:
- **Airport codes** (e.g., CGO, CSX, URC, HRB, CKG, XIY)
- **Airline/operator codes** (e.g., SL, DD, FD, VZ, MU, CZ, CA)
- **Sequential numbers** (e.g., 001, 002, 003)

Examples: `CGO-SL002`, `SBTCSX-FD009`, `URC-CX001`, `G8CKG-3U001`

## Common Structure Across Sheets

### Header Information (Rows 1-4)
- **Program**: Tour package code
- **Land Operator**: Local ground handler/DMC name
- **Airline**: Operating airline
- **Client**: Customer/agent name (optional)

### Cost Components Section

#### Primary Cost Items (Column B)
1. **ตั๋วเครื่องบิน** (Air Ticket)
2. **แลนด์** (Land Package) - Ground services from local operator
3. **โฆษณา** (Advertising/Marketing)
4. **ประกัน** (Insurance)
5. **ทิปไกด์ + คนขับ** (Guide + Driver Tips)
6. **ค่าใช้จ่ายออฟฟิส** (Office Expenses)
7. **ทิปหัวหน้าทัวร์** (Tour Leader Tips)
8. **คอม OP + SALE** (Operations + Sales Commission)
9. **VAT** (Value Added Tax)
10. **รวม (1)** (Total Cost)

#### Calculation Parameters
- **Rate**: Exchange rate (typically RMB to THB, around 4.9-5.2)
- **Number of days**: Tour duration
- **Pax tiers**: 10+1, 15+1, 20+1, 25+1 (passengers + 1 free tour leader)

### Revenue & Commission Section (Right side)

#### Ticket Breakdown
- **Ticket**: Base fare
- **YQ**: Fuel surcharge/taxes

#### Commission Structure
- **คอม QE** (QE Commission): ~200-1000 THB
- **คอมพิเศษ** (Special Commission): Variable
- **คอม Agent** (Agent Commission): ~200-1000 THB
- **คอม Sale** (Sales Commission): 0-500 THB
- **กำไร** (Profit): Target profit margin

### Pricing Scenarios Section

Multiple pricing scenarios calculated for different group sizes:
- **10+1**: 10 passengers + 1 tour leader
- **15+1**: 15 passengers + 1 tour leader
- **20+1**: 20 passengers + 1 tour leader
- **25+1**: 25 passengers + 1 tour leader

For each scenario, the system calculates:
- **รายรับ** (Revenue): Total income
- **รายจ่าย** (Expenses): Total costs
- **กำไร** (Profit/Loss): Net profit or loss

### Tour Leader Cost Breakdown
Separate section calculating tour leader costs:
1. Air ticket
2. Insurance
3. Sending fee (ส่งทัวร์)
4. Commission
5. Tour leader expenses
6. 4% additional charge

## Formula Logic

The system uses **123+ formulas** including:

1. **Exchange Rate Calculations**: `Land Cost (RMB) × Exchange Rate = THB`
2. **Tip Calculations**: `Days × Daily Tip Rate × Exchange Rate`
3. **Per-Person Costs**: `Total Cost ÷ Number of Passengers`
4. **Revenue Calculations**: `Selling Price × Number of Passengers`
5. **Profit Calculations**: `Revenue - Total Expenses`
6. **Dynamic Text Generation**: Using TEXTJOIN for calculation descriptions

## Key Business Rules Identified

1. **Group Size Tiers**: Pricing varies based on 4 standard group sizes (10+1, 15+1, 20+1, 25+1)
2. **Tour Leader Free Slot**: "+1" indicates one free tour leader slot per group
3. **Currency Conversion**: RMB costs converted to THB using current exchange rate
4. **Multi-tier Pricing**: Different selling prices tested to find optimal profit margin
5. **Commission Distribution**: Multiple stakeholders receive commissions (QE, Agent, Sales)
6. **Fixed vs Variable Costs**: Some costs are fixed (office expenses), others scale with group size

## Data Characteristics

- **High Volume**: 127 different tour packages
- **Complex Calculations**: Multi-layered formulas with dependencies
- **Dynamic Pricing**: Multiple price points tested per package
- **Multi-currency**: RMB and THB conversions
- **Scenario Analysis**: Break-even and profitability analysis for different group sizes
- **Commission Management**: Complex commission structure across multiple parties

## Business Requirements Inferred

1. **Automated Quotation Generation**: Need to quickly generate quotes for different group sizes
2. **Profitability Analysis**: Real-time profit/loss calculation for pricing decisions
3. **Exchange Rate Management**: Dynamic currency conversion
4. **Multi-package Management**: Handle 100+ tour packages simultaneously
5. **Commission Tracking**: Track and calculate commissions for multiple stakeholders
6. **Scenario Planning**: Compare different pricing strategies
7. **Cost Component Breakdown**: Transparent view of all cost elements
8. **Tour Leader Cost Allocation**: Separate calculation for tour leader expenses
