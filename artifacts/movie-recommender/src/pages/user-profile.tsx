import React from "react";
import { useParams, Link } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { MovieCard } from "@/components/shared/MovieCard";
import { 
  useGetUserHistory, 
  useGetUserStats,
  getGetUserHistoryQueryKey,
} from "@workspace/api-client-react";
import { User, Film, Star, PieChart as PieChartIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function UserProfile() {
  const { userId } = useParams<{ userId: string }>();
  const id = parseInt(userId || "1", 10);

  const { data: history, isLoading: isHistoryLoading } = useGetUserHistory(id, {
    query: { enabled: !!id, queryKey: getGetUserHistoryQueryKey(id) }
  });

  const { data: stats, isLoading: isStatsLoading } = useGetUserStats(id, {
    query: { enabled: !!id } // Orval might not export query key for this if missing, we pass inline or use it directly
  });

  if (isHistoryLoading || isStatsLoading) {
    return (
      <AppLayout>
        <div className="container mx-auto px-4 py-16 animate-pulse">
          <div className="h-32 bg-white/5 rounded-2xl mb-12" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
            {[1, 2, 3, 4].map(i => <div key={i} className="h-24 bg-white/5 rounded-xl" />)}
          </div>
          <div className="h-8 bg-white/5 rounded w-48 mb-6" />
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
             {[...Array(12)].map((_, i) => <div key={i} className="aspect-[2/3] bg-white/5 rounded-lg" />)}
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="container mx-auto px-4 py-12">
        {/* Header */}
        <div className="bg-card border border-white/10 rounded-3xl p-8 md:p-12 mb-12 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
          
          <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-8">
            <div className="w-24 h-24 md:w-32 md:h-32 bg-white/5 border border-white/10 rounded-full flex items-center justify-center shrink-0 shadow-xl">
              <User className="w-12 h-12 md:w-16 md:h-16 text-white/40" />
            </div>
            
            <div className="flex-1 text-center md:text-left space-y-4">
              <h1 className="text-4xl md:text-5xl font-serif font-bold text-white">Cinephile <span className="text-primary">#{id}</span></h1>
              <p className="text-white/60 text-lg max-w-2xl">
                A dedicated member of the Cinematheque network. Discovering and rating the best films across all genres.
              </p>
              <Button asChild className="mt-4 bg-primary text-primary-foreground hover:bg-primary/90 font-bold">
                <Link href="/">Get Personalized Recommendations</Link>
              </Button>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            <div className="bg-card/50 border border-white/5 rounded-2xl p-6 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                <Film className="w-6 h-6" />
              </div>
              <div>
                <p className="text-white/40 text-sm font-medium uppercase tracking-wider mb-1">Total Ratings</p>
                <p className="text-3xl font-serif font-bold text-white">{stats.totalRatings.toLocaleString()}</p>
              </div>
            </div>

            <div className="bg-card/50 border border-white/5 rounded-2xl p-6 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-primary/20 text-primary flex items-center justify-center shrink-0">
                <Star className="w-6 h-6" />
              </div>
              <div>
                <p className="text-white/40 text-sm font-medium uppercase tracking-wider mb-1">Average Rating</p>
                <p className="text-3xl font-serif font-bold text-white">{stats.avgRating?.toFixed(2) || "N/A"}</p>
              </div>
            </div>

            <div className="bg-card/50 border border-white/5 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <PieChartIcon className="w-5 h-5 text-purple-400" />
                <p className="text-white/40 text-sm font-medium uppercase tracking-wider">Top Genres</p>
              </div>
              <div className="space-y-3">
                {stats.topGenres.slice(0, 3).map((g, idx) => (
                  <div key={g.genre} className="flex items-center justify-between text-sm">
                    <span className="text-white/80">{g.genre}</span>
                    <span className="text-white/40">{g.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* History Grid */}
        <div className="space-y-6">
          <div className="flex items-end justify-between border-b border-white/10 pb-4">
            <div>
              <h2 className="text-3xl font-serif font-bold text-white">Viewing History</h2>
              <p className="text-white/50 text-sm mt-1">Recently rated movies</p>
            </div>
          </div>

          {!history?.ratings || history.ratings.length === 0 ? (
            <div className="py-20 text-center text-white/40 bg-white/5 rounded-2xl border border-white/5">
              <Film className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg">No ratings found for this user.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-6">
              {history.ratings.map(movie => (
                <MovieCard key={movie.movieId} movie={movie} />
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
