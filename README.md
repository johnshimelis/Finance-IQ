# FinanceIQ

A comprehensive financial management and analytics platform.

## Environment Setup

To use the Supabase integration, you need to create a `.env.local` file in the root directory with the following variables:

```
# Supabase credentials
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key

# Google Gemini API (for CFO Chat feature)
GEMINI_API_KEY=your-gemini-api-key
```

You can get these values from your Supabase project dashboard.

## Database Schema

For the financial data storage functionality, create a table in Supabase with the following structure:

```sql
CREATE TABLE financial_data (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id TEXT NOT NULL,
  company_name TEXT NOT NULL,
  date_range TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  last_updated TEXT NOT NULL,
  financial_data JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster user queries
CREATE INDEX financial_data_user_id_idx ON financial_data(user_id);
```

## Features

- Financial data import from accounting systems like QuickBooks
- Data storage in Supabase with user-specific records
- Date range selection for financial reporting
- Automatic upsert functionality (update existing or create new records)
- AI-powered CFO chatbot with intelligent caching for financial insights and analysis
- Interactive financial dashboards and KPI tracking 