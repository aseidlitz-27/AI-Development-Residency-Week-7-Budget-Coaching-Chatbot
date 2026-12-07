import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Landing: send signed-in users to the coach, everyone else to login. */
export default async function Home() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  redirect(user ? "/chat" : "/login");
}
