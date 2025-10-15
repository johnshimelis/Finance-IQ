import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { getDemoFinancialData } from "@/app/lib/demoData";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ publicKey: string }> }
) {
  try {
    const { publicKey } = await params;
    const searchParams = request.nextUrl.searchParams;
    const isPublic = searchParams.get("isPublic");
    const baseUrl = searchParams.get("baseUrl");

    console.log(
      "[API /api/saved-boards/private][GET] publicKey =",
      publicKey,
      "isPublic =",
      isPublic,
      "baseUrl =",
      baseUrl
    );

    if (!publicKey) {
      return NextResponse.json(
        { error: "Public key is required" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Get the current user for permission checking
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

    // First, check if the user has permission to access this board
    const { data: share, error: shareError } = await supabase
      .from("board_shares")
      .select("*")
      .eq("board_id", publicKey)
      .or(
        `shared_with_user_id.eq.${user.id},shared_with_email.eq.${user.email}`
      )
      .single();

    // If no share found, check if the user owns the board
    const { data: board, error } = await supabase
      .from("saved_boards")
      .select("*")
      .eq("id", publicKey)
      .single();

    console.log("boardFetched", board);
    console.log("shareFetched", share);

    // Check if user has access (either owns the board or has a share)
    const hasAccess = board?.user_id === user.id || share;

    if (!hasAccess) {
      return NextResponse.json(
        {
          success: false,
          error: "You don't have permission to access this board",
        },
        { status: 403 }
      );
    }

    if (error) {
      console.error(
        "[API /api/saved-boards/private][GET] error fetching board:",
        error.message
      );
      return NextResponse.json(
        {
          success: false,
          error: "Board not found",
        },
        { status: 404 }
      );
    }

    if (!board) {
      return NextResponse.json(
        {
          success: false,
          error: "Board not found",
        },
        { status: 404 }
      );
    }

    let financialData = {};
    let accountsData = null;

    if (board.instance_id && board.instance_id !== "demo-instance") {
      try {
        // Use the baseUrl passed from frontend, with fallbacks
        const fetchBaseUrl = baseUrl;
        // | process.env.VERCEL_URL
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

    console.log("✅ Returning board data successfully");

    return NextResponse.json({
      success: true,
      data: {
        board: {
          ...board,
          financial_data: financialData,
          accounts: accountsData,
          // Include owner information for private boards
          owner_info: ownerInfo,
        },
      },
    });
  } catch (error: any) {
    console.error("[API /api/saved-boards/private][GET] fatal error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Internal server error",
      },
      { status: 500 }
    );
  }
}
