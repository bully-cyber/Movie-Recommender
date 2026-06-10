import React from "react";
import { Link } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Film } from "lucide-react";

export default function NotFound() {
  return (
    <AppLayout>
      <div className="min-h-[80vh] flex flex-col items-center justify-center relative overflow-hidden">
        {/* Grain overlay */}
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay pointer-events-none" />
        
        <div className="relative z-10 text-center px-4 max-w-2xl mx-auto space-y-8">
          <Film className="w-24 h-24 text-white/10 mx-auto" />
          
          <div className="space-y-4">
            <h1 className="text-7xl font-serif font-bold text-white tracking-tighter drop-shadow-xl">
              Scene Missing
            </h1>
            <p className="text-xl text-white/60 font-light leading-relaxed">
              We've searched the archives, but the page you're looking for has been cut from the final edit.
            </p>
          </div>

          <div className="pt-8">
            <Button asChild size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold px-8 h-14 text-lg border-0 shadow-lg shadow-primary/20">
              <Link href="/">Return to Discovery</Link>
            </Button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
