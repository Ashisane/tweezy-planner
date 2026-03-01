-- Add task type system columns
-- Supports: daily (today-specific), weekly (day-of-week), monthly (date-based)

-- Add new columns if they don't exist
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS task_type TEXT DEFAULT 'weekly' CHECK (task_type IN ('daily', 'weekly', 'monthly'));
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS specific_date DATE;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS reminder_time TIME;

-- Index for faster queries by task_type and specific_date
CREATE INDEX IF NOT EXISTS idx_tasks_task_type ON tasks(task_type);
CREATE INDEX IF NOT EXISTS idx_tasks_specific_date ON tasks(specific_date);

-- Update existing tasks: tasks with recurrence='daily' should be task_type='daily'
UPDATE tasks SET task_type = 'daily' WHERE recurrence = 'daily' AND task_type IS NULL;
