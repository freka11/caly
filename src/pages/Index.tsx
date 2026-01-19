import { useState, useCallback } from "react";
import { Header } from "@/components/Header";
import { ImageUploader } from "@/components/ImageUploader";
import { ResultsSection, FoodItem } from "@/components/ResultsSection";
import { Button } from "@/components/ui/button";
import { Sparkles, AlertTriangle, RefreshCw, UtensilsCrossed, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

type AnalysisMode = "menu" | "food";

const Index = () => {
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [results, setResults] = useState<FoodItem[]>([]);
  const [error, setError] = useState<string | undefined>();
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>("menu");
  const [portionSize, setPortionSize] = useState<string>("");
  const [cookingMethod, setCookingMethod] = useState<string>("");
  const { toast } = useToast();

  const handleImagesSelect = useCallback((files: File[], previews: string[]) => {
    setSelectedFiles(prev => {
      const combined = [...prev, ...files];
      return combined.slice(0, 5); // Max 5 images
    });
    setSelectedImages(prev => {
      const combined = [...prev, ...previews];
      return combined.slice(0, 5); // Max 5 images
    });
    setResults([]);
    setError(undefined);
  }, []);

  const handleRemoveImage = useCallback((index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index));
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  }, []);

  const handleClear = useCallback(() => {
    setSelectedImages([]);
    setSelectedFiles([]);
    setResults([]);
    setError(undefined);
  }, []);

  const handleModeChange = useCallback((mode: AnalysisMode) => {
    setAnalysisMode(mode);
    // Clear everything when switching modes
    handleClear();
    // Reset context options
    setPortionSize("");
    setCookingMethod("");
  }, [handleClear]);

  const analyzeImages = useCallback(async () => {
    if (selectedImages.length === 0) return;

    setIsLoading(true);
    setError(undefined);
    setCurrentImageIndex(0);

    try {
      const allItems: FoodItem[] = [];
      
      for (let i = 0; i < selectedImages.length; i++) {
        setCurrentImageIndex(i);
        const image = selectedImages[i];
        
        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze-menu`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
            },
            body: JSON.stringify({ 
              image, 
              mode: analysisMode,
              context: analysisMode === "food" ? {
                portionSize: portionSize || undefined,
                cookingMethod: cookingMethod || undefined,
              } : undefined,
            }),
          }
        );

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          
          if (response.status === 429) {
            throw new Error("Too many requests. Please wait a moment and try again.");
          }
          if (response.status === 402) {
            throw new Error("Service temporarily unavailable. Please try again later.");
          }
          
          throw new Error(errorData.error || "Failed to analyze. Please try again.");
        }

        const data = await response.json();
        if (data.items && data.items.length > 0) {
          allItems.push(...data.items);
        }
      }
      
      if (allItems.length === 0) {
        const noItemsMsg = analysisMode === "menu" 
          ? "No menu items found in the images. Please try clearer photos."
          : "No food detected in the images. Please try clearer photos.";
        throw new Error(noItemsMsg);
      }
      
      // Remove duplicates based on name similarity
      const uniqueItems = allItems.reduce((acc: FoodItem[], item) => {
        const exists = acc.some(existing => 
          existing.name.toLowerCase().trim() === item.name.toLowerCase().trim()
        );
        if (!exists) acc.push(item);
        return acc;
      }, []);
      
      setResults(uniqueItems);
      
      const itemType = analysisMode === "menu" ? "menu items" : "food items";
      toast({
        title: "Analysis complete!",
        description: `Found ${uniqueItems.length} ${itemType} from ${selectedImages.length} image${selectedImages.length > 1 ? 's' : ''}`,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      setError(message);
      toast({
        title: "Analysis failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [selectedImages, analysisMode, portionSize, cookingMethod, toast]);

  const handleRetry = useCallback(() => {
    setError(undefined);
    analyzeImages();
  }, [analyzeImages]);

  const modeLabels = {
    menu: {
      title: "Menu Analysis",
      description: "Upload photos of restaurant menus to get calorie estimates for each dish.",
      buttonText: "Analyze Menu",
      clearText: "Analyze Another Menu",
      icon: FileText,
    },
    food: {
      title: "Food Analysis", 
      description: "Upload photos of actual food to estimate calories and macros directly.",
      buttonText: "Analyze Food",
      clearText: "Analyze More Food",
      icon: UtensilsCrossed,
    },
  };

  const currentMode = modeLabels[analysisMode];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container pb-20">
        {/* Hero Section */}
        <section className="text-center py-12 animate-fade-in">
          <h1 className="text-4xl md:text-5xl font-display font-bold text-foreground mb-4">
            Know Your Calories
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
            {currentMode.description}
          </p>

          {/* Mode Toggle */}
          <div className="flex justify-center gap-2 mb-8">
            <Button
              variant={analysisMode === "menu" ? "default" : "outline"}
              onClick={() => handleModeChange("menu")}
              className={cn(
                "gap-2 transition-all",
                analysisMode === "menu" && "shadow-md"
              )}
              disabled={isLoading}
            >
              <FileText className="w-4 h-4" />
              Menu Photos
            </Button>
            <Button
              variant={analysisMode === "food" ? "default" : "outline"}
              onClick={() => handleModeChange("food")}
              className={cn(
                "gap-2 transition-all",
                analysisMode === "food" && "shadow-md"
              )}
              disabled={isLoading}
            >
              <UtensilsCrossed className="w-4 h-4" />
              Food Photos
            </Button>
          </div>

          {/* Context Options for Food Mode */}
          {analysisMode === "food" && (
            <div className="flex flex-wrap justify-center gap-4 mt-6 animate-fade-in">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="portion-size" className="text-sm text-muted-foreground">
                  Portion Size (optional)
                </Label>
                <Select value={portionSize} onValueChange={setPortionSize}>
                  <SelectTrigger id="portion-size" className="w-[160px]">
                    <SelectValue placeholder="Not specified" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="small">Small</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="large">Large</SelectItem>
                    <SelectItem value="extra-large">Extra Large</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="cooking-method" className="text-sm text-muted-foreground">
                  Cooking Method (optional)
                </Label>
                <Select value={cookingMethod} onValueChange={setCookingMethod}>
                  <SelectTrigger id="cooking-method" className="w-[160px]">
                    <SelectValue placeholder="Not specified" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="grilled">Grilled</SelectItem>
                    <SelectItem value="fried">Fried</SelectItem>
                    <SelectItem value="baked">Baked</SelectItem>
                    <SelectItem value="steamed">Steamed</SelectItem>
                    <SelectItem value="raw">Raw</SelectItem>
                    <SelectItem value="sauteed">Sautéed</SelectItem>
                    <SelectItem value="boiled">Boiled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </section>

        {/* Upload Section */}
        <section className="mb-8" aria-label="Image upload">
          <ImageUploader
            onImagesSelect={handleImagesSelect}
            selectedImages={selectedImages}
            onClear={handleClear}
            onRemoveImage={handleRemoveImage}
            isLoading={isLoading}
            currentImageIndex={currentImageIndex}
          />
        </section>

        {/* Error State with Retry */}
        {error && selectedImages.length > 0 && (
          <div className="flex flex-col items-center gap-4 animate-fade-in mb-8">
            <div className="flex items-center gap-3 p-4 rounded-xl bg-destructive/10 border border-destructive/20 max-w-md">
              <AlertTriangle className="w-5 h-5 text-destructive shrink-0" />
              <p className="text-sm text-destructive">{error}</p>
            </div>
            <Button 
              onClick={handleRetry}
              variant="outline"
              className="gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Try Again
            </Button>
          </div>
        )}

        {/* Analyze Button */}
        {selectedImages.length > 0 && !isLoading && results.length === 0 && !error && (
          <div className="flex justify-center animate-scale-in">
            <Button 
              onClick={analyzeImages}
              size="lg"
              className="gradient-hero text-primary-foreground font-semibold text-lg px-8 py-6 rounded-xl shadow-elevated hover:opacity-90 transition-opacity"
              aria-label={`Analyze ${selectedImages.length} ${analysisMode} image${selectedImages.length > 1 ? 's' : ''}`}
            >
              <Sparkles className="w-5 h-5 mr-2" aria-hidden="true" />
              {selectedImages.length > 1 ? `Analyze ${selectedImages.length} Images` : currentMode.buttonText}
            </Button>
          </div>
        )}

        {/* Results Section */}
        {!error && <ResultsSection items={results} />}

        {/* New Analysis Button after results */}
        {results.length > 0 && !isLoading && (
          <div className="flex justify-center mt-8">
            <Button 
              onClick={handleClear}
              variant="outline"
              size="lg"
              className="gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              {currentMode.clearText}
            </Button>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-6">
        <div className="container text-center text-sm text-muted-foreground">
          <p>
            Calorie and macro estimates are approximate. For medical dietary needs, consult a healthcare professional.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
