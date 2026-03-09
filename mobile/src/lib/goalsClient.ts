import axios from 'axios';
import Constants from 'expo-constants';

const API_BASE_URL = Constants.expoConfig?.extra?.apiUrl || 'http://192.168.1.6:8000';

export interface Goal {
    id: string;
    monthly_goal: string;
    status: string;
    created_at: string;
}

export interface Task {
    id: string;
    day: string;
    task: string;
    duration_minutes: number;
    time?: string;
    completed: boolean;
    completed_at?: string;
}

class GoalsService {
    async createGoal(userId: string, message: string, isPaid: boolean = false) {
        const response = await axios.post(`${API_BASE_URL}/goals`, {
            user_id: userId,
            message,
            is_paid_user: isPaid,
        });
        return response.data;
    }

    async getUserGoals(userId: string, status: string = 'active'): Promise<Goal[]> {
        const response = await axios.get(`${API_BASE_URL}/goals/${userId}`, {
            params: { status },
        });
        return response.data;
    }

    async getGoalTasks(goalId: string, day?: string): Promise<Task[]> {
        const response = await axios.get(`${API_BASE_URL}/goals/${goalId}/tasks`, {
            params: day ? { day } : {},
        });
        return response.data;
    }

    async toggleTaskCompletion(taskId: string): Promise<Task> {
        const response = await axios.patch(`${API_BASE_URL}/goals/tasks/${taskId}/complete`);
        return response.data;
    }

    async getDailyTasks(userId: string, date: string): Promise<Task[]> {
        const response = await axios.get(`${API_BASE_URL}/goals/tasks/daily/${date}`, {
            params: { user_id: userId },
        });
        return response.data;
    }
}

export const goalsService = new GoalsService();
