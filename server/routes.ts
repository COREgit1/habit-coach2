import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertHabitSchema, type AdviceResponse, type MarkDoneResponse, type Quote, type Weather } from "@shared/schema";

// Date utilities for consistent day calculations
function getDayKey(date?: Date): string {
  return (date || new Date()).toISOString().slice(0, 10);
}

function getYesterday(): string {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return getDayKey(yesterday);
}

// ROMA planning methodology
function romaPlanFor(goal: string): string[] {
  const lower = (goal || '').toLowerCase();
  
  if (lower.includes('run') || lower.includes('walk') || lower.includes('steps')) {
    return [
      'start with 10 to 15 minutes today',
      'set a repeat reminder at a fixed time',
      'track distance or time',
      'reward yourself after 7 consecutive days'
    ];
  }
  
  if (lower.includes('study') || lower.includes('learn') || lower.includes('read')) {
    return [
      'break study into 20 minute focused blocks',
      'remove distractions for each block',
      'write a small task list before each block',
      'review progress weekly'
    ];
  }
  
  if (lower.includes('water') || lower.includes('drink')) {
    return [
      'set a reminder every 1 to 2 hours',
      'use a visible bottle as a cue',
      'start with 6 small refills a day',
      'celebrate daily completion for 3 days'
    ];
  }
  
  return [
    'define a tiny specific action you can do today',
    'set a short timer or reminder',
    'do the action once and mark done',
    'repeat daily and add a small reward'
  ];
}

