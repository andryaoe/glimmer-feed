import { supabase } from "@/lib/supabase";
import InfoClient from "@/components/InfoClient";
import type { RejectedLog } from "@/types/story";

export const dynamic = "force-dynamic";

export default async function InfoPage() {
  const { data } = await supabase
    .from("rejected_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(20);

  return <InfoClient logs={(data as RejectedLog[]) || []} />;
}
