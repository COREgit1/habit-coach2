import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { habitApi } from "@/lib/api";

export function QuoteWidget() {
  const [refreshKey, setRefreshKey] = useState(0);
  
  const { data: quote, isLoading } = useQuery({
    queryKey: ['/api/quote', refreshKey],
    queryFn: () => habitApi.getQuote(),
  });

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
  };

  return (
    <div className="quote-card text-white rounded-lg p-6 shadow-sm">
      <div className="flex items-center mb-4">
        <i className="fas fa-quote-left text-2xl mr-3"></i>
        <h3 className="text-lg font-semibold">Daily Inspiration</h3>
      </div>
      <div className="mb-4">
        {isLoading ? (
          <div className="animate-pulse">
            <div className="h-6 bg-white/20 rounded mb-2"></div>
            <div className="h-4 bg-white/20 rounded w-1/2"></div>
          </div>
        ) : quote ? (
          <>
            <blockquote className="text-lg font-medium leading-relaxed mb-2" data-testid="text-quote">
              "{quote.quote}"
            </blockquote>
            <cite className="text-blue-100" data-testid="text-author">
              — {quote.author}
            </cite>
          </>
        ) : (
          <p className="text-white/80">Failed to load quote</p>
        )}
      </div>
      <Button
        onClick={handleRefresh}
        disabled={isLoading}
        className="w-full bg-white/20 backdrop-blur-sm text-white hover:bg-white/30 border-white/30"
        data-testid="button-refresh-quote"
      >
        <i className="fas fa-refresh mr-2"></i>
        {isLoading ? 'Loading...' : 'New Quote'}
      </Button>
    </div>
  );
}
