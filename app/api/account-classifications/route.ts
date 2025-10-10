import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getDemoData, isDemoInstance } from "@/app/lib/demoDataRegistry";

// Default classification data
const defaultClassifications = [
  { Name: "Income", NetSuiteType: "Income", Default: "*" },
  {
    Name: "Cost of Goods Sold",
    NetSuiteType: "Cost of Goods Sold",
    Default: "*",
  },
  { Name: "COGS Depreciation", NetSuiteType: "Cost of Goods Sold" },
  { Name: "Operating Expenses", NetSuiteType: "Expense", Default: "*" },
  { Name: "General Depreciation", NetSuiteType: "Expense" },
  { Name: "Amortisation", NetSuiteType: "Expense" },
  { Name: "Interest Income", NetSuiteType: "Other Income" },
  { Name: "Other Income", NetSuiteType: "Other Income", Default: "*" },
  { Name: "Interest Expenses", NetSuiteType: "Other Expense" },
  { Name: "Tax Expenses", NetSuiteType: "Other Expense" },
  { Name: "Other Expenses", NetSuiteType: "Other Expense", Default: "*" },
  { Name: "Cash & Equivalents", NetSuiteType: "Bank", Default: "*" },
  {
    Name: "Accounts Receivable",
    NetSuiteType: "Accounts Receivable",
    Default: "*",
  },
  { Name: "Inventory", NetSuiteType: "Other Current Asset", Default: "*" },
  { Name: "Work in Progress", NetSuiteType: "Other Current Asset" },
  { Name: "Fixed Assets", NetSuiteType: "Fixed Asset", Default: "*" },
  { Name: "Other Non-Current Assets", NetSuiteType: "Other Asset" },
  { Name: "Credit Card", NetSuiteType: "Credit Card", Default: "*" },
  { Name: "Accounts Payable", NetSuiteType: "Accounts Payable", Default: "*" },
  { Name: "Short Term Debt", NetSuiteType: "Short Term Debt", Default: "*" },
  { Name: "Tax Liability", NetSuiteType: "Tax Liability", Default: "*" },
  { Name: "Deferred Revenue", NetSuiteType: "Deferred Revenue", Default: "*" },
  {
    Name: "Other Current Liabilities",
    NetSuiteType: "Other Current Liabilities",
    Default: "*",
  },
  { Name: "Long Term Debt", NetSuiteType: "Long Term Debt", Default: "*" },
  { Name: "Deferred Taxes", NetSuiteType: "Deferred Taxes" },
  {
    Name: "Other Non-Current Liabilities",
    NetSuiteType: "Other Non-Current Liabilities",
  },
  { Name: "Other Equity", NetSuiteType: "Equity", Default: "*" },
  { Name: "Dividends", NetSuiteType: "Equity" },
  { Name: "Retained Earnings", NetSuiteType: "Equity" },
  { Name: "Net Income", NetSuiteType: "Equity" },
];

export async function GET(request: Request) {
  try {
    // Check if this is a demo instance request
    const url = new URL(request.url);
    const instanceId = url.searchParams.get("instanceId");

    if (isDemoInstance(instanceId)) {
      const demoClassifications = getDemoData("classifications");
      return NextResponse.json(demoClassifications);
    }

    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );

    // Get the current user
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(defaultClassifications);
    }

    // Get user's classification record
    const { data: userData, error } = await supabase
      .from("account_classifications")
      .select("mappings")
      .eq("user_id", user.id)
      .single();

    if (error || !userData) {
      return NextResponse.json(defaultClassifications);
    }

    // Merge defaults with user mappings
    const mergedClassifications = defaultClassifications.map((item) => ({
      ...item,
      currentName: userData.mappings?.[item.NetSuiteType] || item.Name,
    }));

    return NextResponse.json(mergedClassifications);
  } catch (error) {
    return NextResponse.json(defaultClassifications);
  }
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );

    // Get the current user
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const classifications = await request.json();

    // Convert classifications to a single mappings object
    const mappings = classifications.reduce(
      (acc: Record<string, string>, item: any) => {
        if (item.currentName && item.currentName !== item.Name) {
          acc[item.NetSuiteType] = item.currentName;
        }
        return acc;
      },
      {}
    );

    // Upsert the single record
    const { error } = await supabase.from("account_classifications").upsert({
      user_id: user.id,
      mappings,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      return NextResponse.json(
        { error: "Failed to save mappings" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
