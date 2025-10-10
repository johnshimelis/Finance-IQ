import { createClient } from "@/utils/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getDemoData, isDemoInstance } from "@/app/lib/demoDataRegistry";

export type SavedReport = {
  id?: string;
  user_id: string;
  report_name: string;
  description?: string;
  template_id?: string;
  category: string;
  report_config: any;
  blocks: any[];
  period_config: any;
  is_public?: boolean;
  public_key?: string;
  is_template?: boolean;
  thumbnail_url?: string;
  tags?: string[];
  estimated_time: string;
  color?: string;
  created_at?: string;
  updated_at?: string;
  last_accessed_at?: string;
  user_permission?: {
    role: "owner" | "editor" | "viewer";
    can_share: boolean;
    can_download: boolean;
    can_manage_settings: boolean;
  };
  is_shared?: boolean;
};

// GET: Fetch saved reports for a user
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get("userId");
    const instanceId = searchParams.get("instanceId");

    console.log("[API /api/saved-reports][GET] userId =", userId);

    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    // Handle demo instance for reports
    if (isDemoInstance(instanceId)) {
      const demoReports = getDemoData("reports", userId);

      // Add permission data for all demo reports
      const reportsWithPermissions = demoReports.map((report: any) => ({
        ...report,
        user_permission: {
          role: "owner" as const,
          can_share: true,
          can_download: true,
          can_manage_settings: true,
        },
        is_shared: false,
      }));

      return NextResponse.json({
        success: true,
        data: reportsWithPermissions,
      });
    }

    // Authenticate the request
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    // Ensure the user can only access their own data
    if (user.id !== userId) {
      return NextResponse.json(
        { error: "Unauthorized to access this data" },
        { status: 403 }
      );
    }

    // Fetch user's own saved reports
    const { data: ownReports, error: ownReportsError } = await supabase
      .from("saved_reports")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false });

    if (ownReportsError) {
      console.error(
        "[API /api/saved-reports][GET] error fetching own reports:",
        ownReportsError.message
      );
      return NextResponse.json(
        {
          success: false,
          error: ownReportsError.message,
        },
        { status: 500 }
      );
    }

    // Fetch reports where user has permissions (invited to)

    // Step 1: Filter report_permissions by grantee_email
    const { data: permissions, error: permissionsError } = await supabase
      .from("report_permissions")
      .select("*")
      .eq("grantee_email", user.email);

    // Step 2: If we have permissions, fetch the actual reports from saved_reports
    let processedSharedReports: any[] = [];
    if (permissions && !permissionsError && permissions.length > 0) {
      const reportIds = permissions.map((p) => p.report_id);
      const { data: sharedReportsData, error: sharedReportsError } =
        await supabase
          .from("saved_reports")
          .select("*")
          .in("id", reportIds)
          .order("updated_at", { ascending: false });

      if (sharedReportsError) {
        console.error(
          "[API /api/saved-reports][GET] error fetching shared reports data:",
          sharedReportsError.message
        );
      } else if (sharedReportsData) {
        // Create a map of permissions by report ID for quick lookup
        const permissionsMap = new Map();
        permissions.forEach(
          (perm: {
            report_id: string;
            role?: string;
            can_share?: boolean;
            can_download?: boolean;
            can_manage_settings?: boolean;
          }) => {
            permissionsMap.set(perm.report_id, perm);
          }
        );

        // Process shared reports with their permissions
        processedSharedReports = sharedReportsData.map((report) => {
          const permission = permissionsMap.get(report.id);
          return {
            ...report,
            user_permission: {
              role: permission?.role || "viewer",
              can_share: permission?.can_share || false,
              can_download: permission?.can_download || false,
              can_manage_settings: permission?.can_manage_settings || false,
            },
            is_shared: true, // Flag to indicate this is a shared report
          };
        });
      }
    }

    // Combine own reports and shared reports
    const allReports = [
      ...(ownReports || []).map((report) => ({
        ...report,
        user_permission: {
          role: "owner",
          can_share: true,
          can_download: true,
          can_manage_settings: true,
        },
        is_shared: false,
      })),
      ...processedSharedReports,
    ];

    // Sort by updated_at (most recent first)
    allReports.sort((a, b) => {
      const dateA = new Date(a.updated_at || a.created_at || 0);
      const dateB = new Date(b.updated_at || b.created_at || 0);
      return dateB.getTime() - dateA.getTime();
    });

    return NextResponse.json({
      success: true,
      data: allReports,
    });
  } catch (error: any) {
    console.error("[API /api/saved-reports][GET] fatal error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Internal server error",
      },
      { status: 500 }
    );
  }
}

