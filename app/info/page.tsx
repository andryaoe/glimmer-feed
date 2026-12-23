import { getServerSupabase } from "@/lib/supabase-server";
import InfoClient from "@/components/InfoClient";
import type { RejectedLog } from "@/types/story";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function InfoPage() {
  const supabase = getServerSupabase();
  const { data } = await supabase
    .from("rejected_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(30);

  return <InfoClient logs={(data as RejectedLog[]) || []} />;
}
