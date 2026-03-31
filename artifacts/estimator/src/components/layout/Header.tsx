import { Link } from "wouter";
import { useAuth } from "@workspace/replit-auth-web";
import { Phone, Mail, BookOpen, User, LogOut, CreditCard, Loader2, BarChart3 } from "lucide-react";

export function Header() {
  const { user, isLoading, isAuthenticated, login, logout } = useAuth();

  return (
    <header className="sticky top-0 z-50 w-full navy-gradient">
      <div className="h-px w-full gold-gradient" />
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-[72px] items-center justify-between">
          <Link href="/" className="flex items-center gap-3.5 hover:opacity-90 transition-opacity group">
            <div className="relative flex h-11 w-11 items-center justify-center rounded-lg gold-gradient font-display font-bold text-primary text-lg shadow-lg shadow-secondary/25 group-hover:shadow-secondary/40 transition-shadow">
              A2Z
              <div className="absolute inset-0 rounded-lg border border-white/20" />
            </div>
            <div className="flex flex-col">
              <span className="font-display text-[17px] font-bold text-white leading-none tracking-wide">
                A2Z <span className="text-secondary font-normal italic">Millwork</span> Design LLC
              </span>
              <span className="text-[10px] tracking-[0.25em] text-white/60 font-mono mt-1.5 uppercase">
                AWI Gold Partner &middot; Est. 2020
              </span>
            </div>
          </Link>

          <div className="hidden md:flex items-center gap-6">
            <Link href="/learn" className="flex items-center gap-2 text-white/60 hover:text-secondary transition-colors text-xs font-semibold uppercase tracking-wider">
              <BookOpen className="w-3.5 h-3.5" />
              Learn
            </Link>
            <Link href="/takeoff" className="flex items-center gap-2 text-white/60 hover:text-secondary transition-colors text-xs font-semibold uppercase tracking-wider">
              <BarChart3 className="w-3.5 h-3.5" />
              Takeoff
            </Link>
            <Link href="/pricing" className="flex items-center gap-2 text-white/60 hover:text-secondary transition-colors text-xs font-semibold uppercase tracking-wider">
              <CreditCard className="w-3.5 h-3.5" />
              Plans
            </Link>
            <div className="h-4 w-px bg-white/15" />
            <a href="tel:+15125476984" className="flex items-center gap-2 text-white/60 hover:text-secondary transition-colors text-xs font-mono">
              <Phone className="w-3.5 h-3.5" />
              (512) 547-6984
            </a>
            <div className="h-4 w-px bg-white/15" />
            <a href="mailto:estimate@a2zmillwork.com" className="flex items-center gap-2 text-white/60 hover:text-secondary transition-colors text-xs font-mono">
              <Mail className="w-3.5 h-3.5" />
              estimate@a2zmillwork.com
            </a>
            <div className="h-4 w-px bg-white/15" />

            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-white/40" />
            ) : isAuthenticated ? (
              <div className="flex items-center gap-3">
                <Link href="/account" className="flex items-center gap-2 text-white/70 hover:text-secondary transition-colors text-xs">
                  {user?.profileImageUrl ? (
                    <img src={user.profileImageUrl} alt="" className="w-6 h-6 rounded-full" />
                  ) : (
                    <User className="w-4 h-4" />
                  )}
                  <span className="font-semibold">{user?.firstName || "Account"}</span>
                </Link>
                <button
                  onClick={logout}
                  className="flex items-center gap-1 text-white/40 hover:text-red-400 transition-colors text-xs"
                  title="Log out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={login}
                className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-secondary/20 text-secondary hover:bg-secondary/30 transition-colors text-xs font-semibold"
              >
                <User className="w-3.5 h-3.5" />
                Log In
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="h-px w-full bg-white/5" />
    </header>
  );
}
