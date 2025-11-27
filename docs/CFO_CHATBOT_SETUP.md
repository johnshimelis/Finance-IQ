# CFO Chatbot Setup Guide

## Overview
The AI CFO Chatbot is an intelligent financial advisor that can analyze your financial data and provide expert insights, recommendations, and answer questions about your company's financial performance.

## Features
- **Real-time Financial Analysis**: Analyzes your actual financial data from Supabase
- **Expert Insights**: Provides CFO-level strategic recommendations
- **Interactive Q&A**: Answer any questions about your financial performance
- **Trend Analysis**: Identifies patterns and trends in your financial data
- **Risk Assessment**: Highlights potential financial concerns
- **Actionable Recommendations**: Provides specific, implementable advice

## Setup Instructions

### 1. Get a Google Gemini API Key
1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy the API key (starts with `AIza`)

### 2. Configure Environment Variables
Add the following to your `.env.local` file:
```bash
GEMINI_API_KEY=your-gemini-api-key-here
```

### 3. Access the CFO Chat
1. Log in to your dashboard
2. Look for the chat bubble icon (💬) in the left sidebar
3. Click it to open the CFO Chatbot interface

## How to Use

### Getting Started
When you first open the CFO chat, the AI will:
- Load your financial data from Supabase
- Introduce itself with context about your company
- Provide suggested questions to get started

### Sample Questions You Can Ask
- "What are the key highlights from my latest financial report?"
- "What are my top 5 financial concerns I should address?"
- "How is my cash flow looking?"
- "What trends do you see in my revenue?"
- "Compare my expenses across different months"
- "What opportunities do you see for improvement?"
- "Should I be concerned about any specific metrics?"
- "What's my profit margin trend?"
- "How can I improve my financial performance?"

### Types of Analysis the CFO Can Provide
- **Performance Analysis**: Revenue, profit, expense analysis
- **Trend Identification**: Month-over-month, quarter-over-quarter changes
- **Ratio Analysis**: Financial health indicators
- **Cash Flow Assessment**: Liquidity and cash management insights
- **Risk Assessment**: Potential financial red flags
- **Strategic Recommendations**: Growth and optimization suggestions

## Technical Details

### Data Access
The chatbot has access to:
- All financial data stored in your Supabase database
- Company information and date ranges
- Historical performance data
- KPI calculations and trends

### AI Model
- Uses Google Gemini 2.0 Flash 001 for excellent financial analysis
- Enhanced CFO persona with 20+ years of expertise
- Maintains conversation context for follow-up questions
- Temperature set to 0.3 for consistent, fact-based responses

### Performance Optimization
- **Intelligent Caching**: CFO context and financial data cached for 2 hours
- **Smart Cache Management**: Automatically refreshes when financial data changes
- **Reduced API Calls**: Significant cost savings and faster response times
- **Cache Monitoring**: Track cache usage and performance in API responses

### Security
- User authentication required via Supabase
- Data is sent securely to Google Gemini for analysis
- No financial data is stored by Google beyond the request
- All conversations are ephemeral

## Troubleshooting

### Common Issues

**"Gemini API key not configured"**
- Ensure you've added `GEMINI_API_KEY` to your `.env.local` file
- Restart your development server after adding the key
- Verify the key starts with `AIza` and is valid

**"Failed to load financial data"**
- Check your Supabase connection
- Ensure you have financial data uploaded to your account
- Verify your user authentication is working

**Slow responses**
- OpenAI API can sometimes be slow during peak times
- Complex financial analysis may take 10-30 seconds
- Try breaking complex questions into smaller parts

### Getting Better Results

**Be Specific**
- Instead of "How's my business?" ask "What's my profit margin trend over the last 6 months?"
- Mention specific time periods or metrics you're interested in

**Provide Context**
- If asking about a specific concern, mention what prompted the question
- Share any business context that might be relevant

**Follow Up**
- Ask clarifying questions based on the AI's responses
- Request specific recommendations or action items

## Cost Considerations
- The chatbot uses Google Gemini's API with a generous free tier
- **Free tier**: 15 requests/minute, 1M tokens/day (no credit card required)
- **Intelligent caching** significantly reduces token usage and costs
- Typical usage falls well within free limits due to optimization
- Monitor your usage in Google AI Studio dashboard
- Paid tier available if you need higher limits ($7 per 1M tokens)

## Privacy and Security
- Your financial data is only sent to Google Gemini for the duration of the analysis
- Google does not store or train on your specific financial data beyond the request
- All communication is encrypted in transit
- Google's enterprise-grade security and privacy standards

## Support
If you encounter issues:
1. Check this guide for common solutions
2. Verify your environment variables are set correctly
3. Ensure you have valid API keys and permissions
4. Check the browser console for error messages 