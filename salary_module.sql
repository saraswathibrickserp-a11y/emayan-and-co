-- Salary Table for Attendance Module
CREATE TABLE IF NOT EXISTS salary_records (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    worker_id uuid REFERENCES workers(id) ON DELETE CASCADE,
    date date NOT NULL,
    salary numeric NOT NULL,
    advance_amount_credited numeric DEFAULT 0,
    advance_amount_balance numeric DEFAULT 0,
    total_salary numeric GENERATED ALWAYS AS (salary + advance_amount_credited) STORED,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Index for quick lookup
CREATE INDEX IF NOT EXISTS idx_salary_records_worker_date ON salary_records(worker_id, date);

-- Add any additional columns to workers if needed for salary calculations
-- ALTER TABLE workers ADD COLUMN ...;
