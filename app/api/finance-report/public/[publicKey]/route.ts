import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { createClient as createDirectClient } from "@supabase/supabase-js";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ publicKey: string }> }
) {
  const { publicKey } = await params
  // const isPublic = request.nextUrl.searchParams.get('isPublic') === 'true' // <-- read from query string
  try {
    // --- sanitize path param ---
    const raw = publicKey ?? "";
    const isPublic = request.nextUrl.searchParams.get("isPublic") === "true";

    // remove quotes/whitespace and decode %27, etc.
    const cleanId = decodeURIComponent(raw)
      .replace(/['"\s]/g, "")
      .trim();

    // optional: UUID sanity check
    if (!/^[0-9a-f-]{36}$/i.test(cleanId)) {
      console.warn("[GET public report] Invalid id/publicKey:", raw);
      return NextResponse.json(
        { success: false, error: "Invalid id" },
        { status: 400 }
      );
    }

    // Ensure UUID is in proper format (lowercase, no extra spaces)
    const normalizedId = cleanId.toLowerCase().trim();
    console.log("Normalized ID:", normalizedId);

    if (!raw) {
      return NextResponse.json(
        { error: "Public key is required" },
        { status: 400 }
      );
    }

    // Create a direct client for public access (bypasses authentication)
    const supabaseDirect = createDirectClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    // Also keep the server client for authenticated operations
    const supabase = await createClient();

    if (isPublic) {
      console.log("Looking for report with public key:", cleanId);

      // Fetch the specific report using the public key
      let { data: report, error } = await supabaseDirect
        .from("saved_reports")
        .select("*")
        .eq("public_key", normalizedId)
        .eq("is_public", true)
        .single();

      console.log("Report found:", report);
      console.log("Error:", error);

      // Return the report data without requiring authentication
      return NextResponse.json({
        success: true,
        data: {
          report,
          isPublic: true,
          accessType: "public",
        },
      });
    } else {
      console.log("Looking for report with public key:", cleanId);
      console.log("isPublic:", isPublic);
      console.log("Raw publicKey:", publicKey);
      console.log("Clean ID:", cleanId);
      console.log("Clean ID type:", typeof cleanId);
      console.log("Clean ID length:", cleanId.length);

      // Test query to see if table is accessible
      const { data: testData, error: testError } = await supabaseDirect
        .from("saved_reports")
        .select("id, report_name")
        .limit(1);
      
      console.log("Test query result:", { data: testData, error: testError });
      console.log("Table accessible:", !testError);

      let { data: report, error } = await supabaseDirect
        .from("saved_reports")
        .select("*")
        .eq("id", normalizedId)
        .single();

      console.log("Report found:", report);
      console.log("Supabase error:", error);
      console.log("Supabase query result:", { data: report, error });

      // Check if report exists
      if (error) {
        console.log("Error fetching report:", error.message, error.code);
        if (error.code === 'PGRST116') {
          return NextResponse.json(
            { success: false, error: "Report not found" },
            { status: 404 }
          );
        }
        return NextResponse.json(
          { success: false, error: "Failed to fetch report" },
          { status: 500 }
        );
      }

      if (!report) {
        console.log("Report not found in database");
        return NextResponse.json(
          { success: false, error: "Report not found" },
          { status: 404 }
        );
      }

      // Return the report data without requiring authentication
      return NextResponse.json({
        success: true,
        data: {
          report,
          isPublic: false,
          accessType: "private",
        },
      });
    }
  } catch (error) {
    console.error("Error fetching public report:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
