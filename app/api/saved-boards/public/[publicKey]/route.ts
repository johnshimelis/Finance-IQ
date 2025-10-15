import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { getDemoFinancialData } from "@/app/lib/demoData";

console.log("📁 PUBLIC BOARD API ROUTE MODULE LOADED!");

// Test endpoint to verify the route is working
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ publicKey: string }> }
) {
  console.log("🚀 PUBLIC BOARD API ROUTE HIT!");
  console.log("📍 URL:", request.url);
  console.log("📍 Method:", request.method);
  console.log("📍 Params:", params);

  // Simple test response to verify the route is working
  const resolvedParams = await params;
  if (resolvedParams.publicKey === "test") {
    console.log("🧪 Test endpoint hit!");
    return NextResponse.json({
      success: true,
      message: "Test endpoint working!",
      params: resolvedParams,
      url: request.url,
    });
  }

  // Debug endpoint to see all boards
  if (resolvedParams.publicKey === "debug") {
    console.log("🐛 Debug endpoint hit!");
    try {
      const supabase = await createClient();
      const { data: allBoards, error: allBoardsError } = await supabase
        .from("saved_boards")
        .select("*")
        .limit(10);

      return NextResponse.json({
        success: true,
        message: "Debug endpoint working!",
        allBoards: allBoards || [],
        allBoardsError: allBoardsError?.message || null,
        params: resolvedParams,
        url: request.url,
      });
    } catch (error) {
      return NextResponse.json({
        success: false,
        message: "Debug endpoint error",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  try {
    const supabase = await createClient();
    const resolvedParams = await params;
    const { publicKey } = resolvedParams;
    const { searchParams } = new URL(request.url);
    const isPublic = searchParams.get("isPublic") === "true";
    const baseUrl = searchParams.get("baseUrl");
    console.log("HERE");
    console.log("🔑 Public Key:", publicKey);
    console.log("🌐 Is Public:", isPublic);
    console.log("🌐 Base URL:", baseUrl);

    console.log(
      "[API /api/saved-boards/public/[publicKey]][GET] publicKey =",
      publicKey,
      "isPublic =",
      isPublic
    );

    if (!publicKey) {
      console.log("❌ No public key provided");
      return NextResponse.json(
        {
          success: false,
          error: "Public key is required",
        },
        { status: 400 }
      );
    }

    console.log("🔍 Searching for board with public_key:", publicKey);

    // First, let's check if the board exists at all (without the is_public filter)
    const { data: allBoards, error: allBoardsError } = await supabase
      .from("saved_boards")
      .select("*")
      .eq("public_key", publicKey);

    console.log("🔍 All boards with this public_key:", {
      allBoards,
      allBoardsError,
    });

    // Get the public board
    const { data: board, error } = await supabase
      .from("saved_boards")
      .select("*")
      .eq("public_key", publicKey)
      .eq("is_public", true)
      .single();

    console.log("📊 Supabase query result:", { board, error });
    console.log(
      "🔍 Query filters: public_key =",
      publicKey,
      "is_public = true"
    );

    if (error) {
      if (error.code === "PGRST116") {
        console.error(
          "[API /api/saved-boards/public/[publicKey]][GET] board not found:",
          publicKey
        );
        return NextResponse.json(
          {
            success: false,
            error: "Board not found or not publicly accessible",
          },
          { status: 404 }
        );
      }
      console.error(
        "[API /api/saved-boards/public/[publicKey]][GET] error fetching board:",
        error.message
      );
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch board",
        },
        { status: 500 }
      );
    }

    if (!board) {
      console.error(
        "[API /api/saved-boards/public/[publicKey]][GET] board not found:",
        publicKey
      );
      return NextResponse.json(
        {
          success: false,
          error: "Board not found or not publicly accessible",
        },
        { status: 404 }
      );
    }

    console.log(
      "[API /api/saved-boards/public/[publicKey]][GET] found board id =",
      board.id,
      "user_id =",
      board.user_id
    );

    // Get the board owner's information
    let ownerInfo = null;
    try {
      // Use the same approach as the user API - query userdata table
      const { data: profileData, error: profileError } = await supabase
        .from("userdata")
        .select("first_name, last_name, company_name, email")
        .eq("id", board.user_id)
        .single();

      if (profileData && !profileError) {
        const fullName = `${profileData.first_name || ""} ${
          profileData.last_name || ""
        }`.trim();
        ownerInfo = {
          name: fullName || profileData.email || "Unknown User",
          email: profileData.email || "No email available",
        };
        console.log("👤 Owner info fetched from userdata:", ownerInfo);
      } else {
        console.log("⚠️ Could not fetch from userdata:", profileError?.message);
        ownerInfo = {
          name: "Dashboard Owner",
          email: "Owner information unavailable",
        };
      }
    } catch (error) {
      console.error("❌ Error fetching owner info:", error);
      ownerInfo = {
        name: "Dashboard Owner",
        email: "Owner information unavailable",
      };
    }

    // Get the board owner's financial data for the period specified in the board
    let financialData = {};
    let accountsData = null;
    let financialDataRecord = null; // Store the complete financial_data table record

    if (board.instance_id && board.instance_id !== "demo-instance") {
      try {
        // Use the baseUrl passed from frontend, with fallbacks
        const fetchBaseUrl = baseUrl;
        //  || process.env.VERCEL_URL
        //   ? `https://${process.env.VERCEL_URL}`
        //   : process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

        console.log("Using base URL for financial data fetch:", fetchBaseUrl);

        // Fetch financial data for the board owner using the public endpoint
        const response = await fetch(
          `${fetchBaseUrl}/api/financial-data/public?userId=${board.user_id}&instanceId=${board.instance_id}&boardId=${board.id}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
            },
          }
        );

        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data) {
            financialData = result.data.financial_data || {};
            accountsData = result.data.accounts || null;
            // Store the complete financial_data table record for time frame info
            financialDataRecord = {
              start_date: result.data.start_date,
              end_date: result.data.end_date,
              date_range: result.data.date_range,
              last_updated: result.data.last_updated,
            };

            console.log("🔍 Public Board API - Time frame data extracted:");
            console.log("financialDataRecord:", financialDataRecord);
            console.log(
              "[API /api/saved-boards/public/[publicKey]][GET] fetched financial data for user =",
              board.user_id,
              "periods =",
              Object.keys(financialData).length
            );
          }
        } else {
          console.error(
            "[API /api/saved-boards/public/[publicKey]][GET] financial data API error:",
            response.status,
            response.statusText
          );
        }
      } catch (error) {
        console.error(
          "[API /api/saved-boards/public/[publicKey]][GET] error fetching financial data:",
          error
        );
        // Continue with empty financial data if fetch fails
      }
    } else if (board.instance_id === "demo-instance") {
      // Handle demo instance data
      try {
        const demoData = getDemoFinancialData(board.user_id);
        financialData = demoData.financial_data || {};
        accountsData = demoData.accounts || null;
        // Store demo data time frame info
        financialDataRecord = {
          start_date: demoData.start_date,
          end_date: demoData.end_date,
          date_range: demoData.date_range,
          last_updated: demoData.last_updated,
        };

        console.log("🔍 Public Board API - Demo time frame data:");
        console.log("financialDataRecord:", financialDataRecord);
        console.log(
          "[API /api/saved-boards/public/[publicKey]][GET] using demo data for user =",
          board.user_id
        );
      } catch (error) {
        console.error(
          "[API /api/saved-boards/public/[publicKey]][GET] error getting demo data:",
          error
        );
      }
    } else {
      console.log(
        "[API /api/saved-boards/public/[publicKey]][GET] skipping financial data fetch for missing instance_id"
      );
    }

    console.log("✅ Returning board data successfully");
    console.log("🔍 Final board data being returned:");
    console.log("financial_data_metadata:", financialDataRecord);

    // Return the board data with financial data and owner info
    return NextResponse.json({
      success: true,
      data: {
        board: {
          ...board,
          financial_data: financialData,
          accounts: accountsData,
          // Include time frame information from financial_data table
          financial_data_metadata: financialDataRecord,
          // Include owner information for public boards
          owner_info: ownerInfo,
        },
      },
    });
  } catch (error: any) {
    console.error(
      "[API /api/saved-boards/public/[publicKey]][GET] fatal error:",
      error
    );
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Internal server error",
      },
      { status: 500 }
    );
  }
}
