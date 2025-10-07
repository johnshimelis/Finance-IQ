import { createClient } from "@/utils/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;

    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Get the current authenticated user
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

    // Try to get user info from userdata table first (no admin privileges needed)
    const { data: profileData, error: profileError } = await supabase
      .from("userdata")
      .select("first_name, last_name, company_name, email")
      .eq("id", userId)
      .single();

    if (profileError) {
      console.error("Error fetching user profile:", profileError);
      // Fallback: try to get basic info from auth.users using a different approach
      // For now, return a generic response
      return NextResponse.json({
        id: userId,
        email: "User information unavailable",
        name: "Dashboard Owner",
        first_name: "",
        last_name: "",
        company_name: "",
      });
    }

    // Combine profile data
    const userData = {
      id: userId,
      email: profileData.email || "No email available",
      name: profileData
        ? `${profileData.first_name || ""} ${
            profileData.last_name || ""
          }`.trim() ||
          profileData.email ||
          "Dashboard Owner"
        : "Dashboard Owner",
      first_name: profileData?.first_name || "",
      last_name: profileData?.last_name || "",
      company_name: profileData?.company_name || "",
    };

    return NextResponse.json(userData);
  } catch (error: any) {
    console.error("API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
