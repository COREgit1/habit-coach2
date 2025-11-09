import { apiRequest } from "./queryClient";
import type { Habit, InsertHabit, AdviceResponse, MarkDoneResponse, Quote, Weather } from "@shared/schema";

export const habitApi = {
  getHabits: async (user: string): Promise<{ habits: Habit[] }> => {
    const res = await fetch(`/api/habits?user=${encodeURIComponent(user)}`);
    if (!res.ok) throw new Error('Failed to fetch habits');
    return res.json();
  },

  createHabit: async (habit: InsertHabit): Promise<Habit> => {
    const res = await apiRequest('POST', '/api/habits', habit);
    return res.json();
  },

  getAdvice: async (goal: string): Promise<AdviceResponse> => {
    const res = await fetch(`/api/advice?goal=${encodeURIComponent(goal)}`);
    if (!res.ok) throw new Error('Failed to get advice');
    return res.json();
  },

  markDone: async (user: string, goal: string): Promise<MarkDoneResponse> => {
    const res = await apiRequest('POST', '/api/habits/mark-done', { user, goal });
    return res.json();
  },

  getStreak: async (user: string, goal: string): Promise<{ streak: number }> => {
    const res = await fetch(`/api/habits/streak?user=${encodeURIComponent(user)}&goal=${encodeURIComponent(goal)}`);
    if (!res.ok) throw new Error('Failed to get streak');
    return res.json();
  },

  deleteHabit: async (habitId: string): Promise<{ message: string }> => {
    const res = await apiRequest('DELETE', `/api/habits/${habitId}`);
    return res.json();
  },

  getQuote: async (): Promise<Quote> => {
    const res = await fetch('/api/quote');
    if (!res.ok) throw new Error('Failed to get quote');
    return res.json();
  },

  getWeather: async (): Promise<Weather | null> => {
    const res = await fetch('/api/weather');
    if (!res.ok) throw new Error('Failed to get weather');
    const data = await res.json();
    return data.weather || data;
  }
};
