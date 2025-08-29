import { createClient } from '@/utils/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { getFinancialDataForUser, deleteFinancialDataForUser } from '@/app/lib/supabase'
import { getDemoFinancialData } from '@/app/lib/demoData'

// GET: Fetch financial data for a user
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const userId = searchParams.get('userId')
    const instanceId = searchParams.get('instanceId')
    
    // Return error if userId is not provided
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }
    
    // Authenticate the request
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }
    
    // Ensure the user can only access their own data
    if (user.id !== userId) {
      return NextResponse.json(
        { error: 'Unauthorized to access this data' },
        { status: 403 }
      )
    }
    
    // Fetch financial data for the user
    try {
      console.log('=== FINANCIAL DATA API CALLED ===')
      console.log('Fetching data for userId:', userId)
      console.log('Fetching data for instanceId:', instanceId)
      
      // Handle demo instance
      if (instanceId === 'demo-instance') {
        const demoData = getDemoFinancialData(userId)
        console.log('=== DEMO DATA  being return===')
        return NextResponse.json({
          success: true,
          data: demoData
        })
      }
      
      const financialData = await getFinancialDataForUser(userId, instanceId || undefined)
      
      console.log('=== FINANCIAL DATA API RESPONSE ===')
      console.log('Financial data type:', typeof financialData)
      console.log('Financial data keys:', financialData ? Object.keys(financialData) : 'No data')
      console.log('=== END FINANCIAL DATA API ===')
      
      return NextResponse.json({
        success: true,
        data: financialData
      })
    } catch (error) {
      console.error('Error fetching financial data:', error)
      
      // Handle specific error cases
      if (error && typeof error === 'object' && 'code' in error) {
        if ((error as any).code === 'PGRST116') {
          return NextResponse.json(
            { 
              success: false, 
              error: 'No financial data found for this user',
              code: 'NO_DATA_FOUND'
            },
            { status: 404 }
          )
        }
      }
      
      return NextResponse.json(
        { 
          success: false, 
          error: 'Failed to fetch financial data',
          details: error instanceof Error ? error.message : 'Unknown error'
        },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error('Unexpected error in financial data API:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// DELETE: Delete financial data for a user
export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const userId = searchParams.get('userId')
    const instanceId = searchParams.get('instanceId')
    
    // Handle demo instance
    if (instanceId === 'demo-instance') {
      return NextResponse.json({
        success: true,
        message: 'Demo financial data deleted successfully'
      })
    }

    // Return error if userId is not provided
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }
    
    // Authenticate the request
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }
    
    // Ensure the user can only access their own data
    if (user.id !== userId) {
      return NextResponse.json(
        { error: 'Unauthorized to access this data' },
        { status: 403 }
      )
    }
    
    // Delete financial data for the user
    try {
      console.log('=== DELETE FINANCIAL DATA API CALLED ===')
      console.log('Deleting data for userId:', userId, 'instanceId:', instanceId)
      
      const result = await deleteFinancialDataForUser(userId, instanceId || undefined)
      
      console.log('=== DELETE FINANCIAL DATA API RESPONSE ===')
      console.log('Delete result:', result)
      console.log('=== END DELETE FINANCIAL DATA API ===')
      
      return NextResponse.json({
        success: true,
        message: 'Financial data deleted successfully'
      })
    } catch (error) {
      console.error('Error deleting financial data:', error)
      
      // Handle specific error cases
      if (error && typeof error === 'object' && 'code' in error) {
        if ((error as any).code === 'PGRST116') {
          return NextResponse.json(
            { 
              success: false, 
              error: 'No financial data found for this user',
              code: 'NO_DATA_FOUND'
            },
            { status: 404 }
          )
        }
      }
      
      return NextResponse.json(
        { 
          success: false, 
          error: 'Failed to delete financial data',
          details: error instanceof Error ? error.message : 'Unknown error'
        },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error('Unexpected error in delete financial data API:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
} 