// Dobby AI integration
async function askDobby(goal: string, plan: string[]): Promise<string> {
  const SENTIENT_API_KEY = process.env.SENTIENT_API_KEY || '';
  const SENTIENT_API_URL = process.env.SENTIENT_API_URL || 'https://api.fireworks.ai/inference/v1/chat/completions';

  const system = `You are Dobby, an enthusiastic and caring habit coach who believes in everyone's potential!
You speak with warmth, positivity, and genuine excitement about helping people build amazing habits.
Like a best friend who's always cheering you on, you celebrate small wins and turn challenges into opportunities.
Use encouraging language, express genuine belief in the person's abilities, and make habit-building feel achievable and exciting.
Always end with energizing motivation and specific, actionable next steps that feel doable and inspiring!`;

  let userContent = `A wonderful person wants to build an amazing habit: "${goal}"! 🌟

Here are the micro-steps to help them succeed:
`;
  plan.forEach((s, i) => {
    userContent += `${i + 1}. ${s}\n`;
  });
  userContent += `\nCreate an inspiring response with these sections:

✨ CELEBRATE: Acknowledge their awesome goal and why it matters
🔍 UNDERSTAND: Break down why this habit is powerful and transformative  
💪 ENCOURAGE: Give specific, actionable advice that feels totally doable
🚀 ENERGIZE: End with a motivating call-to-action for TODAY that gets them excited!

Use enthusiastic, warm language that makes them feel capable and inspired. Make building this habit sound like the best adventure they could start!`;

  const messages = [
    { role: 'system', content: system },
    { role: 'user', content: userContent }
  ];

  const payload = {
    model: 'accounts/fireworks/models/llama-v3p1-70b-instruct',
    messages: messages,
    temperature: 0.45,
    max_tokens: 700
  };

  try {
    const res = await fetch(SENTIENT_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${SENTIENT_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const txt = await res.text();
      console.error('Dobby api error', res.status, txt);
      return `Sorry, I could not get a response from Dobby right now. Try again later.`;
    }

    const j = await res.json();
    const content = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
    return content || 'Dobby returned no content';
  } catch (err) {
    console.error('dobby call failed', err);
    return `Error contacting Dobby: ${err instanceof Error ? err.message : 'Unknown error'}`;
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Get habits for a user
  app.get('/api/habits', async (req, res) => {
    try {
      const user = (req.query.user as string) || 'guest';
      const habits = await storage.getHabits(user);
      res.json({ habits });
    } catch (err) {
      console.error('Get habits error:', err);
      res.status(500).json({ error: 'Failed to fetch habits' });
    }
  });

  // Add new habit
  app.post('/api/habits', async (req, res) => {
    try {
      const validatedData = insertHabitSchema.parse(req.body);
      const habit = await storage.createHabit(validatedData);
      res.json(habit);
    } catch (err) {
      console.error('Add habit error:', err);
      res.status(400).json({ error: 'Invalid habit data' });
    }
  });

  // Get daily advice
  app.get('/api/advice', async (req, res) => {
    try {
      const goal = (req.query.goal as string) || '';
      if (!goal) {
        return res.status(400).json({ error: 'Goal required' });
      }

      const plan = romaPlanFor(goal);
      const advice = await askDobby(goal, plan);
      
      const response: AdviceResponse = { advice, plan };
      res.json(response);
    } catch (err) {
      console.error('Advice error:', err);
      res.status(500).json({ error: 'Failed to get advice' });
    }
  });

  // Mark habit as done
  app.post('/api/habits/mark-done', async (req, res) => {
    try {
      const { user = 'guest', goal } = req.body;
      
      if (!goal) {
        return res.status(400).json({ error: 'Goal required' });
      }

      const habit = await storage.getHabit(user, goal);
      if (!habit) {
        return res.status(404).json({ error: 'Habit not found' });
      }

      const today = getDayKey();
      const yesterday = getYesterday();
      
      if (habit.lastDone === today) {
        const plan = romaPlanFor(goal);
        const advice = await askDobby(goal, plan);
        const response: MarkDoneResponse = {
          message: 'You already marked this habit as done today!',
          streak: habit.streak || 0,
          advice
        };
        return res.json(response);
      }

      // Calculate streak properly: increment if yesterday, reset to 1 if gap
      let newStreak: number;
      if (habit.lastDone === yesterday) {
        // Consecutive day - increment streak
        newStreak = (habit.streak || 0) + 1;
      } else {
        // First time or missed days - start new streak
        newStreak = 1;
      }
      await storage.updateHabit(habit.id, { 
        streak: newStreak, 
        lastDone: today 
      });

      // Create log entry
      await storage.createLog({
        habitId: habit.id,
        date: today
      });

      const plan = romaPlanFor(goal);
      const advice = await askDobby(goal, plan);
      
      const response: MarkDoneResponse = {
        message: `Great job! Your streak is now ${newStreak} days!`,
        streak: newStreak,
        advice
      };
      
      res.json(response);
    } catch (err) {
      console.error('Mark done error:', err);
      res.status(500).json({ error: 'Failed to mark habit as done' });
    }
  });

  // Get habit streak
  app.get('/api/habits/streak', async (req, res) => {
    try {
      const user = (req.query.user as string) || 'guest';
      const goal = req.query.goal as string;
      
      if (!goal) {
        return res.status(400).json({ error: 'Goal required' });
      }

      const habit = await storage.getHabit(user, goal);
      res.json({ streak: habit ? (habit.streak || 0) : 0 });
    } catch (err) {
      console.error('Streak error:', err);
      res.status(500).json({ error: 'Failed to get streak' });
    }
  });

  // Delete habit
  app.delete('/api/habits/:id', async (req, res) => {
    try {
      const habitId = req.params.id;
      
      if (!habitId) {
        return res.status(400).json({ error: 'Habit ID required' });
      }

      const deleted = await storage.deleteHabit(habitId);
      
      if (!deleted) {
        return res.status(404).json({ error: 'Habit not found' });
      }

      res.json({ message: 'Habit deleted successfully' });
    } catch (err) {
      console.error('Delete habit error:', err);
      res.status(500).json({ error: 'Failed to delete habit' });
    }
  });

  // Get motivational quote
  app.get('/api/quote', async (req, res) => {
    try {
      const response = await fetch('https://zenquotes.io/api/random');
      const data = await response.json();
      
      if (Array.isArray(data) && data[0]) {
        const quote: Quote = {
          quote: data[0].q,
          author: data[0].a
        };
        res.json(quote);
      } else {
        const fallback: Quote = {
          quote: 'The secret of getting ahead is getting started.',
          author: 'Mark Twain'
        };
        res.json(fallback);
      }
    } catch (err) {
      console.error('Quote error:', err);
      const fallback: Quote = {
        quote: 'Keep going one step at a time.',
        author: 'Mindful Mentor'
      };
      res.json(fallback);
    }
  });

  // Get weather with IP geolocation
  app.get('/api/weather', async (req, res) => {
    try {
      let lat: string;
      let lon: string;
      
      // Try to get coordinates from query params first, otherwise use IP geolocation
      if (req.query.lat && req.query.lon) {
        lat = req.query.lat as string;
        lon = req.query.lon as string;
      } else {
        try {
          // Get user's IP (considering proxy/load balancer headers)
          let userIP = req.ip;
          
          // Parse x-forwarded-for header (can be comma-separated list)
          if (!userIP || userIP === '127.0.0.1' || userIP === '::1') {
            const forwardedFor = req.headers['x-forwarded-for'] as string;
            if (forwardedFor) {
              // Take the first IP from comma-separated list
              userIP = forwardedFor.split(',')[0].trim();
            } else {
              userIP = req.headers['x-real-ip'] as string || 
                       req.socket.remoteAddress || 
                       '127.0.0.1';
            }
          }
          
          // Skip geolocation for localhost/private IPs
          const isLocalhost = userIP === '127.0.0.1' || userIP === '::1' || userIP.startsWith('192.168.') || userIP.startsWith('10.') || userIP.startsWith('172.');
          
          if (isLocalhost) {
            console.log('Localhost detected, using NYC fallback');
            lat = '40.7128';
            lon = '-74.0060';
          } else {
            console.log('Detecting location for IP:', userIP.replace(/\./g, 'x')); // Sanitized logging
            
            // Use ip-api.com for free IP geolocation (no API key required)
            const geoResponse = await fetch(`http://ip-api.com/json/${userIP}?fields=lat,lon,city,country`);
            const geoData = await geoResponse.json();
            
            if (geoData.lat && geoData.lon) {
              lat = geoData.lat.toString();
              lon = geoData.lon.toString();
              console.log(`Located user at: ${geoData.city}, ${geoData.country} (${lat}, ${lon})`);
            } else {
              // Fallback to NYC if IP geolocation fails
              lat = '40.7128';
              lon = '-74.0060';
              console.log('IP geolocation failed, using NYC as fallback');
            }
          }
        } catch (geoError) {
          console.error('IP geolocation error:', geoError);
          // Fallback to NYC
          lat = '40.7128'; 
          lon = '-74.0060';
        }
      }
      
      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`
      );
      const data = await response.json();
      
      if (data.current_weather) {
        const weather: Weather = {
          temperature: Math.round(data.current_weather.temperature),
          windspeed: Math.round(data.current_weather.windspeed),
          description: 'Current weather'
        };
        res.json(weather);
      } else {
        res.json({ weather: null });
      }
    } catch (err) {
      console.error('Weather error:', err);
      res.json({ weather: null });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
