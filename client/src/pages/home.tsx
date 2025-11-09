import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HabitCard } from "@/components/habit-card";
import { QuoteWidget } from "@/components/quote-widget";
import { WeatherWidget } from "@/components/weather-widget";
import { habitApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { getDayKey } from "@shared/schema";

export default function Home() {
  const [user, setUser] = useState('guest');
  const [goal, setGoal] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: habitsData, isLoading } = useQuery({
    queryKey: ['/api/habits', user],
    queryFn: () => habitApi.getHabits(user),
  });

  const createHabitMutation = useMutation({
    mutationFn: habitApi.createHabit,
    onSuccess: () => {
      toast({
        title: "Success!",
        description: "Habit created successfully",
      });
      setGoal('');
      queryClient.invalidateQueries({ queryKey: ['/api/habits'] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create habit",
        variant: "destructive",
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goal.trim()) {
      toast({
        title: "Error",
        description: "Please enter a goal",
        variant: "destructive",
      });
      return;
    }
    createHabitMutation.mutate({ user, goal: goal.trim() });
  };

  const habits = habitsData?.habits || [];
  const totalHabits = habits.length;
  const longestStreak = habits.reduce((max, habit) => Math.max(max, habit.streak || 0), 0);
  const completedToday = habits.filter(habit => 
    habit.lastDone === getDayKey()
  ).length;
  const completionPercentage = totalHabits > 0 ? Math.round((completedToday / totalHabits) * 100) : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted">
      {/* Header */}
      <header className="py-8 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl md:text-5xl font-bold text-primary mb-2" data-testid="text-title">
              <i className="fas fa-seedling mr-3"></i>Habit Coach
            </h1>
            <p className="text-muted-foreground text-lg">
              Build better habits with ROMA planning and personalized coaching
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pb-16">
        {/* User Setup */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <div className="flex items-center mb-4">
              <i className="fas fa-user-circle text-2xl text-primary mr-3"></i>
              <h2 className="text-xl font-semibold">Welcome Back!</h2>
            </div>
            <form onSubmit={handleSubmit} className="grid md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="user">Your Name</Label>
                <Input
                  id="user"
                  type="text"
                  placeholder="Enter your name"
                  value={user}
                  onChange={(e) => setUser(e.target.value)}
                  data-testid="input-user"
                />
              </div>
              <div>
                <Label htmlFor="goal">New Habit Goal</Label>
                <div className="flex gap-2">
                  <Input
                    id="goal"
                    type="text"
                    placeholder="e.g., drink 8 glasses of water daily"
                    value={goal}
                    onChange={(e) => setGoal(e.target.value)}
                    className="flex-1"
                    data-testid="input-goal"
                  />
                  <Button
                    type="submit"
                    disabled={createHabitMutation.isPending}
                    data-testid="button-add-habit"
                  >
                    <i className="fas fa-plus mr-2"></i>
                    {createHabitMutation.isPending ? 'Adding...' : 'Add'}
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Habits Grid */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Habits List */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center">
                    <i className="fas fa-list-check mr-3 text-primary"></i>Your Habits
                  </CardTitle>
                  <span className="text-sm text-muted-foreground bg-muted px-3 py-1 rounded-full" data-testid="text-habit-count">
                    {totalHabits} Active Habits
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="animate-pulse bg-muted/30 rounded-lg h-32"></div>
                    ))}
                  </div>
                ) : habits.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground" data-testid="text-no-habits">
                    No habits yet. Create your first habit above!
                  </div>
                ) : (
                  <div className="space-y-4">
                    {habits.map(habit => (
                      <HabitCard key={habit.id} habit={habit} user={user} />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Daily Tools */}
          <div className="space-y-6">
            <QuoteWidget />
            <WeatherWidget />

            {/* Progress Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <i className="fas fa-chart-bar mr-3 text-primary"></i>Progress Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Total Habits</span>
                  <span className="font-semibold" data-testid="text-total-habits">{totalHabits}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Longest Streak</span>
                  <span className="font-semibold text-primary" data-testid="text-longest-streak">
                    {longestStreak} days
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Completed Today</span>
                  <span className="font-semibold text-accent" data-testid="text-completed-today">
                    {completedToday}/{totalHabits}
                  </span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div 
                    className="bg-primary h-2 rounded-full transition-all duration-300" 
                    style={{ width: `${completionPercentage}%` }}
                    data-testid="progress-completion"
                  ></div>
                </div>
                <p className="text-xs text-muted-foreground text-center" data-testid="text-progress-message">
                  {totalHabits === 0 
                    ? "Create your first habit to get started!" 
                    : `You're ${completionPercentage}% done for today! Keep going!`
                  }
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* ROMA Methodology */}
        <Card className="mt-12">
          <CardContent className="p-8">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-primary mb-2">ROMA Planning Methodology</h2>
              <p className="text-muted-foreground">Our proven framework for building lasting habits</p>
            </div>
            <div className="grid md:grid-cols-4 gap-6">
              <div className="text-center">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-bullseye text-2xl text-primary"></i>
                </div>
                <h3 className="font-semibold mb-2">Realistic Goals</h3>
                <p className="text-sm text-muted-foreground">Set achievable targets that fit your lifestyle</p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-secondary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-list-ol text-2xl text-secondary"></i>
                </div>
                <h3 className="font-semibold mb-2">Organized Steps</h3>
                <p className="text-sm text-muted-foreground">Break down habits into manageable micro-steps</p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-eye text-2xl text-accent"></i>
                </div>
                <h3 className="font-semibold mb-2">Measurable</h3>
                <p className="text-sm text-muted-foreground">Track progress with clear metrics and streaks</p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-rocket text-2xl text-primary"></i>
                </div>
                <h3 className="font-semibold mb-2">Actionable</h3>
                <p className="text-sm text-muted-foreground">Start with simple actions you can do today</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Footer */}
      <footer className="bg-card border-t py-8 mt-16">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <p className="text-muted-foreground mb-2">
            Powered by <span className="font-semibold text-primary">Sentient</span>
          </p>
          <p className="text-sm text-muted-foreground">
            Building better habits, one day at a time
          </p>
        </div>
      </footer>
    </div>
  );
}
