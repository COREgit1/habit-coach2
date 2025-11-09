import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { habitApi } from "@/lib/api";

export function WeatherWidget() {
  const [refreshKey, setRefreshKey] = useState(0);
  
  const { data: weather, isLoading } = useQuery({
    queryKey: ['/api/weather', refreshKey],
    queryFn: () => habitApi.getWeather(),
  });

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
  };

  return (
    <div className="weather-card text-white rounded-lg p-6 shadow-sm">
      <div className="flex items-center mb-4">
        <i className="fas fa-sun text-2xl mr-3"></i>
        <h3 className="text-lg font-semibold">Weather Check</h3>
      </div>
      <div className="mb-4">
        {isLoading ? (
          <div className="animate-pulse">
            <div className="h-8 bg-white/20 rounded mb-2 w-20"></div>
            <div className="h-4 bg-white/20 rounded w-24"></div>
          </div>
        ) : weather ? (
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold" data-testid="text-temperature">
                {weather.temperature}°C
              </div>
              <div className="text-yellow-100" data-testid="text-description">
                {weather.description || 'Current weather'}
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-yellow-100">Wind</div>
              <div className="font-medium" data-testid="text-windspeed">
                {weather.windspeed} km/h
              </div>
            </div>
          </div>
        ) : (
          <p className="text-white/80">Failed to load weather</p>
        )}
      </div>
      <Button
        onClick={handleRefresh}
        disabled={isLoading}
        className="w-full bg-white/20 backdrop-blur-sm text-white hover:bg-white/30 border-white/30"
        data-testid="button-refresh-weather"
      >
        <i className="fas fa-refresh mr-2"></i>
        {isLoading ? 'Loading...' : 'Update Weather'}
      </Button>
    </div>
  );
}
