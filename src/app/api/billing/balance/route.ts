import { billingErrorResponse } from "@/lib/billing/errors";
import { getWallet } from "@/lib/billing/credits";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return billingErrorResponse("AUTH_REQUIRED", 401, "Sign-in is unavailable.");
  }
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return billingErrorResponse("AUTH_REQUIRED", 401, "Please sign in.");
  }

  const wallet = await getWallet(user.id);

  return Response.json(wallet, { headers: { "Cache-Control": "private, no-store" } });
}
