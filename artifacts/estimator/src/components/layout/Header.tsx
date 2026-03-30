import { Link } from "wouter";

export function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-primary/95 backdrop-blur supports-[backdrop-filter]:bg-primary/80">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-20 items-center justify-between">
          <Link href="/" className="flex items-center gap-3 hover:opacity-90 transition-opacity">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary font-display font-bold text-primary text-xl shadow-lg shadow-secondary/20">
              A2Z
            </div>
            <div className="flex flex-col">
              <span className="font-display text-lg font-bold text-white leading-none">
                A2Z <span className="text-secondary font-normal italic">Millwork</span> Design LLC
              </span>
              <span className="text-[10px] tracking-widest text-white/60 font-mono mt-1">
                AWI GOLD PARTNER · EST. 2020
              </span>
            </div>
          </Link>
        </div>
      </div>
    </header>
  );
}
