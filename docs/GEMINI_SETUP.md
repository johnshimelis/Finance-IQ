# Google Gemini API Setup Guide

## Overview
The CFO chatbot now uses Google Gemini instead of OpenAI GPT. Gemini offers several advantages:

- **More generous free tier**: 15 requests per minute, 1 million tokens per day
- **Better rate limits**: Less likely to hit limits during normal usage
- **Cost effective**: Free tier suitable for most use cases
- **High quality**: Google's latest AI model with excellent financial analysis capabilities

## Setup Instructions

### 1. Get a Gemini API Key

1. **Go to Google AI Studio**:
   - Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
   - Sign in with your Google account

2. **Create API Key**:
   - Click "Create API Key"
   - Choose "Create API key in new project" (or select existing project)
   - Copy the API key (starts with `AIza...`)

3. **Important**: Keep your API key secure and never commit it to version control

### 2. Configure Environment Variables

Add your Gemini API key to your `.env.local` file:

```bash
# Google Gemini API (for CFO Chat feature)
GEMINI_API_KEY=your-gemini-api-key-here
```

### 3. Restart Your Development Server

```bash
npm run dev
```

## Gemini vs OpenAI Comparison

| Feature | Gemini (Free) | OpenAI (Free) | OpenAI (Paid) |
|---------|---------------|---------------|---------------|
| **Rate Limit** | 15 req/min | 3 req/min | 500+ req/min |
| **Daily Tokens** | 1M tokens/day | 200K tokens/day | Unlimited |
| **Cost** | Free | Free | ~$0.15-0.60/1M tokens |
| **Model Quality** | Excellent | Good | Excellent |
| **Financial Analysis** | ✅ Strong | ✅ Strong | ✅ Excellent |

## Gemini API Benefits

### 🚀 **Better Rate Limits**
- **15 requests per minute** vs OpenAI's 3
- **1 million tokens per day** vs OpenAI's 200K
- Much less likely to hit rate limits

### 💰 **Cost Effective**
- **Free tier** is generous for most users
- **Paid tier** starts at lower costs than OpenAI
- **No credit card required** for free tier

### 🎯 **Optimized for Business**
- Excellent at financial analysis and business insights
- Strong reasoning capabilities for complex data
- Good at structured output (bullet points, lists)

## Technical Implementation

### Model Used
- **gemini-pro**: Google's most capable model
- **Context window**: Up to 32K tokens
- **Output quality**: Excellent for financial analysis

### Configuration
```typescript
// Gemini configuration
generationConfig: {
  maxOutputTokens: 500,
  temperature: 0.3,  // Conservative for financial advice
}
```

### Error Handling
- Graceful handling of rate limits
- Clear error messages for API key issues
- Automatic retry suggestions

## Troubleshooting

### Common Issues

**"Gemini API key is invalid or missing"**
- Check that `GEMINI_API_KEY` is in your `.env.local` file
- Verify the API key starts with `AIza`
- Restart your development server
- Ensure the API key is from Google AI Studio

**"Rate limit exceeded"**
- Even with better limits, you might occasionally hit them
- Wait 1 minute and try again
- Consider upgrading to paid tier if needed

**"Failed to get response"**
- Check your internet connection
- Verify the Gemini API service is available
- Check the browser console for detailed error messages

### API Key Validation

To test your API key works:
1. Go to [Google AI Studio](https://makersuite.google.com/)
2. Try a test prompt
3. If it works there, it should work in your app

## Usage Monitoring

### Free Tier Limits
- **15 requests per minute**
- **1 million tokens per day**
- **No credit card required**

### Upgrading
If you need higher limits:
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Enable billing for your project
3. Get significantly higher rate limits automatically

## Security Best Practices

1. **Never commit API keys** to version control
2. **Use environment variables** for API keys
3. **Regenerate keys** if compromised
4. **Monitor usage** in Google AI Studio
5. **Set up billing alerts** if using paid tier

## Benefits of Switch

### ✅ **Immediate Benefits**
- No more rate limit errors for normal usage
- Better free tier experience
- Faster responses due to less congestion
- No credit card required

### ✅ **Long-term Benefits**
- More predictable costs
- Better integration with Google services
- Regular model improvements
- Strong enterprise support

## Migration Complete

The CFO chatbot now uses Gemini and provides:
- Same high-quality financial analysis
- Better rate limits and availability
- More cost-effective solution
- Improved user experience

**Next Steps**: Add your Gemini API key and enjoy unlimited conversations! 🚀 