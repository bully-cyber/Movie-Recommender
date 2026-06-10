import React from "react";
import { Link } from "wouter";
import { Film, Activity, Search, Loader2 } from "lucide-react";
import { useGetMlStatus, useSearchMovies, getSearchMoviesQueryKey } from "@workspace/api-client-react";
import { useDebounce } from "@/hooks/use-debounce";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";

export function Navbar() {
  const { data: mlStatus, isLoading: isMlStatusLoading } = useGetMlStatus();
  
  const [searchQuery, setSearchQuery] = React.useState("");
  const debouncedQuery = useDebounce(searchQuery, 300);
  
  const { data: searchResults, isLoading: isSearchLoading } = useSearchMovies(
    { q: debouncedQuery, n: 5 },
    { query: { enabled: debouncedQuery.length > 2, queryKey: getSearchMoviesQueryKey({ q: debouncedQuery, n: 5 }) } }
  );

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-md">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 group">
          <Film className="w-6 h-6 text-primary group-hover:text-primary/80 transition-colors" />
          <span className="font-serif text-xl font-bold tracking-wider text-white">Cinematheque</span>
        </Link>

        <div className="flex-1 max-w-md hidden md:block">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Popover open={debouncedQuery.length > 2}>
              <PopoverTrigger asChild>
                <div className="relative w-full">
                  <Input
                    placeholder="Search movies..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-white/5 border-white/10 pl-10 pr-4 h-10 rounded-full focus-visible:ring-primary/50 text-white placeholder:text-white/40"
                  />
                  {isSearchLoading && (
                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground animate-spin" />
                  )}
                </div>
              </PopoverTrigger>
              <PopoverContent 
                className="w-[var(--radix-popover-trigger-width)] p-0 bg-card/95 backdrop-blur-md border-white/10" 
                align="start"
                onOpenAutoFocus={(e) => e.preventDefault()}
              >
                <div className="flex flex-col py-1">
                  {searchResults?.length === 0 && !isSearchLoading && (
                    <div className="p-4 text-center text-sm text-muted-foreground">No movies found.</div>
                  )}
                  {searchResults?.map(movie => (
                    <Link 
                      key={movie.movieId} 
                      href={`/movie/${movie.movieId}`}
                      className="flex items-center gap-3 p-2 hover:bg-white/5 transition-colors"
                      onClick={() => setSearchQuery("")}
                    >
                      {movie.posterUrl ? (
                         <img src={movie.posterUrl} alt={movie.title} className="w-8 h-12 object-cover rounded shadow-sm" />
                      ) : (
                         <div className="w-8 h-12 bg-white/5 rounded flex items-center justify-center">
                           <Film className="w-4 h-4 text-white/20" />
                         </div>
                      )}
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-white line-clamp-1">{movie.title}</span>
                        <span className="text-xs text-white/50">{movie.year}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Link href="/user/1" className="text-sm font-medium text-white/70 hover:text-primary transition-colors">
            My Profile
          </Link>
          
          <div className="flex items-center">
            {isMlStatusLoading ? (
              <Badge variant="outline" className="bg-white/5 text-white/50 border-white/10 gap-1.5 py-1">
                <Loader2 className="w-3 h-3 animate-spin" />
                <span className="text-xs">Loading ML...</span>
              </Badge>
            ) : mlStatus ? (
              <Badge variant="outline" className={`gap-1.5 py-1 ${mlStatus.contentModelReady && mlStatus.collaborativeModelReady ? 'bg-primary/10 text-primary border-primary/20' : 'bg-destructive/10 text-destructive border-destructive/20'}`}>
                <Activity className="w-3 h-3" />
                <span className="text-xs">
                  {mlStatus.contentModelReady && mlStatus.collaborativeModelReady ? 'Models Ready' : 'Models Training'}
                </span>
              </Badge>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
