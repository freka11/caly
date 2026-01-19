import { Salad } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  return (
    <header className="w-full py-6 border-b border-border/50" role="banner">
      <div className="container flex items-center justify-between">
        <div className="flex-1" />
        <a 
          href="/" 
          className="flex items-center gap-3 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded-xl"
          aria-label="CalorieScan - Home"
        >
          <div className="w-12 h-12 rounded-xl gradient-hero flex items-center justify-center shadow-soft">
            <Salad className="w-7 h-7 text-primary-foreground" aria-hidden="true" />
          </div>
          <span className="text-2xl font-display font-bold text-foreground">
            CalorieScan
          </span>
        </a>
        <div className="flex-1 flex justify-end">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
