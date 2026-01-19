import { useState, useMemo } from "react";
import { FoodItemCard } from "./FoodItemCard";
import { Leaf, ChevronDown, ChevronUp, Info } from "lucide-react";

export interface Macros {
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export interface FoodItem {
  name: string;
  calories: number;
  description?: string;
  category?: string;
  protein?: number;
  carbs?: number;
  fat?: number;
  fiber?: number;
  isHealthiest?: boolean;
}

interface ResultsSectionProps {
  items: FoodItem[];
}

const categoryLabels: Record<string, string> = {
  starters: "Starters",
  main_course: "Main Course",
  sides: "Sides",
  desserts: "Desserts",
  beverages: "Beverages",
  other: "Other",
  appetizer: "Starters",
  main: "Main Course",
  side: "Sides",
  dessert: "Desserts",
  beverage: "Beverages",
};

function groupByCategory(items: FoodItem[]): Record<string, FoodItem[]> {
  return items.reduce((acc, item) => {
    const category = item.category || "other";
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(item);
    return acc;
  }, {} as Record<string, FoodItem[]>);
}

function getHealthiestPerCategory(groupedItems: Record<string, FoodItem[]>): Record<string, FoodItem | null> {
  const result: Record<string, FoodItem | null> = {};
  
  for (const [category, items] of Object.entries(groupedItems)) {
    // First check if any item is marked as healthiest by AI
    const aiMarkedHealthiest = items.find(item => item.isHealthiest);
    if (aiMarkedHealthiest) {
      result[category] = aiMarkedHealthiest;
    } else {
      // Fallback: find the healthiest based on calories and protein ratio
      const healthiest = items.reduce((best, current) => {
        if (!best) return current;
        const bestScore = (best.protein || 0) / (best.calories || 1);
        const currentScore = (current.protein || 0) / (current.calories || 1);
        return currentScore > bestScore ? current : best;
      }, null as FoodItem | null);
      result[category] = healthiest;
    }
  }
  
  return result;
}

export function ResultsSection({ items }: ResultsSectionProps) {
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
  const [selectedItem, setSelectedItem] = useState<FoodItem | null>(null);

  const { groupedItems, healthiestItems, sortedCategories } = useMemo(() => {
    if (items.length === 0) return { groupedItems: {}, healthiestItems: {}, sortedCategories: [] };
    
    const grouped = groupByCategory(items);
    const healthiest = getHealthiestPerCategory(grouped);
    const categoryOrder = ["starters", "appetizer", "main_course", "main", "sides", "side", "desserts", "dessert", "beverages", "beverage", "other"];
    const sorted = Object.keys(grouped).sort(
      (a, b) => categoryOrder.indexOf(a) - categoryOrder.indexOf(b)
    );
    
    return { groupedItems: grouped, healthiestItems: healthiest, sortedCategories: sorted };
  }, [items]);

  if (items.length === 0) {
    return null;
  }

  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
  };

  const handleItemClick = (item: FoodItem) => {
    setSelectedItem(selectedItem?.name === item.name ? null : item);
  };

  return (
    <section className="w-full max-w-4xl mx-auto mt-10 animate-fade-in" aria-label="Menu analysis results">
      {/* Disclaimer */}
      <div className="flex items-start gap-2 p-4 rounded-xl bg-muted/50 border border-border/50 mb-6">
        <Info className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
        <p className="text-sm text-muted-foreground">
          Estimates are based on typical restaurant portions. Click any item for detailed macros.
        </p>
      </div>

      {/* Healthiest Options Summary */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          <Leaf className="w-6 h-6 text-primary" aria-hidden="true" />
          <h2 className="text-2xl font-display font-bold text-foreground">
            Healthiest Picks
          </h2>
        </div>
        <div className="grid gap-3">
          {sortedCategories.map(category => {
            const healthiest = healthiestItems[category];
            if (!healthiest) return null;
            
            return (
              <div 
                key={`healthiest-${category}`}
                className="bg-primary/5 border border-primary/20 rounded-xl p-4 cursor-pointer hover:bg-primary/10 transition-colors"
                onClick={() => handleItemClick(healthiest)}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-medium text-primary uppercase tracking-wide">
                      {categoryLabels[category] || category}
                    </span>
                    <h3 className="font-display font-semibold text-foreground mt-1">
                      {healthiest.name}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {healthiest.calories} cal • {healthiest.protein || 0}g protein
                    </p>
                  </div>
                  <Leaf className="w-5 h-5 text-primary" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Categories with all items */}
      {sortedCategories.map((category, categoryIndex) => {
        const categoryItems = groupedItems[category];
        const isExpanded = expandedCategories[category];
        
        return (
          <div key={category} className="mb-6">
            <button 
              onClick={() => toggleCategory(category)}
              className="w-full flex items-center justify-between p-4 bg-secondary/50 rounded-xl hover:bg-secondary transition-colors mb-3"
            >
              <h2 className="text-xl font-display font-bold text-foreground">
                {categoryLabels[category] || category} ({categoryItems.length})
              </h2>
              {isExpanded ? (
                <ChevronUp className="w-5 h-5 text-muted-foreground" />
              ) : (
                <ChevronDown className="w-5 h-5 text-muted-foreground" />
              )}
            </button>
            
            {isExpanded && (
              <div className="grid gap-3 animate-fade-in">
                {categoryItems.map((item, index) => (
                  <FoodItemCard
                    key={`${item.name}-${index}`}
                    item={item}
                    isHealthiest={healthiestItems[category]?.name === item.name}
                    isSelected={selectedItem?.name === item.name}
                    onClick={() => handleItemClick(item)}
                    index={categoryIndex * 10 + index}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}
