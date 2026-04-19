
import { supabase } from '../supabaseClient';

/**
 * Fetches salary disbursements for a specific date, joined with worker profiles.
 */
export async function fetchSalaryRecordsByDate(date: string) {
  if (!supabase) throw new Error("Database connection not initialized.");
  
  const { data, error } = await supabase
    .from('salary_records')
    .select(`
      id, 
      worker_id, 
      salary, 
      advance_deducted, 
      workers (id, name, designation)
    `)
    .eq('date', date);
    
  if (error) {
    console.error("Fetch Salary Error:", error);
    throw error;
  }
  return data;
}

export async function updateSalaryRecord(id: string, updates: Partial<{ salary: number; advance_deducted: number; }>) {
  if (!supabase) throw new Error("Database connection not initialized.");
  
  const { data, error } = await supabase
    .from('salary_records')
    .update(updates)
    .eq('id', id)
    .select();
    
  if (error) throw error;
  return data && data[0];
}

export async function insertSalaryRecord(record: {
  worker_id: string;
  date: string;
  salary: number;
  advance_deducted?: number;
}) {
  if (!supabase) throw new Error("Database connection not initialized.");
  
  const { data, error } = await supabase
    .from('salary_records')
    .insert([record])
    .select();
    
  if (error) {
    if (error.code === '23505') throw new Error("Salary already processed for this worker on this date.");
    throw error;
  }
  return data && data[0];
}

export async function deleteSalaryRecordFromDb(id: string) {
  if (!supabase) throw new Error("Database connection not initialized.");
  
  const { error } = await supabase
    .from('salary_records')
    .delete()
    .eq('id', id);
    
  if (error) throw error;
  return true;
}