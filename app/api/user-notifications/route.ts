import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { z } from "zod";
import { getDemoData, isDemoInstance } from "@/app/lib/demoDataRegistry";

// Validation schemas
const GetNotificationsSchema = z.object({
  limit: z.coerce.number().min(1).max(100).default(50),
  offset: z.coerce.number().min(0).default(0),
  category: z.string().optional(),
  unread_only: z.coerce.boolean().default(false),
});

const UpdateNotificationSchema = z.object({
  notification_id: z.string().uuid(),
  action: z.enum(["mark_read", "mark_unread", "delete"]),
});

const CreateNotificationSchema = z.object({
  user_id: z.string().uuid(),
  type: z.enum(["info", "success", "warning", "error"]),
  title: z.string().min(1).max(255),
  message: z.string().min(1),
  category: z.string().optional().default("general"),
  source: z.string().optional().default("system"),
  action_url: z.string().url().optional(),
  action_label: z.string().max(100).optional(),
  metadata: z.record(z.any()).optional().default({}),
  expires_at: z.string().datetime().optional(),
});

// GET: Fetch user's notifications
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Get current user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    console.log("Auth check:", { user: user?.id, authError });

    if (authError || !user) {
      console.error("Authentication failed:", authError);
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if this is a demo instance request
    const { searchParams } = new URL(request.url);
    const instanceId = searchParams.get("instanceId");

    if (isDemoInstance(instanceId)) {
      const demoNotifications = getDemoData("notifications", user.id);

      // Apply filters to demo data
      let filteredNotifications = demoNotifications;

      const category = searchParams.get("category");
      if (category) {
        filteredNotifications = filteredNotifications.filter(
          (n) => n.category === category
        );
      }

      const unreadOnly = searchParams.get("unread_only") === "true";
      if (unreadOnly) {
        filteredNotifications = filteredNotifications.filter((n) => !n.read);
      }

      // Apply pagination
      const limit = parseInt(searchParams.get("limit") || "50");
      const offset = parseInt(searchParams.get("offset") || "0");
      const paginatedNotifications = filteredNotifications.slice(
        offset,
        offset + limit
      );

      return NextResponse.json({
        notifications: paginatedNotifications,
        pagination: {
          total: filteredNotifications.length,
          limit,
          offset,
          has_more: filteredNotifications.length > offset + limit,
        },
      });
    }

    // Parse query parameters
    const queryParams = {
      limit: searchParams.get("limit") || "50",
      offset: searchParams.get("offset") || "0",
      category: searchParams.get("category") || undefined,
      unread_only: searchParams.get("unread_only") || "false",
    };

    console.log("Query params:", queryParams);

    let validatedParams;
    try {
      validatedParams = GetNotificationsSchema.parse(queryParams);
      console.log("Validated params:", validatedParams);
    } catch (validationError) {
      console.error("Validation error:", validationError);
      return NextResponse.json(
        {
          error: "Invalid query parameters",
          details:
            validationError instanceof z.ZodError
              ? validationError.errors
              : validationError,
        },
        { status: 400 }
      );
    }

    // Build query
    let query = supabase
      .from("user_notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .range(
        validatedParams.offset,
        validatedParams.offset + validatedParams.limit - 1
      );

    // Apply filters
    if (validatedParams.category) {
      query = query.eq("category", validatedParams.category);
    }

    if (validatedParams.unread_only) {
      query = query.eq("read", false);
    }

    // Filter out expired notifications
    query = query.or("expires_at.is.null,expires_at.gt.now()");

    const { data: notifications, error: fetchError } = await query;

    if (fetchError) {
      console.error("Error fetching notifications:", fetchError);
      console.error("Error details:", {
        code: fetchError.code,
        message: fetchError.message,
        details: fetchError.details,
        hint: fetchError.hint,
      });

      // Check if table doesn't exist
      if (fetchError.code === "42P01") {
        return NextResponse.json(
          {
            error:
              "Database table not found. Please run the migration script first.",
            details:
              "The user_notifications table does not exist. Run create_user_notifications_table.sql",
          },
          { status: 500 }
        );
      }

      return NextResponse.json(
        { error: "Failed to fetch notifications", details: fetchError.message },
        { status: 500 }
      );
    }

    // Get total count for pagination
    let countQuery = supabase
      .from("user_notifications")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id);

    if (validatedParams.category) {
      countQuery = countQuery.eq("category", validatedParams.category);
    }

    if (validatedParams.unread_only) {
      countQuery = countQuery.eq("read", false);
    }

    countQuery = countQuery.or("expires_at.is.null,expires_at.gt.now()");

    const { count, error: countError } = await countQuery;

    if (countError) {
      console.error("Error counting notifications:", countError);
    }

    return NextResponse.json({
      notifications: notifications || [],
      pagination: {
        total: count || 0,
        limit: validatedParams.limit,
        offset: validatedParams.offset,
        has_more: (count || 0) > validatedParams.offset + validatedParams.limit,
      },
    });
  } catch (error) {
    console.error("Error in GET /api/user-notifications:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Invalid query parameters",
          details: error.errors,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PUT: Update notification (mark as read/unread, delete)
export async function PUT(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Get current user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = UpdateNotificationSchema.parse(body);

    let result;
    let error;

    switch (validatedData.action) {
      case "mark_read":
        ({ data: result, error } = await supabase
          .from("user_notifications")
          .update({ read: true })
          .eq("id", validatedData.notification_id)
          .eq("user_id", user.id)
          .select()
          .single());
        break;

      case "mark_unread":
        ({ data: result, error } = await supabase
          .from("user_notifications")
          .update({ read: false })
          .eq("id", validatedData.notification_id)
          .eq("user_id", user.id)
          .select()
          .single());
        break;

      case "delete":
        ({ data: result, error } = await supabase
          .from("user_notifications")
          .delete()
          .eq("id", validatedData.notification_id)
          .eq("user_id", user.id)
          .select()
          .single());
        break;

      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    if (error) {
      console.error("Error updating notification:", error);
      return NextResponse.json(
        { error: "Failed to update notification" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      notification: result,
    });
  } catch (error) {
    console.error("Error in PUT /api/user-notifications:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Invalid request data",
          details: error.errors,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST: Create notification (for system use)
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Check if this is a system call (internal API call)
    const isSystemCall = request.headers.get("x-system-call") === "true";

    if (!isSystemCall) {
      // For regular calls, authenticate the current user
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError || !user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    const body = await request.json();
    const validatedData = CreateNotificationSchema.parse(body);

    console.log(
      "🔔 USER NOTIFICATIONS API - Creating notification for user:",
      validatedData.user_id
    );
    console.log("🔔 USER NOTIFICATIONS API - Is system call:", isSystemCall);
    console.log("🔔 USER NOTIFICATIONS API - Notification data:", {
      type: validatedData.type,
      title: validatedData.title,
      message: validatedData.message,
      category: validatedData.category,
      source: validatedData.source,
    });

    // Only allow creating notifications for the current user or if user is admin
    // For now, we'll allow creating notifications for any user (system use)
    const { data: notification, error: createError } = await supabase
      .from("user_notifications")
      .insert({
        user_id: validatedData.user_id,
        type: validatedData.type,
        title: validatedData.title,
        message: validatedData.message,
        category: validatedData.category,
        source: validatedData.source,
        action_url: validatedData.action_url,
        action_label: validatedData.action_label,
        metadata: validatedData.metadata,
        expires_at: validatedData.expires_at,
      })
      .select()
      .single();

    console.log("🔔 USER NOTIFICATIONS API - Notification creation result:", {
      notification,
      createError,
    });

    if (createError) {
      console.error(
        "🔔 USER NOTIFICATIONS API - Error creating notification:",
        createError
      );
      console.error("🔔 USER NOTIFICATIONS API - Error details:", {
        code: createError.code,
        message: createError.message,
        details: createError.details,
        hint: createError.hint,
      });
      return NextResponse.json(
        {
          error: "Failed to create notification",
          details: createError.message,
        },
        { status: 500 }
      );
    }

    console.log(
      "🔔 USER NOTIFICATIONS API - Notification created successfully:",
      notification?.id
    );

    return NextResponse.json({
      success: true,
      notification,
    });
  } catch (error) {
    console.error("Error in POST /api/user-notifications:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Invalid request data",
          details: error.errors,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