// POST: Create a new saved report
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      report_name,
      description,
      template_id,
      category,
      report_config,
      blocks,
      period_config,
      is_public = false,
      is_template = false,
      thumbnail_url,
      tags = [],
      estimated_time = "5-10 minutes",
      color,
    } = body;

    console.log("[API /api/saved-reports][POST] incoming payload summary =", {
      report_name,
      category,
      blocksCount: Array.isArray(blocks) ? blocks.length : 0,
      hasHeader: !!report_config?.header,
    });

    // Validate required fields
    if (!report_name || !blocks || !period_config) {
      return NextResponse.json(
        { error: "Report name, blocks, and period config are required" },
        { status: 400 }
      );
    }

    // Authenticate the request
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    console.log("[API /api/saved-reports][POST] auth user =", user.id);

    // Prepare insert data with proper public_key handling
    const insertData: any = {
      user_id: user.id,
      report_name,
      description,
      template_id,
      category: category || "custom",
      report_config: report_config || {},
      blocks,
      period_config,
      is_public,
      is_template,
      thumbnail_url,
      tags,
      estimated_time,
      color,
    };

    // Add public_key if making the report public
    if (is_public) {
      insertData.public_key = randomUUID();
    }

    // Create the saved report
    const { data: savedReport, error } = await supabase
      .from("saved_reports")
      .insert(insertData)
      .select()
      .single();

    if (error) {
      console.error("[API /api/saved-reports][POST] error:", error.message);
      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 500 }
      );
    }

    console.log("[API /api/saved-reports][POST] created id =", savedReport?.id);

    return NextResponse.json({
      success: true,
      data: savedReport,
    });
  } catch (error: any) {
    console.error("[API /api/saved-reports][POST] fatal error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Internal server error",
      },
      { status: 500 }
    );
  }
}

// PUT: Update an existing saved report
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, ...updateData } = body;

    console.log(
      "[API /api/saved-reports][PUT] id =",
      id,
      "update keys =",
      Object.keys(updateData)
    );

    if (!id) {
      return NextResponse.json(
        { error: "Report ID is required for updates" },
        { status: 400 }
      );
    }

    // Authenticate the request
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    console.log("[API /api/saved-reports][PUT] auth user =", user.id);

    // Handle public_key generation when making a report public
    if (updateData.is_public && !updateData.public_key) {
      updateData.public_key = randomUUID();
    }

    // Remove public_key when making a report private
    if (updateData.is_public === false) {
      updateData.public_key = null;
    }

    // Update the saved report (RLS will ensure user can only update their own reports)
    const { data: updatedReport, error } = await supabase
      .from("saved_reports")
      .update(updateData)
      .eq("id", id)
      .eq("user_id", user.id) // Extra safety check
      .select()
      .single();

    if (error) {
      console.error("[API /api/saved-reports][PUT] error:", error.message);
      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 500 }
      );
    }

    if (!updatedReport) {
      return NextResponse.json(
        { error: "Report not found or access denied" },
        { status: 404 }
      );
    }

    console.log("[API /api/saved-reports][PUT] updated id =", updatedReport.id);

    return NextResponse.json({
      success: true,
      data: updatedReport,
    });
  } catch (error: any) {
    console.error("[API /api/saved-reports][PUT] fatal error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Internal server error",
      },
      { status: 500 }
    );
  }
}

// DELETE: Delete a saved report
export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const reportId = searchParams.get("id");

    console.log("[API /api/saved-reports][DELETE] id =", reportId);

    if (!reportId) {
      return NextResponse.json(
        { error: "Report ID is required" },
        { status: 400 }
      );
    }

    // Authenticate the request
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    console.log("[API /api/saved-reports][DELETE] auth user =", user.id);

    // Delete the saved report (RLS will ensure user can only delete their own reports)
    const { error } = await supabase
      .from("saved_reports")
      .delete()
      .eq("id", reportId)
      .eq("user_id", user.id); // Extra safety check

    if (error) {
      console.error("[API /api/saved-reports][DELETE] error:", error.message);
      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 500 }
      );
    }

    console.log("[API /api/saved-reports][DELETE] deleted id =", reportId);

    return NextResponse.json({
      success: true,
      message: "Report deleted successfully",
    });
  } catch (error: any) {
    console.error("[API /api/saved-reports][DELETE] fatal error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Internal server error",
      },
      { status: 500 }
    );
  }
}
