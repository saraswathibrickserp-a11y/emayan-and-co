

import { supabase } from '../supabaseClient';

/**
 * Calculates the net outstanding advance for a worker.
 * Formula: Sum(All worker_advances) - Sum(All salary_records.advance_deducted)
 */
export async function fetchWorkerAdvanceBalance(worker_id: string): Promise<number> {
  if (!supabase) {
    console.warn("Supabase client not initialized. Cannot fetch worker advance balance.");
    return 0;
  }

  try {
    // 1. Get total advances issued
    const { data: advances, error: advErr } = await supabase
      .from('worker_advances')
      .select('amount')
      .eq('worker_id', worker_id);
      
    if (advErr) throw advErr;
    
    const totalAdvances = (advances || []).reduce((sum, a) => sum + Number(a.amount || 0), 0);

    // 2. Get total recovered via salary deductions
    const { data: salaries, error: salErr } = await supabase
      .from('salary_records')
      .select('advance_deducted')
      .eq('worker_id', worker_id);
      
    if (salErr) throw salErr;
    
    const totalRecovered = (salaries || []).reduce((sum, s) => sum + Number(s.advance_deducted || 0), 0);

    return totalAdvances - totalRecovered;
  } catch (err) {
    console.error("Balance fetch error:", err);
    return 0;
  }
}