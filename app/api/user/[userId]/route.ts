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

    // Try to get user info from auth.users table first
    const { data: authUser, error: authUserError } =
      await supabase.auth.admin.getUserById(userId);

    if (authUserError) {
      console.error("Error fetching auth user:", authUserError);
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (!authUser.user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Try to get additional profile data from userdata table
    const { data: profileData, error: profileError } = await supabase
      .from("userdata")
      .select("first_name, last_name, company_name")
      .eq("id", userId)
      .single();

    // Combine auth data with profile data
    const userData = {
      id: authUser.user.id,
      email: authUser.user.email,
      name: profileData
        ? `${profileData.first_name || ""} ${
            profileData.last_name || ""
          }`.trim() || authUser.user.email
        : authUser.user.email,
      first_name: profileData?.first_name || "",
      last_name: profileData?.last_name || "",
      company_name: profileData?.company_name || "",
      created_at: authUser.user.created_at,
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
