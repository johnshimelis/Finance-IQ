# Financial Forecasting System

This forecasting system allows you to generate financial forecasts for Profit & Loss, Balance Sheet, and Cash Flow statements using various statistical methods.

## 🎯 **What You Can Do:**

### **1. Generate Forecasts**
- **Growth Rate**: Apply consistent growth rates to historical data
- **Moving Average**: Use average of recent periods for stable forecasting
- **Linear Regression**: Trend-based forecasting using statistical analysis
- **Seasonal**: Account for seasonal patterns in your data

### **2. Forecast Different Statements**
- **Profit & Loss**: Revenue, expenses, and profitability forecasting
- **Balance Sheet**: Assets, liabilities, and equity forecasting
- **Cash Flow**: Operating, investing, and financing activities
- **All Statements**: Generate comprehensive forecasts for all three

### **3. Account Types Supported**

#### **Profit & Loss Accounts:**
- Revenue/Income accounts
- Cost of Goods Sold (COGS)
- Operating Expenses
- Other Income/Expenses
- Tax Expenses

#### **Balance Sheet Accounts:**
- Cash & Cash Equivalents
- Accounts Receivable
- Inventory
- Fixed Assets
- Accounts Payable
- Debt (Short-term & Long-term)
- Equity accounts

#### **Cash Flow Accounts:**
- Operating Cash Flow (derived from P&L)
- Investing Cash Flow (derived from Balance Sheet changes)
- Financing Cash Flow (derived from debt/equity changes)

## 🚀 **How to Use:**

### **Step 1: Access the Forecast Dashboard**
1. Navigate to `/dashboard/forecast`
2. You'll see three tabs: Profit & Loss, Balance Sheet, and Cash Flow

### **Step 2: Generate Forecasts**
1. **Open the Sidebar**: Click on the sidebar to access forecast controls
2. **Select Method**: Choose from Growth Rate, Moving Average, Linear Regression, or Seasonal
3. **Configure Parameters**:
   - **Growth Rate**: Set percentage (e.g., 5% monthly growth)
   - **Moving Average**: Set number of periods (e.g., 3 months)
   - **Seasonal**: Choose seasonality (monthly, quarterly, yearly)
4. **Choose Statements**: Select which financial statements to forecast
5. **Set Periods**: Choose how many months to forecast (1-24 months)
6. **Generate**: Click "Generate Forecast" to create predictions

### **Step 3: View Results**
- **Historical Data**: Shows your actual financial data
- **Forecasted Data**: Shows predicted values in blue
- **Charts**: Visualize trends in the drawer when clicking on cells
- **Export**: Download forecasts as CSV files

## 📊 **Forecasting Methods Explained:**

### **Growth Rate Method**
- **Best for**: Revenue, expenses with consistent growth patterns
- **How it works**: Applies a fixed percentage growth to the last known value
- **Example**: If revenue was $100k last month and you set 5% growth, next month = $105k

### **Moving Average Method**
- **Best for**: Stable accounts with minimal volatility
- **How it works**: Uses average of recent periods (e.g., last 3 months)
- **Example**: If last 3 months were $95k, $100k, $105k, forecast = $100k

### **Linear Regression Method**
- **Best for**: Accounts with clear upward or downward trends
- **How it works**: Fits a straight line to historical data and extends it
- **Example**: If trend shows $5k increase per month, continues that pattern

### **Seasonal Method**
- **Best for**: Accounts with seasonal patterns (e.g., retail sales)
- **How it works**: Identifies seasonal factors and applies them to forecasts
- **Example**: If December is typically 20% higher than average, applies that factor

## 🔧 **Technical Implementation:**

### **Data Flow:**
1. **Historical Data**: Fetched from your NetSuite integration
2. **Forecasting Engine**: Processes data using selected method
3. **API Integration**: `/api/forecast/generate` handles forecast generation
4. **Storage**: Forecasts saved to Supabase database
5. **Display**: Results shown in interactive tables

### **Key Files:**
- `forecastingEngine.ts`: Core forecasting algorithms
- `ForecastControls.tsx`: UI for forecast generation
- `api/forecast/generate/route.ts`: API endpoint for generating forecasts
- `ProfitLossTable.tsx`, `BalanceSheetTable.tsx`, `CashFlowTable.tsx`: Display components

## 📈 **Best Practices:**

### **For Revenue Forecasting:**
- Use **Growth Rate** for consistent businesses
- Use **Seasonal** for retail/seasonal businesses
- Use **Linear Regression** for growing startups

### **For Expense Forecasting:**
- Use **Moving Average** for stable expenses
- Use **Growth Rate** for expanding operations
- Consider **Seasonal** for marketing/advertising

### **For Balance Sheet Forecasting:**
- **Cash**: Derived from cash flow forecasts
- **Receivables**: Use growth rate based on revenue
- **Payables**: Use growth rate based on expenses
- **Debt**: Manual input or based on payment schedules

### **For Cash Flow Forecasting:**
- **Operating**: Net Income + Depreciation - Working Capital Changes
- **Investing**: Based on capital expenditure plans
- **Financing**: Based on debt/equity plans

## 🎯 **Next Steps:**

1. **Start Simple**: Begin with Growth Rate method for 1-2 accounts
2. **Validate**: Compare forecasts with actual results
3. **Refine**: Adjust methods and parameters based on accuracy
4. **Scale**: Apply to more accounts and longer periods
5. **Automate**: Set up regular forecast generation

## 🆘 **Troubleshooting:**

### **No Data Showing:**
- Check if you have historical data in your NetSuite integration
- Verify your user authentication
- Check browser console for errors

### **Forecasts Not Generating:**
- Ensure you have at least 3 months of historical data
- Check that account types are properly categorized
- Verify API endpoint is accessible

### **Inaccurate Forecasts:**
- Try different forecasting methods
- Adjust parameters (growth rate, periods)
- Consider seasonal factors
- Review historical data quality

## 📞 **Support:**

If you encounter issues:
1. Check the browser console for error messages
2. Verify your data is properly loaded
3. Try different forecasting methods
4. Contact support with specific error details

---

**Happy Forecasting! 📊✨** 