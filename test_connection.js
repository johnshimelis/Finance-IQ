const { createClient } = require('@supabase/supabase-js')

async function testConnection() {
  console.log('=== NetSuite Connection Test ===\n')
  
  // Initialize Supabase client
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
  
  try {
    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    
    if (userError || !user) {
      console.log('❌ No authenticated user found')
      return
    }
    
    console.log('✅ User authenticated:', user.email)
    
    // Check NetSuite tokens
    const { data: tokens, error: tokenError } = await supabase
      .from('user_netsuite_tokens')
      .select('*')
      .eq('user_id', user.id)
      .single()
    
    if (tokenError || !tokens) {
      console.log('❌ No NetSuite tokens found')
      console.log('💡 You need to connect your NetSuite account')
      return
    }
    
    console.log('✅ NetSuite tokens found:')
    console.log('- Company:', tokens.netsuite_company)
    console.log('- Role:', tokens.netsuite_role)
    console.log('- Created:', new Date(tokens.created_at).toLocaleString())
    console.log('- Updated:', new Date(tokens.updated_at).toLocaleString())
    
    // Check if token is expired
    if (tokens.expires_in && tokens.updated_at) {
      const tokenAge = Date.now() - new Date(tokens.updated_at).getTime()
      const expiresIn = tokens.expires_in * 1000
      const isExpired = tokenAge > expiresIn
      
      console.log('- Token Age:', Math.round(tokenAge / 1000 / 60), 'minutes')
      console.log('- Expires In:', Math.round(expiresIn / 1000 / 60), 'minutes')
      console.log('- Status:', isExpired ? '❌ EXPIRED' : '✅ VALID')
      
      if (isExpired) {
        console.log('\n💡 Your token has expired. You need to reconnect your NetSuite account.')
      }
    }
    
  } catch (error) {
    console.error('❌ Error testing connection:', error)
  }
}

// Run the test
testConnection() 