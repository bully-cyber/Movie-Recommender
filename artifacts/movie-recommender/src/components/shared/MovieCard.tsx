import React from "react";
import { Link } from "wouter";
import { Star, Film, Info } from "lucide-react";
import { RecommendedMovie, MovieSummary, RatedMovie } from "@workspace/api-client-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";

type MovieCardProps = {
  movie: RecommendedMovie | MovieSummary | RatedMovie;
  showScore?: boolean;
};

export function MovieCard({ movie, showScore = false }: MovieCardProps) {
  const isRecommended = 'reason' in movie;
  const isRated = 'rating' in movie;
  
  return (
    <Link href={`/movie/${movie.movieId}`} className="group block relative w-[180px] md:w-[220px] flex-none">
      <div className="relative aspect-[2/3] rounded-lg overflow-hidden bg-white/5 border border-white/10 shadow-lg transition-all duration-300 group-hover:scale-105 group-hover:shadow-primary/20 group-hover:border-primary/50 group-hover:z-10">
        {movie.posterUrl ? (
          <img 
            src={movie.posterUrl} 
            alt={movie.title} 
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-gradient-to-br from-gray-800 to-black text-center">
            <Film className="w-12 h-12 text-white/20 mb-3" />
            <span className="font-serif font-bold text-white/80 line-clamp-3 text-lg leading-tight">{movie.title}</span>
          </div>
        )}
        
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
          <h3 className="font-serif font-bold text-white leading-tight mb-1">{movie.title}</h3>
          <div className="flex items-center gap-2 text-xs text-white/70 mb-2">
            <span>{movie.year}</span>
            {movie.avgRating && (
              <span className="flex items-center gap-1 text-primary">
                <Star className="w-3 h-3 fill-current" />
                {movie.avgRating.toFixed(1)}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-1">
            {movie.genres.slice(0, 2).map(g => (
              <span key={g} className="text-[10px] px-1.5 py-0.5 bg-white/20 rounded-sm text-white/90">{g}</span>
            ))}
          </div>
        </div>

        {showScore && 'predictedRating' in movie && movie.predictedRating && (
          <div className="absolute top-2 right-2 bg-primary text-primary-foreground text-xs font-bold px-2 py-1 rounded-md shadow-md shadow-black/50 z-20">
            {movie.predictedRating.toFixed(1)} expected
          </div>
        )}

        {isRated && movie.rating && (
          <div className="absolute top-2 right-2 bg-primary text-primary-foreground text-xs font-bold px-2 py-1 rounded-md shadow-md shadow-black/50 z-20 flex items-center gap-1">
            <Star className="w-3 h-3 fill-current" /> {movie.rating}
          </div>
        )}
      </div>

      {isRecommended && movie.reason && (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="absolute top-2 left-2 p-1.5 bg-black/50 backdrop-blur-md rounded-full text-white/70 hover:text-white cursor-help z-20 opacity-0 group-hover:opacity-100 transition-opacity">
                <Info className="w-4 h-4" />
              </div>
            </TooltipTrigger>
            <TooltipContent className="max-w-[250px] bg-card border-white/10 text-sm p-3 shadow-xl">
              <p className="text-white/90 leading-relaxed font-serif italic">"{movie.reason}"</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
    </Link>
  );
}

export function MovieCardSkeleton() {
  return (
    <div className="w-[180px] md:w-[220px] flex-none aspect-[2/3] rounded-lg bg-white/5 border border-white/5 animate-pulse">
      <div className="w-full h-full bg-gradient-to-t from-white/10 to-transparent rounded-lg"></div>
    </div>
  );
}
