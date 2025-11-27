import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import type { UserFeedback, CreateFeedbackRequest, UpdateFeedbackRequest } from '@/types/feedback';

import axios, { AxiosError } from 'axios';
import { FeedbackFormData } from '@/types/feedback';

export async function createUserFeedback(userId: string, feedback: CreateFeedbackRequest) {
  try {
    const supabase = createAdminClient();
    
    const { data, error } = await supabase
      .from('user_feedback')
      .insert({
        user_id: userId,
        ...feedback,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating feedback:', error);
      throw error;
    }

    return { data, success: true };
  } catch (error) {
    console.error('Error in createUserFeedback:', error);
    throw error;
  }
}

export async function getUserFeedback(userId: string) {
  try {
    const supabase = createAdminClient();
    
    const { data, error } = await supabase
      .from('user_feedback')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching user feedback:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Error in getUserFeedback:', error);
    throw error;
  }
}

export async function getAllFeedback() {
  try {
    const supabase = createAdminClient();
    
    const { data, error } = await supabase
      .from('user_feedback')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching all feedback:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Error in getAllFeedback:', error);
    throw error;
  }
}

export async function updateFeedback(feedbackId: string, updates: UpdateFeedbackRequest) {
  try {
    const supabase = createAdminClient();
    
    const { data, error } = await supabase
      .from('user_feedback')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', feedbackId)
      .select()
      .single();

    if (error) {
      console.error('Error updating feedback:', error);
      throw error;
    }

    return { data, success: true };
  } catch (error) {
    console.error('Error in updateFeedback:', error);
    throw error;
  }
}

export async function deleteUserFeedback(feedbackId: string, userId: string) {
  try {
    const supabase = createAdminClient();
    
    // First check if the feedback exists and belongs to the user
    const { data: existingFeedback, error: fetchError } = await supabase
      .from('user_feedback')
      .select('id')
      .eq('id', feedbackId)
      .eq('user_id', userId)
      .single();
      
    if (fetchError && fetchError.code !== 'PGRST116') {
      console.error('Error checking for existing feedback:', fetchError);
      throw fetchError;
    }
    
    // If no feedback exists for this user, throw error
    if (!existingFeedback) {
      const error = new Error('No feedback found for this user');
      (error as any).code = 'PGRST116';
      throw error;
    }
    
    // Delete the feedback
    const { error: deleteError } = await supabase
      .from('user_feedback')
      .delete()
      .eq('id', feedbackId);
      
    if (deleteError) {
      console.error('Error deleting feedback:', deleteError);
      throw deleteError;
    }
    
    return { success: true };
  } catch (error) {
    console.error('Error in deleteUserFeedback:', error);
    throw error;
  }
} 

/**
 * Create a ClickUp task for feedback
 * Uses direct ClickUp API with personal token
 */
export async function createClickUpTask(feedbackData: FeedbackFormData) {
  try {
    // Validate required environment variables
    const requiredEnvVars = [
      'CLICKUP_API_TOKEN',
      'CLICKUP_LIST_ID',
      'CLICKUP_ASSIGNEE_IDS',
      'CLICKUP_ASSIGNEE_EMAILS'
    ];

    const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
    
    if (missingVars.length > 0) {
      console.warn(`ClickUp integration disabled: Missing environment variables: ${missingVars.join(', ')}`);
      return null;
    }

    console.log('Creating ClickUp task for feedback...');
    console.log(`Target List ID: ${process.env.CLICKUP_LIST_ID}`);

    // Parse assignee IDs from environment variable (comma-separated)
    const assigneeIds = process.env.CLICKUP_ASSIGNEE_IDS!
      .split(',')
      .map(id => parseInt(id.trim()))
      .filter(id => !isNaN(id));

    // Parse assignee emails from environment variable (comma-separated)
    const assigneeEmails = process.env.CLICKUP_ASSIGNEE_EMAILS!
      .split(',')
      .map(email => email.trim());

    if (assigneeIds.length === 0 || assigneeEmails.length === 0) {
      console.warn('ClickUp integration disabled: Invalid assignee configuration');
      return null;
    }

    // Create task directly via ClickUp API
    const currentTimestamp = Date.now();
    
    const clickupResponse = await axios.post(
      `https://api.clickup.com/api/v2/list/${process.env.CLICKUP_LIST_ID}/task`,
      {
        name: `Feedback on ${feedbackData.target_name || 'Unknown Target'}`,
        description: `Type: ${feedbackData.feedback_type.toUpperCase()}\nTarget ID: ${feedbackData.target_id || 'N/A'}\nTarget Name: ${feedbackData.target_name || 'N/A'}\n\nDescription:\n${feedbackData.description}`,
        status: 'to do',
        priority: feedbackData.feedback_type === 'component' ? 3 : feedbackData.feedback_type === 'page' ? 2 : 1, // 3=High, 2=Normal, 1=Low
        tags: ['feedback', feedbackData.feedback_type],
        assignees: assigneeIds,
        start_date: currentTimestamp
      },
      {
        headers: {
          'Authorization': process.env.CLICKUP_API_TOKEN,
          'Content-Type': 'application/json'
        }
      }
    );

    const taskData = clickupResponse.data;
    
    console.log('✅ ClickUp task created successfully!');
    console.log(`Task ID: ${taskData.id}`);
    console.log(`Task URL: ${taskData.url}`);
    console.log(`Assigned to: ${assigneeEmails.join(', ')}`);

    return {
      success: true,
      task: {
        id: taskData.id,
        name: taskData.name,
        url: taskData.url,
        status: taskData.status?.status || 'to do',
        list_id: process.env.CLICKUP_LIST_ID,
        start_date: new Date(currentTimestamp).toISOString(),
        assignees: taskData.assignees || assigneeIds.map((id, index) => ({
          id,
          email: assigneeEmails[index] || 'unknown@example.com'
        }))
      },
      method: 'direct_api',
      assigned_to: assigneeEmails
    };

  } catch (error) {
    console.error('Error creating ClickUp task:', error);
    
    let errorMessage = 'Failed to create ClickUp task';
    
    if (error instanceof AxiosError) {
      if (error.response?.data?.err) {
        errorMessage = `ClickUp API Error: ${error.response.data.err}`;
      } else if (error.response?.data?.message) {
        errorMessage = `ClickUp API Error: ${error.response.data.message}`;
      } else if (error.response?.status === 401) {
        errorMessage = 'ClickUp Authentication failed. Please check your CLICKUP_API_TOKEN';
      } else if (error.response?.status === 404) {
        errorMessage = 'ClickUp List not found. Please check your CLICKUP_LIST_ID';
      }
    } else if (error instanceof Error) {
      errorMessage = error.message;
    }
    
    return {
      success: false,
      error: errorMessage,
      method: 'direct_api'
    };
  }
}

/**
 * Update a ClickUp task status when feedback status changes
 */
export async function updateClickUpTaskStatus(taskId: string, status: string) {
  try {
    if (!process.env.CLICKUP_API_TOKEN) {
      console.warn('ClickUp integration disabled: Missing CLICKUP_API_TOKEN');
      return null;
    }

    // Map feedback status to ClickUp status
    const clickupStatus = mapFeedbackStatusToClickUp(status);
    
    const response = await axios.put(
      `https://api.clickup.com/api/v2/task/${taskId}`,
      {
        status: clickupStatus
      },
      {
        headers: {
          'Authorization': process.env.CLICKUP_API_TOKEN,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log(`✅ ClickUp task ${taskId} status updated to: ${clickupStatus}`);
    return response.data;

  } catch (error) {
    console.error('Error updating ClickUp task status:', error);
    return null;
  }
}

/**
 * Map feedback status to ClickUp status
 */
function mapFeedbackStatusToClickUp(feedbackStatus: string): string {
  const statusMap: Record<string, string> = {
    'pending': 'to do',
    'reviewed': 'to do',
    'assigned': 'in progress',
    'in_progress': 'in progress',
    'completed': 'complete'
  };
  
  return statusMap[feedbackStatus] || 'to do';
} 