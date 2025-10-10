import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { getTableData } from "@/app/lib/actions/tables-data";
import { getDemoData, isDemoInstance } from "@/app/lib/demoDataRegistry";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const instanceId = searchParams.get("instanceId");
    const dataType = searchParams.get("dataType") as
      | "accounts"
      | "classes"
      | "departments"
      | "locations"
      | "subsidiaries";

    if (!instanceId) {
      return NextResponse.json(
        { success: false, error: "Instance ID is required" },
        { status: 400 }
      );
    }

    if (!dataType) {
      return NextResponse.json(
        { success: false, error: "Data type is required" },
        { status: 400 }
      );
    }

    // Handle demo instance
    if (isDemoInstance(instanceId)) {
      const demoData = getDemoData(dataType);
      return NextResponse.json({
        success: true,
        data: demoData,
        lastSyncedAt: new Date().toISOString(),
        message: `Demo ${dataType} data fetched successfully`,
        source: "demo",
      });
    }

    // Get current user
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "User authentication required" },
        { status: 401 }
      );
    }

    // Verify user has access to this instance
    const { data: instance, error: instanceError } = await supabase
      .from("user_netsuite_tokens")
      .select("id, netsuite_company")
      .eq("id", instanceId)
      .eq("user_id", user.id)
      .single();

    if (instanceError || !instance) {
      return NextResponse.json(
        { success: false, error: "Instance not found or access denied" },
        { status: 403 }
      );
    }

    // Fetch the specific table data
    const result = await getTableData(instanceId, dataType);

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: result.data,
      lastSyncedAt: result.lastSyncedAt,
      message: `${dataType} data fetched successfully`,
    });
  } catch (error) {
    console.error("Error fetching tables data:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to fetch tables data",
      },
      { status: 500 }
    );
  }
}
