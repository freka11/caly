import { Flame, Leaf, Beef, Wheat, Droplets, Apple } from "lucide-react";
import { cn } from "@/lib/utils";
import { FoodItem } from "./ResultsSection";

interface FoodItemCardProps {
  item: FoodItem;
  isHealthiest?: boolean;
  isSelected?: boolean;
  onClick?: () => void;
  index: number;
}

function getCalorieColor(calories: number): string {
  if (calories < 300) return "text-primary";
  if (calories < 600) return "text-amber-500";
  return "text-accent";
}

function getCalorieBg(calories: number): string {
  if (calories < 300) return "bg-primary/10";
  if (calories < 600) return "bg-amber-500/10";
  return "bg-accent/10";
}

export function FoodItemCard({ item, isHealthiest, isSelected, onClick, index }: FoodItemCardProps) {
  const { name, calories, description, protein, carbs, fat, fiber } = item;
  
  return (
    <div 
      className={cn(
        "group relative bg-card rounded-xl p-5 shadow-card hover:shadow-elevated transition-all duration-300 border cursor-pointer animate-slide-up",
        isHealthiest 
          ? "border-primary/50 bg-primary/5" 
          : "border-border/50 hover:border-primary/30",
        isSelected && "ring-2 ring-primary"
      )}
      style={{ animationDelay: `${index * 50}ms` }}
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-display font-semibold text-lg text-foreground truncate group-hover:text-primary transition-colors">
              {name}
            </h3>
            {isHealthiest && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full bg-primary/20 text-primary">
                <Leaf className="w-3 h-3" />
                Healthiest
              </span>
            )}
          </div>
          {description && (
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
              {description}
            </p>
          )}
        </div>
        
        <div className={cn(
          "flex items-center gap-2 px-4 py-2 rounded-xl shrink-0",
          getCalorieBg(calories)
        )}>
          <Flame className={cn("w-5 h-5", getCalorieColor(calories))} />
          <span className={cn("font-display font-bold text-lg", getCalorieColor(calories))}>
            {calories}
          </span>
          <span className="text-sm text-muted-foreground">cal</span>
        </div>
      </div>

      {/* Macros section - shown when selected */}
      {isSelected && (
        <div className="mt-4 pt-4 border-t border-border/50 animate-fade-in">
          <p className="text-sm font-medium text-muted-foreground mb-3">Estimated Macros</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="flex items-center gap-2 bg-secondary/50 rounded-lg p-3">
              <Beef className="w-4 h-4 text-red-500" />
              <div>
                <p className="text-xs text-muted-foreground">Protein</p>
                <p className="font-display font-bold text-foreground">{protein || 0}g</p>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-secondary/50 rounded-lg p-3">
              <Wheat className="w-4 h-4 text-amber-500" />
              <div>
                <p className="text-xs text-muted-foreground">Carbs</p>
                <p className="font-display font-bold text-foreground">{carbs || 0}g</p>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-secondary/50 rounded-lg p-3">
              <Droplets className="w-4 h-4 text-yellow-500" />
              <div>
                <p className="text-xs text-muted-foreground">Fat</p>
                <p className="font-display font-bold text-foreground">{fat || 0}g</p>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-secondary/50 rounded-lg p-3">
              <Apple className="w-4 h-4 text-green-500" />
              <div>
                <p className="text-xs text-muted-foreground">Fiber</p>
                <p className="font-display font-bold text-foreground">{fiber || 0}g</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
