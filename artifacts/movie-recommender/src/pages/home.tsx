import React, { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { MovieCarousel } from "@/components/shared/MovieCarousel";
import { 
  useGetTrendingMovies, 
  useGetContentRecommendations, 
  useGetCollaborativeRecommendations, 
  useGetHybridRecommendations,
  useSearchMovies,
  getGetContentRecommendationsQueryKey,
  getGetCollaborativeRecommendationsQueryKey,
  getGetHybridRecommendationsQueryKey,
  getSearchMoviesQueryKey
} from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Search, Loader2 } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";

export default function Home() {
  const [userId, setUserId] = useState<number>(1);
  const [userIdInput, setUserIdInput] = useState<string>("1");
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 300);
  const [selectedMovieTitle, setSelectedMovieTitle] = useState<string>("");

  const { data: trendingMovies, isLoading: isTrendingLoading } = useGetTrendingMovies({ n: 10 });

  const { data: searchResults, isLoading: isSearchLoading } = useSearchMovies(
    { q: debouncedSearch, n: 5 },
    { query: { enabled: debouncedSearch.length > 2, queryKey: getSearchMoviesQueryKey({ q: debouncedSearch, n: 5 }) } }
  );

  const { data: contentRecs, isLoading: isContentLoading } = useGetContentRecommendations(
    { movie: selectedMovieTitle, n: 10 },
    { query: { enabled: !!selectedMovieTitle, queryKey: getGetContentRecommendationsQueryKey({ movie: selectedMovieTitle, n: 10 }) } }
  );

  const { data: collabRecs, isLoading: isCollabLoading } = useGetCollaborativeRecommendations(
    { user_id: userId, n: 10 },
    { query: { enabled: !!userId, queryKey: getGetCollaborativeRecommendationsQueryKey({ user_id: userId, n: 10 }) } }
  );

  const { data: hybridRecs, isLoading: isHybridLoading } = useGetHybridRecommendations(
    { user_id: userId, movie: selectedMovieTitle, n: 10 },
    { query: { enabled: !!userId && !!selectedMovieTitle, queryKey: getGetHybridRecommendationsQueryKey({ user_id: userId, movie: selectedMovieTitle, n: 10 }) } }
  );

  const handleUserIdSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(userIdInput, 10);
    if (!isNaN(parsed) && parsed > 0) {
      setUserId(parsed);
    }
  };

  return (
    <AppLayout>
      {/* Hero Section */}
      <section className="relative w-full h-[70vh] min-h-[500px] flex items-center justify-center overflow-hidden border-b border-white/5">
        <div className="absolute inset-0 bg-gradient-to-b from-background/20 via-background/80 to-background z-10" />
        {trendingMovies?.[0]?.posterUrl && (
          <div 
            className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-30 mix-blend-luminosity blur-sm scale-105"
            style={{ backgroundImage: `url(${trendingMovies[0].posterUrl})` }}
          />
        )}
        
        <div className="relative z-20 container mx-auto px-4 text-center max-w-4xl">
          <h1 className="text-5xl md:text-7xl font-serif font-bold text-white mb-6 tracking-tight drop-shadow-lg">
            Discover Your Next <span className="text-primary italic">Obsession</span>
          </h1>
          <p className="text-lg md:text-xl text-white/70 mb-10 font-light leading-relaxed max-w-2xl mx-auto">
            An intelligent cinematic journey tailored to your unique taste. 
            Powered by advanced collaborative and content-based filtering.
          </p>

          <div className="bg-card/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6 md:p-8 shadow-2xl mx-auto w-full max-w-3xl text-left">
            <Tabs defaultValue="collaborative" className="w-full">
              <TabsList className="grid w-full grid-cols-3 bg-white/5 border border-white/5 rounded-lg mb-8">
                <TabsTrigger value="collaborative" className="rounded-md data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-medium">For You</TabsTrigger>
                <TabsTrigger value="content" className="rounded-md data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-medium">Similar Movies</TabsTrigger>
                <TabsTrigger value="hybrid" className="rounded-md data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-medium">Deep Match</TabsTrigger>
              </TabsList>

              <TabsContent value="collaborative" className="space-y-4">
                <div className="flex flex-col md:flex-row gap-4 items-end">
                  <div className="space-y-2 flex-1 w-full">
                    <Label className="text-white/80 font-serif italic text-lg">Who is watching?</Label>
                    <form onSubmit={handleUserIdSubmit} className="flex gap-2">
                      <Input 
                        type="number" 
                        min="1" 
                        max="943"
                        value={userIdInput}
                        onChange={(e) => setUserIdInput(e.target.value)}
                        className="bg-white/5 border-white/20 text-lg h-12"
                        placeholder="User ID (1-943)"
                      />
                      <Button type="submit" size="lg" className="h-12 px-8 font-bold">Set User</Button>
                    </form>
                  </div>
                  <div className="flex gap-2 pb-1 text-sm">
                    <span className="text-white/40">Presets:</span>
                    <button onClick={() => {setUserIdInput("1"); setUserId(1);}} className="text-primary hover:underline">1</button>
                    <button onClick={() => {setUserIdInput("42"); setUserId(42);}} className="text-primary hover:underline">42</button>
                    <button onClick={() => {setUserIdInput("100"); setUserId(100);}} className="text-primary hover:underline">100</button>
                  </div>
                </div>
                <p className="text-xs text-white/40 pt-2">Collaborative filtering predicts what you'll like based on similar users' tastes.</p>
              </TabsContent>

              <TabsContent value="content" className="space-y-4">
                <div className="space-y-2 relative">
                  <Label className="text-white/80 font-serif italic text-lg">Pick a seed movie</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                    <Input 
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setSelectedMovieTitle("");
                      }}
                      className="bg-white/5 border-white/20 pl-11 text-lg h-12"
                      placeholder="e.g. The Matrix, Toy Story..."
                    />
                    {isSearchLoading && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 animate-spin text-white/40" />}
                  </div>

                  {debouncedSearch.length > 2 && !selectedMovieTitle && searchResults && (
                    <div className="absolute w-full mt-2 bg-card border border-white/10 rounded-lg shadow-2xl z-50 max-h-60 overflow-y-auto">
                      {searchResults.length === 0 ? (
                        <div className="p-4 text-white/50 text-sm text-center">No movies found</div>
                      ) : (
                        searchResults.map(movie => (
                          <button
                            key={movie.movieId}
                            className="w-full text-left px-4 py-3 hover:bg-white/5 border-b border-white/5 last:border-0 text-white transition-colors"
                            onClick={() => {
                              setSelectedMovieTitle(movie.title);
                              setSearchQuery(movie.title);
                            }}
                          >
                            <div className="font-medium">{movie.title} <span className="text-white/40 text-sm ml-2">{movie.year}</span></div>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
                <p className="text-xs text-white/40 pt-2">Content-based filtering analyzes movie genres, tags, and metadata to find similar films.</p>
              </TabsContent>

              <TabsContent value="hybrid" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label className="text-white/80 font-serif italic text-lg">User ID</Label>
                    <Input 
                      type="number" 
                      min="1" 
                      value={userIdInput}
                      onChange={(e) => {
                        setUserIdInput(e.target.value);
                        const parsed = parseInt(e.target.value, 10);
                        if (!isNaN(parsed) && parsed > 0) setUserId(parsed);
                      }}
                      className="bg-white/5 border-white/20 h-12"
                    />
                  </div>
                  <div className="space-y-2 relative">
                    <Label className="text-white/80 font-serif italic text-lg">Seed Movie</Label>
                    <Input 
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setSelectedMovieTitle("");
                      }}
                      className="bg-white/5 border-white/20 h-12"
                      placeholder="Search movie..."
                    />
                    {debouncedSearch.length > 2 && !selectedMovieTitle && searchResults && (
                      <div className="absolute w-full mt-14 bg-card border border-white/10 rounded-lg shadow-2xl z-50 max-h-60 overflow-y-auto">
                        {searchResults.map(movie => (
                          <button
                            key={movie.movieId}
                            className="w-full text-left px-4 py-3 hover:bg-white/5 border-b border-white/5 last:border-0 text-white transition-colors text-sm"
                            onClick={() => {
                              setSelectedMovieTitle(movie.title);
                              setSearchQuery(movie.title);
                            }}
                          >
                            {movie.title} <span className="text-white/40">{movie.year}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <p className="text-xs text-white/40 pt-2">Hybrid combines your personal taste profile with the specific vibe of the seed movie.</p>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="py-12 space-y-4 bg-background">
        
        {userId > 0 && (
          <MovieCarousel 
            title={`Recommended for User ${userId}`} 
            subtitle="Based on your viewing history and collaborative filtering"
            movies={collabRecs?.movies}
            isLoading={isCollabLoading}
            showScore
          />
        )}

        {selectedMovieTitle && (
          <MovieCarousel 
            title={`Because you liked ${selectedMovieTitle}`} 
            subtitle="Content-based recommendations sharing similar themes and genres"
            movies={contentRecs?.movies}
            isLoading={isContentLoading}
          />
        )}

        {userId > 0 && selectedMovieTitle && (
          <MovieCarousel 
            title="The Deep Match" 
            subtitle={`Perfect blend of your taste and the vibe of ${selectedMovieTitle}`}
            movies={hybridRecs?.movies}
            isLoading={isHybridLoading}
            showScore
          />
        )}

        <MovieCarousel 
          title="Trending Now" 
          subtitle="The most popular films across the Cinematheque network"
          movies={trendingMovies}
          isLoading={isTrendingLoading}
        />
      </div>
    </AppLayout>
  );
}
