import { type Habit, type InsertHabit, type Log, type InsertLog, habits, logs } from "@shared/schema";
import { db } from "./db";
import { eq, and } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  // Habit operations
  getHabits(user: string): Promise<Habit[]>;
  getHabit(user: string, goal: string): Promise<Habit | undefined>;
  createHabit(habit: InsertHabit): Promise<Habit>;
  updateHabit(id: string, updates: Partial<Habit>): Promise<Habit | undefined>;
  deleteHabit(id: string): Promise<boolean>;
  
  // Log operations
  createLog(log: InsertLog): Promise<Log>;
  getHabitLogs(habitId: string): Promise<Log[]>;
}

export class MemStorage implements IStorage {
  private habits: Map<string, Habit>;
  private logs: Map<string, Log>;

  constructor() {
    this.habits = new Map();
    this.logs = new Map();
  }

  async getHabits(user: string): Promise<Habit[]> {
    return Array.from(this.habits.values()).filter(habit => habit.user === user);
  }

  async getHabit(user: string, goal: string): Promise<Habit | undefined> {
    return Array.from(this.habits.values()).find(
      habit => habit.user === user && habit.goal === goal
    );
  }

  async createHabit(insertHabit: InsertHabit): Promise<Habit> {
    const id = randomUUID();
    const habit: Habit = { 
      ...insertHabit, 
      id, 
      streak: 0, 
      lastDone: null 
    };
    this.habits.set(id, habit);
    return habit;
  }

  async updateHabit(id: string, updates: Partial<Habit>): Promise<Habit | undefined> {
    const habit = this.habits.get(id);
    if (!habit) return undefined;
    
    const updatedHabit = { ...habit, ...updates };
    this.habits.set(id, updatedHabit);
    return updatedHabit;
  }

  async deleteHabit(id: string): Promise<boolean> {
    const existed = this.habits.has(id);
    if (existed) {
      this.habits.delete(id);
      // Also delete associated logs
      const logsToDelete = Array.from(this.logs.entries())
        .filter(([, log]) => log.habitId === id)
        .map(([id]) => id);
      logsToDelete.forEach(logId => this.logs.delete(logId));
    }
    return existed;
  }

  async createLog(insertLog: InsertLog): Promise<Log> {
    const id = randomUUID();
    const log: Log = { ...insertLog, id };
    this.logs.set(id, log);
    return log;
  }

  async getHabitLogs(habitId: string): Promise<Log[]> {
    return Array.from(this.logs.values()).filter(log => log.habitId === habitId);
  }
}

// Database implementation for persistent storage
export class DatabaseStorage implements IStorage {
  async getHabits(user: string): Promise<Habit[]> {
    return await db.select().from(habits).where(eq(habits.user, user));
  }

  async getHabit(user: string, goal: string): Promise<Habit | undefined> {
    const [habit] = await db.select().from(habits).where(and(
      eq(habits.user, user),
      eq(habits.goal, goal)
    ));
    return habit || undefined;
  }

  async createHabit(insertHabit: InsertHabit): Promise<Habit> {
    const [habit] = await db
      .insert(habits)
      .values({
        ...insertHabit,
        streak: 0,
        lastDone: null
      })
      .returning();
    return habit;
  }

  async updateHabit(id: string, updates: Partial<Habit>): Promise<Habit | undefined> {
    const [habit] = await db
      .update(habits)
      .set(updates)
      .where(eq(habits.id, id))
      .returning();
    return habit || undefined;
  }

  async deleteHabit(id: string): Promise<boolean> {
    // First delete associated logs
    await db.delete(logs).where(eq(logs.habitId, id));
    
    // Then delete the habit
    const result = await db
      .delete(habits)
      .where(eq(habits.id, id))
      .returning();
    
    return result.length > 0;
  }

  async createLog(insertLog: InsertLog): Promise<Log> {
    const [log] = await db
      .insert(logs)
      .values(insertLog)
      .returning();
    return log;
  }

  async getHabitLogs(habitId: string): Promise<Log[]> {
    return await db.select().from(logs).where(eq(logs.habitId, habitId));
  }
}

export const storage = new DatabaseStorage();
