import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const habits = pgTable("habits", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  user: text("user").notNull(),
  goal: text("goal").notNull(),
  streak: integer("streak").default(0),
  lastDone: text("last_done"),
});

export const logs = pgTable("logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  habitId: varchar("habit_id").notNull().references(() => habits.id),
  date: text("date").notNull(),
});

export const insertHabitSchema = createInsertSchema(habits).omit({
  id: true,
  streak: true,
  lastDone: true,
});

export const insertLogSchema = createInsertSchema(logs).omit({
  id: true,
});

export type InsertHabit = z.infer<typeof insertHabitSchema>;
export type Habit = typeof habits.$inferSelect;
export type InsertLog = z.infer<typeof insertLogSchema>;
export type Log = typeof logs.$inferSelect;

export interface Quote {
  quote: string;
  author: string;
}

export interface Weather {
  temperature: number;
  windspeed: number;
  description?: string;
}

export interface AdviceResponse {
  advice: string;
  plan: string[];
}

export interface MarkDoneResponse {
  message: string;
  streak: number;
  advice: string;
}

// Date utilities for consistent day calculations across client and server
export function getDayKey(date?: Date): string {
  return (date || new Date()).toISOString().slice(0, 10);
}

export function getYesterday(): string {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return getDayKey(yesterday);
}
