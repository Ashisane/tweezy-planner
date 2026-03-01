-- Tweezy Task Management Schema - FIXED
-- Tasks, Goals, and Habits are INDEPENDENT entities

-- Drop ALL old and new tables (clean slate)
DROP TABLE IF EXISTS habit_completions CASCADE;
DROP TABLE IF EXISTS habits CASCADE;
DROP TABLE IF EXISTS daily_tasks CASCADE;
DROP TABLE IF EXISTS weekly_goals CASCADE;
DROP TABLE IF EXISTS goals CASCADE;
DROP TABLE IF EXISTS tasks CASCADE;  -- Drop new table name too

-- 1. GOALS - Monthly/long-term objectives (standalone)
CREATE TABLE goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,
    target_date DATE
);

-- 2. TASKS - Daily/scheduled tasks (standalone, NOT linked to goals)
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    day TEXT,  -- "Monday", "2026-02-03", or NULL for one-time
    time TEXT,  -- "14:00" or NULL
    duration_minutes INTEGER,
    completed BOOLEAN DEFAULT FALSE,
    completed_at TIMESTAMP WITH TIME ZONE,
    recurrence TEXT CHECK (recurrence IN ('daily', 'weekly', 'weekdays', 'weekends', 'once', NULL)),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. HABITS - Recurring activities to track (standalone)
CREATE TABLE habits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    frequency TEXT DEFAULT 'daily' CHECK (frequency IN ('daily', 'weekly', 'custom')),
    streak INTEGER DEFAULT 0,
    last_completed TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. HABIT COMPLETIONS - Track habit check-ins
CREATE TABLE habit_completions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    habit_id UUID REFERENCES habits(id) ON DELETE CASCADE,
    completed_date DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(habit_id, completed_date)
);

-- Indexes for performance
CREATE INDEX idx_goals_user_id ON goals(user_id);
CREATE INDEX idx_goals_status ON goals(status);
CREATE INDEX idx_tasks_user_id ON tasks(user_id);
CREATE INDEX idx_tasks_day ON tasks(day);
CREATE INDEX idx_tasks_completed ON tasks(completed);
CREATE INDEX idx_habits_user_id ON habits(user_id);
CREATE INDEX idx_habit_completions_habit_id ON habit_completions(habit_id);

-- Enable Row Level Security
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE habit_completions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for goals
CREATE POLICY "Users can manage their own goals"
    ON goals FOR ALL
    USING (auth.uid()::text = user_id);

-- RLS Policies for tasks
CREATE POLICY "Users can manage their own tasks"
    ON tasks FOR ALL
    USING (auth.uid()::text = user_id);

-- RLS Policies for habits
CREATE POLICY "Users can manage their own habits"
    ON habits FOR ALL
    USING (auth.uid()::text = user_id);

-- RLS Policies for habit completions
CREATE POLICY "Users can manage their habit completions"
    ON habit_completions FOR ALL
    USING (EXISTS (
        SELECT 1 FROM habits
        WHERE habits.id = habit_completions.habit_id
        AND habits.user_id = auth.uid()::text
    ));
