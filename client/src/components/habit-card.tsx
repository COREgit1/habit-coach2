import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ProgressRing } from "./progress-ring";
import { habitApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import type { Habit } from "@shared/schema";

interface HabitCardProps {
  habit: Habit;
  user: string;
}

export function HabitCard({ habit, user }: HabitCardProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isGettingAdvice, setIsGettingAdvice] = useState(false);
  const [advice, setAdvice] = useState<string | null>(null);
  const [showAdvice, setShowAdvice] = useState(false);

  const markDoneMutation = useMutation({
    mutationFn: () => habitApi.markDone(user, habit.goal),
    onSuccess: (data) => {
      toast({
        title: "Success!",
        description: data.message,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/habits'] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to mark habit as done",
        variant: "destructive",
      });
    }
  });

  const deleteHabitMutation = useMutation({
    mutationFn: () => habitApi.deleteHabit(habit.id),
    onSuccess: (data) => {
      toast({
        title: "Success!",
        description: data.message,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/habits'] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete habit",
        variant: "destructive",
      });
    }
  });

  const handleGetAdvice = async () => {
    setIsGettingAdvice(true);
    try {
      const adviceData = await habitApi.getAdvice(habit.goal);
      setAdvice(adviceData.advice);
      setShowAdvice(true);
      toast({
        title: "Success!",
        description: "Got personalized advice from Dobby",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to get advice",
        variant: "destructive",
      });
    } finally {
      setIsGettingAdvice(false);
    }
  };

  const handleViewStreak = async () => {
    try {
      const streakData = await habitApi.getStreak(user, habit.goal);
      toast({
        title: `Streak for ${habit.goal}`,
        description: `${streakData.streak} days`,
      });
    } catch (error) {
      toast({
        title: "Error", 
        description: "Failed to get streak",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="habit-card bg-muted/30 rounded-lg p-4 transition-all duration-200 border border-border hover:transform hover:-translate-y-1 hover:shadow-lg">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <h3 className="font-semibold text-lg mb-1" data-testid={`text-goal-${habit.id}`}>
            {habit.goal}
          </h3>
          <p className="text-muted-foreground text-sm">
            {habit.lastDone ? `Last done: ${habit.lastDone}` : 'Not started yet'}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <ProgressRing streak={habit.streak || 0} />
          <div className="streak-badge text-primary-foreground px-3 py-1 rounded-full text-sm font-medium">
            {habit.streak || 0} day streak
          </div>
        </div>
      </div>
      
      {showAdvice && advice && (
        <div className="mt-4 p-4 bg-primary/10 rounded-lg border border-primary/20">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-medium text-primary flex items-center" data-testid={`text-advice-title-${habit.id}`}>
              <i className="fas fa-robot mr-2"></i>
              Dobby's Advice
            </h4>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowAdvice(false)}
              data-testid={`button-close-advice-${habit.id}`}
            >
              <i className="fas fa-times"></i>
            </Button>
          </div>
          <div className="text-sm whitespace-pre-wrap" data-testid={`text-advice-content-${habit.id}`}>
            {advice}
          </div>
        </div>
      )}
      
      <div className="flex gap-2 mt-4">
        <Button
          variant="secondary"
          size="sm"
          className="flex-1"
          onClick={handleGetAdvice}
          disabled={isGettingAdvice}
          data-testid={`button-advice-${habit.id}`}
        >
          <i className="fas fa-lightbulb mr-2"></i>
          {isGettingAdvice ? 'Getting...' : 'Get Advice'}
        </Button>
        <Button
          size="sm"
          className="flex-1"
          onClick={() => markDoneMutation.mutate()}
          disabled={markDoneMutation.isPending}
          data-testid={`button-done-${habit.id}`}
        >
          <i className="fas fa-check mr-2"></i>
          {markDoneMutation.isPending ? 'Marking...' : 'Mark Done'}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={handleViewStreak}
          data-testid={`button-streak-${habit.id}`}
        >
          <i className="fas fa-chart-line"></i>
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="destructive"
              size="sm"
              disabled={deleteHabitMutation.isPending}
              data-testid={`button-delete-${habit.id}`}
            >
              <i className="fas fa-trash"></i>
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Habit</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete "{habit.goal}"? This action cannot be undone and will permanently remove all your progress and streak data.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteHabitMutation.mutate()}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                data-testid={`button-confirm-delete-${habit.id}`}
              >
                Delete Habit
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
