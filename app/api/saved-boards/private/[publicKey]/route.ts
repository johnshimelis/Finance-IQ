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


    // For public boards (isPublic === "true"), no authentication required
    const { data: board, error } = await supabase
      .from("saved_boards")
      .select("*")
      .eq("id", publicKey)
    //   .eq("is_public", true)
      .single();

      console.log("boardFetched",board)

    if (error) {
      if (error.code === "PGRST116") {
        return NextResponse.json(
          {
            success: false,
            error: "Board not found or not publicly accessible",
          },
          { status: 404 }
        );
      }
      console.error(
        "[API /api/saved-boards/private][GET] error fetching board:",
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
      return NextResponse.json(
        {
          success: false,
          error: "Board not found or not publicly accessible",
        },
        { status: 404 }
      );
    }


    let financialData = {};
    let accountsData = null;

    if (board.instance_id && board.instance_id !== "demo-instance") {
      try {
        // Use the baseUrl passed from frontend, with fallbacks
        const fetchBaseUrl = baseUrl ;
        // | process.env.VERCEL_URL 
        //   ? `https://${process.env.VERCEL_URL}`
        //   : process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
        
        console.log("Using base URL for financial data fetch:", fetchBaseUrl);
        
        // Fetch financial data for the board owner using the public endpoint
        const response = await fetch(
          `${fetchBaseUrl}/api/financial-data/public?userId=${board.user_id}&instanceId=${
            board.instance_id
          }&boardId=${board.id}`,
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

    console.log("✅ Returning board data successfully");


    

    return NextResponse.json({
        success: true,
        data: {
          board: {
            ...board,
            financial_data: financialData,
            accounts: accountsData,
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