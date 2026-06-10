import React from "react";
import { MovieCard, MovieCardSkeleton } from "./MovieCard";
import { RecommendedMovie, MovieSummary, RatedMovie } from "@workspace/api-client-react";

type MovieCarouselProps = {
  title: string;
  subtitle?: string;
  movies?: (RecommendedMovie | MovieSummary | RatedMovie)[];
  isLoading?: boolean;
  showScore?: boolean;
};

export function MovieCarousel({ title, subtitle, movies, isLoading, showScore }: MovieCarouselProps) {
  if (!isLoading && (!movies || movies.length === 0)) {
    return null;
  }

  return (
    <div className="py-8">
      <div className="container mx-auto px-4 mb-6">
        <h2 className="text-2xl md:text-3xl font-serif font-bold text-white mb-2">{title}</h2>
        {subtitle && <p className="text-white/50 text-sm max-w-2xl">{subtitle}</p>}
      </div>
      
      <div className="w-full overflow-x-auto no-scrollbar pb-8 pt-4 -mt-4">
        <div className="flex gap-4 md:gap-6 px-4 md:px-8 w-max">
          {isLoading ? (
            Array.from({ length: 8 }).map((_, i) => (
              <MovieCardSkeleton key={i} />
            ))
          ) : (
            movies?.map(movie => (
              <MovieCard key={movie.movieId} movie={movie} showScore={showScore} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
