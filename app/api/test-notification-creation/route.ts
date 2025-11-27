import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Test creating a notification directly
    const { data: notification, error } = await supabase
      .from("user_notifications")
      .insert({
        user_id: "69b78bfe-69bf-4afb-9ef6-2738965b3b27", // Board owner ID
        type: "info",
        title: "Test Notification",
        message: "This is a test notification",
        category: "test",
        source: "test",
      })
      .select()
      .single();

    if (error) {
      console.error("Test notification creation error:", error);
      return NextResponse.json({
        success: false,
        error: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
      });
    }

    return NextResponse.json({
      success: true,
      notification,
    });
  } catch (error) {
    console.error("Test error:", error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}
