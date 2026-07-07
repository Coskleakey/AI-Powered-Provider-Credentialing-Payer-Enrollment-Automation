-- Add status check constraint if not exists
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'enrollments_status_check'
    ) THEN
        ALTER TABLE enrollments 
        ADD CONSTRAINT enrollments_status_check 
        CHECK (status IN ('draft', 'submitted', 'in-review', 'approved', 'rejected', 'action-required'));
    END IF;
END $$;

-- Add index for status queries
CREATE INDEX IF NOT EXISTS idx_enrollments_status_created 
ON enrollments(status, created_at DESC);

-- Create function to calculate days elapsed
CREATE OR REPLACE FUNCTION calculate_days_elapsed(
  created_at TIMESTAMP WITH TIME ZONE,
  status TEXT
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- If status is approved or rejected, stop counting
  IF status IN ('approved', 'rejected') THEN
    RETURN EXTRACT(DAY FROM (NOW() - created_at))::INTEGER;
  END IF;
  
  -- Otherwise, count days since creation
  RETURN EXTRACT(DAY FROM (NOW() - created_at))::INTEGER;
END;
$$;