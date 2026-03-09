import axios from 'axios';
import Constants from 'expo-constants';

const API_BASE_URL = Constants.expoConfig?.extra?.apiUrl || 'http://192.168.1.6:8000';

export interface Task {
    id: string;
    title: string;
    description?: string;
    day?: string;  // "Monday", "2026-02-03", or null for recurring
    time?: string;
    duration_minutes?: number;
    completed: boolean;
    completed_at?: string;
    recurrence?: string;  // 'daily', 'weekly', 'weekdays', 'weekends', 'once'
}

export interface Goal {
    id: string;
    title: string;
    description?: string;
    status: string;
    target_date?: string;
    created_at: string;
}

class UnifiedService {
    /**
     * Get tasks for a specific date
     */
    async getTasksForDate(userId: string, date: string): Promise<Task[]> {
        const response = await axios.post(`${API_BASE_URL}/unified/`, {
            message: `Show me tasks for ${date}`,
            user_id: userId,
            is_paid_user: false
        });

        // If query was successful, return results
        if (response.data.success && response.data.data?.results) {
            return response.data.data.results;
        }

        return [];
    }

    /**
     * Toggle task completion
     */
    async toggleTask(taskId: string, userId: string): Promise<void> {
        // For now, directly update via database
        // TODO: Add update endpoint to unified API
        await axios.patch(`${API_BASE_URL}/tasks/${taskId}/complete`);
    }

    /**
     * Get active goals
     */
    async getActiveGoals(userId: string): Promise<Goal[]> {
        const response = await axios.post(`${API_BASE_URL}/unified/`, {
            message: 'Show me my active goals',
            user_id: userId,
            is_paid_user: false
        });

        if (response.data.success && response.data.data?.results) {
            return response.data.data.results;
        }

        return [];
    }
}

export const unifiedService = new UnifiedService();
