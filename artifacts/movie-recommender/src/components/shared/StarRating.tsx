import React, { useState } from "react";
import { Star } from "lucide-react";
import { useRateMovie } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

type StarRatingProps = {
  movieId: number;
  userId: number;
  initialRating?: number | null;
};

export function StarRating({ movieId, userId, initialRating }: StarRatingProps) {
  const [hoverRating, setHoverRating] = useState(0);
  const [rating, setRating] = useState(initialRating || 0);
  const rateMovie = useRateMovie();
  const { toast } = useToast();

  const handleRate = (value: number) => {
    setRating(value);
    rateMovie.mutate({ data: { userId, movieId, rating: value } }, {
      onSuccess: () => {
        toast({
          title: "Rating saved",
          description: `You rated this movie ${value} stars.`,
        });
      },
      onError: () => {
        setRating(initialRating || 0);
        toast({
          title: "Error",
          description: "Failed to save rating. Please try again.",
          variant: "destructive",
        });
      }
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-white/60">Rate this movie</span>
      <div 
        className="flex items-center gap-1"
        onMouseLeave={() => setHoverRating(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            onClick={() => handleRate(star)}
            onMouseEnter={() => setHoverRating(star)}
            disabled={rateMovie.isPending}
            className={cn(
              "p-1 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-full hover:scale-110",
              rateMovie.isPending && "opacity-50 cursor-not-allowed"
            )}
          >
            <Star 
              className={cn(
                "w-8 h-8 md:w-10 md:h-10 transition-colors",
                (hoverRating ? star <= hoverRating : star <= rating) 
                  ? "fill-primary text-primary drop-shadow-[0_0_8px_rgba(234,179,8,0.5)]" 
                  : "text-white/20 fill-transparent hover:text-white/40"
              )} 
            />
          </button>
        ))}
      </div>
    </div>
  );
}
