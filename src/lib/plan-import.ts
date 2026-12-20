import { supabase } from "@/integrations/supabase/client";
import { planDocumentSchema, type PlanDocument } from "@/lib/plan-transfer";

export async function importPlan(document: PlanDocument): Promise<string> {
  const validated = planDocumentSchema.parse(document);
  const { data, error } = await supabase.rpc("import_training_plan", { document: validated });
  if (error) throw new Error(error.message);
  if (!data) throw new Error("The plan could not be imported.");
  return data;
}