import React from "react";
import { useParams, Link } from "wouter";
import { ArrowLeft, Clock, Calendar, Film, User, PlayCircle } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { StarRating } from "@/components/shared/StarRating";
import { MovieCarousel } from "@/components/shared/MovieCarousel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  useGetMovie, 
  useGetContentRecommendations, 
  useGetCollaborativeRecommendations,
  getGetMovieQueryKey,
  getGetContentRecommendationsQueryKey,
  getGetCollaborativeRecommendationsQueryKey
} from "@workspace/api-client-react";

export default function MovieDetail() {
  const { movieId } = useParams<{ movieId: string }>();
  const id = parseInt(movieId || "0", 10);
  
  // Default user ID for collaborative section since auth isn't real
  const userId = 1;

  const { data: movie, isLoading } = useGetMovie(id, {
    query: { enabled: !!id, queryKey: getGetMovieQueryKey(id) }
  });

  const { data: contentRecs, isLoading: isContentLoading } = useGetContentRecommendations(
    { movie: movie?.title || "", n: 10 },
    { query: { enabled: !!movie?.title, queryKey: getGetContentRecommendationsQueryKey({ movie: movie?.title || "", n: 10 }) } }
  );

  const { data: collabRecs, isLoading: isCollabLoading } = useGetCollaborativeRecommendations(
    { user_id: userId, n: 10 },
    { query: { enabled: !!userId, queryKey: getGetCollaborativeRecommendationsQueryKey({ user_id: userId, n: 10 }) } }
  );

  if (isLoading) {
    return (
      <AppLayout>
        <div className="min-h-screen animate-pulse bg-background/50">
          <div className="w-full h-[60vh] bg-white/5 relative">
            <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent" />
          </div>
          <div className="container mx-auto px-4 -mt-32 relative z-10">
            <div className="flex flex-col md:flex-row gap-8">
              <div className="w-64 h-96 bg-white/10 rounded-lg shrink-0 border border-white/5" />
              <div className="flex-1 space-y-4 pt-12">
                <div className="h-12 bg-white/10 rounded w-2/3" />
                <div className="h-6 bg-white/10 rounded w-1/3" />
                <div className="h-32 bg-white/10 rounded w-full mt-8" />
              </div>
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!movie) {
    return (
      <AppLayout>
        <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4">
          <Film className="w-16 h-16 text-white/20 mb-6" />
          <h1 className="text-3xl font-serif text-white mb-2">Movie Not Found</h1>
          <p className="text-white/50 mb-8">We couldn't find the film you're looking for.</p>
          <Button asChild variant="outline" className="border-white/10 text-white hover:bg-white/10">
            <Link href="/">Return to Home</Link>
          </Button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <article className="relative bg-background min-h-screen">
        {/* Backdrop Hero */}
        <div className="relative w-full h-[50vh] md:h-[70vh] overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent z-10" />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/40 to-transparent z-10" />
          {movie.backdropUrl || movie.posterUrl ? (
            <img 
              src={movie.backdropUrl || movie.posterUrl!} 
              alt={movie.title}
              className="w-full h-full object-cover opacity-60 mix-blend-luminosity"
            />
          ) : (
            <div className="w-full h-full bg-slate-900" />
          )}
        </div>

        {/* Movie Content */}
        <div className="container mx-auto px-4 relative z-20 -mt-32 md:-mt-64 mb-16">
          <Link href="/" className="inline-flex items-center gap-2 text-white/60 hover:text-white mb-8 transition-colors text-sm uppercase tracking-wider font-semibold">
            <ArrowLeft className="w-4 h-4" /> Back to Discovery
          </Link>

          <div className="flex flex-col md:flex-row gap-8 md:gap-12 items-start">
            {/* Poster */}
            <div className="shrink-0 w-[200px] md:w-[300px] rounded-xl overflow-hidden shadow-2xl shadow-black/80 border border-white/10">
              {movie.posterUrl ? (
                <img src={movie.posterUrl} alt={movie.title} className="w-full h-auto object-cover" />
              ) : (
                <div className="w-full aspect-[2/3] bg-gradient-to-br from-gray-800 to-black flex items-center justify-center p-6 text-center">
                  <span className="font-serif text-2xl text-white/80">{movie.title}</span>
                </div>
              )}
            </div>

            {/* Details */}
            <div className="flex-1 space-y-6 pt-4 md:pt-12">
              <div>
                <h1 className="text-4xl md:text-6xl font-serif font-bold text-white mb-2 leading-tight drop-shadow-md">
                  {movie.title}
                </h1>
                <div className="flex flex-wrap items-center gap-4 text-white/70 text-sm font-medium">
                  {movie.year && (
                    <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4" /> {movie.year}</span>
                  )}
                  {movie.runtime && (
                    <span className="flex items-center gap-1.5"><Clock className="w-4 h-4" /> {movie.runtime} min</span>
                  )}
                  <div className="flex items-center gap-2 border-l border-white/20 pl-4">
                    <Badge variant="outline" className="bg-primary/20 text-primary border-primary/30 font-bold px-2 py-0.5">
                      {movie.avgRating?.toFixed(1) || "NR"}
                    </Badge>
                    <span className="text-white/40 text-xs">({movie.totalRatings.toLocaleString()} ratings)</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {movie.genres.map(g => (
                  <Badge key={g} variant="secondary" className="bg-white/10 text-white/90 hover:bg-white/20 border-0 rounded-full px-3 py-1 font-normal tracking-wide">
                    {g}
                  </Badge>
                ))}
              </div>

              <div className="py-6 border-y border-white/10 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Synopsis */}
                  <div className="space-y-3">
                    <h3 className="font-serif text-xl text-white/90 italic">Synopsis</h3>
                    <p className="text-white/70 leading-relaxed font-light text-sm md:text-base">
                      {movie.overview || "No overview available for this title."}
                    </p>
                  </div>
                  
                  {/* Credits & Actions */}
                  <div className="space-y-6">
                    {(movie.director || (movie.cast && movie.cast.length > 0)) && (
                      <div className="space-y-4 bg-white/5 rounded-xl p-5 border border-white/5">
                        {movie.director && (
                          <div>
                            <span className="text-white/40 text-xs uppercase tracking-wider block mb-1">Director</span>
                            <span className="text-white/90 font-medium">{movie.director}</span>
                          </div>
                        )}
                        {movie.cast && movie.cast.length > 0 && (
                          <div>
                            <span className="text-white/40 text-xs uppercase tracking-wider block mb-1">Starring</span>
                            <span className="text-white/80 text-sm leading-relaxed">{movie.cast.join(", ")}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {movie.trailerUrl && (
                      <Button asChild className="w-full bg-white text-black hover:bg-white/90 font-bold h-12 shadow-lg shadow-white/10">
                        <a href={movie.trailerUrl} target="_blank" rel="noreferrer">
                          <PlayCircle className="w-5 h-5 mr-2" /> Watch Trailer
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-4 bg-card/40 backdrop-blur-md p-6 rounded-xl border border-white/10 inline-block min-w-[300px]">
                <StarRating movieId={id} userId={userId} />
              </div>
            </div>
          </div>
        </div>

        {/* Recommendations */}
        <div className="bg-background pb-24 border-t border-white/5">
          <MovieCarousel 
            title="Movies Like This" 
            subtitle="Content-based recommendations sharing similar themes and genres"
            movies={contentRecs?.movies}
            isLoading={isContentLoading}
          />
          
          <MovieCarousel 
            title="Users Who Liked This Also Liked" 
            subtitle="Collaborative filtering based on collective viewing patterns"
            movies={collabRecs?.movies}
            isLoading={isCollabLoading}
            showScore
          />
        </div>
      </article>
    </AppLayout>
  );
}
