import React from "react";
import { Navbar } from "./Navbar";

export function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground dark selection:bg-primary/30 selection:text-primary">
      <Navbar />
      <main className="flex-1">
        {children}
      </main>
      <footer className="border-t border-white/5 py-8 mt-12">
        <div className="container mx-auto px-4 text-center text-sm text-white/40 font-medium">
          <p className="font-serif italic">&copy; {new Date().getFullYear()} Cinematheque. Built for film lovers.</p>
        </div>
      </footer>
    </div>
  );
}
