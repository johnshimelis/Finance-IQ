import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function GET() {
  try {
    // Create Supabase client
    const supabase = await createClient();

    // Get all saved reports with their public status
    let { data: reports, error } = await supabase
      .from("saved_reports")
      .select("id, report_name, is_public, created_at")
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) {
      console.error("Error fetching reports:", error);
      return NextResponse.json(
        { error: "Failed to fetch reports", details: error },
        { status: 500 }
      );
    }

    // Count public vs private reports
    const publicReports = reports?.filter((r) => r.is_public) || [];
    const privateReports = reports?.filter((r) => !r.is_public) || [];

    return NextResponse.json({
      success: true,
      data: {
        totalReports: reports?.length || 0,
        publicReports: publicReports.length,
        privateReports: privateReports.length,
        reports: reports,
        publicReportsList: publicReports,
      },
    });
  } catch (error) {
    console.error("Error in debug endpoint:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
