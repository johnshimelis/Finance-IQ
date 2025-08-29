export type FeedbackType = 'component' | 'page' | 'feature';
export type FeedbackStatus = 'pending' | 'reviewed' | 'assigned' | 'in_progress' | 'completed';

export interface UserFeedback {
  id?: string;
  user_id: string;
  description: string;
  feedback_type: FeedbackType;
  target_id?: string;
  target_name?: string;
  status: FeedbackStatus;
  admin_notes?: string;
  assigned_to?: string;
  created_at?: string;
  updated_at?: string;
}

export interface CreateFeedbackRequest {
  description: string;
  feedback_type: FeedbackType;
  target_id?: string;
  target_name?: string;
}

// Type for ClickUp integration (matches the structure expected by ClickUp API)
export interface FeedbackFormData {
  description: string;
  feedback_type: FeedbackType;
  target_id?: string;
  target_name?: string;
}

export interface UpdateFeedbackRequest {
  status?: FeedbackStatus;
  admin_notes?: string;
  assigned_to?: string;
}

export interface FeedbackResponse {
  success: boolean;
  data?: UserFeedback | UserFeedback[];
  error?: string;
  message?: string;
} 