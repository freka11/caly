import { useCallback, useState, useRef } from "react";
import { Upload, Image as ImageIcon, X, Camera, Images } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface ImageUploaderProps {
  onImagesSelect: (files: File[], previews: string[]) => void;
  selectedImages: string[];
  onClear: () => void;
  onRemoveImage: (index: number) => void;
  isLoading?: boolean;
  currentImageIndex?: number;
}

export function ImageUploader({ onImagesSelect, selectedImages = [], onClear, onRemoveImage, isLoading, currentImageIndex = 0 }: ImageUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback((files: FileList | File[]) => {
    const imageFiles = Array.from(files).filter(file => file.type.startsWith("image/"));
    if (imageFiles.length === 0) return;

    const newPreviews: string[] = [];
    let loadedCount = 0;

    imageFiles.forEach((file, index) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        newPreviews[index] = event.target?.result as string;
        loadedCount++;
        if (loadedCount === imageFiles.length) {
          onImagesSelect(imageFiles, newPreviews);
        }
      };
      reader.readAsDataURL(file);
    });
  }, [onImagesSelect]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(e.target.files);
    }
    // Reset input value to allow selecting the same file again
    e.target.value = '';
  }, [handleFiles]);

  const openFileSelector = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const openCamera = useCallback(() => {
    cameraInputRef.current?.click();
  }, []);

  if (selectedImages.length > 0) {
    return (
      <div className="w-full max-w-4xl mx-auto animate-scale-in" role="region" aria-label="Uploaded menu images">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {selectedImages.map((image, index) => (
            <div 
              key={index} 
              className={cn(
                "relative rounded-2xl overflow-hidden shadow-elevated aspect-square transition-all duration-300",
                isLoading && index === currentImageIndex 
                  ? "border-2 border-primary ring-2 ring-primary/30" 
                  : isLoading && index < currentImageIndex
                  ? "border-2 border-green-500/50 opacity-75"
                  : "border-2 border-primary/20"
              )}
            >
              <img 
                src={image} 
                alt={`Uploaded menu image ${index + 1}`} 
                className="w-full h-full object-cover bg-card"
                loading="eager"
              />
              {/* Analyzing overlay */}
              {isLoading && index === currentImageIndex && (
                <div className="absolute inset-0 bg-background/60 flex items-center justify-center">
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
                    <span className="text-xs font-medium text-primary">Analyzing...</span>
                  </div>
                </div>
              )}
              {/* Completed overlay */}
              {isLoading && index < currentImageIndex && (
                <div className="absolute inset-0 bg-green-500/20 flex items-center justify-center">
                  <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                </div>
              )}
              {!isLoading && (
                <button
                  onClick={() => onRemoveImage(index)}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-foreground/80 text-background hover:bg-foreground transition-colors shadow-lg focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                  aria-label={`Remove image ${index + 1}`}
                  type="button"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
          
          {/* Add more images button */}
          {!isLoading && selectedImages.length < 5 && (
            <button
              onClick={openFileSelector}
              className="aspect-square rounded-2xl border-2 border-dashed border-border hover:border-primary/50 hover:bg-muted/50 transition-all flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-foreground"
              aria-label="Add more images"
              type="button"
            >
              <Images className="w-8 h-8" />
              <span className="text-sm font-medium">Add more</span>
            </button>
          )}
        </div>

        {/* Loading overlay with progress */}
        {isLoading && (
          <div className="mt-6 flex flex-col items-center gap-3" role="status" aria-live="polite">
            <div className="flex items-center gap-3 px-6 py-3 rounded-xl bg-primary/10 border border-primary/20">
              <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" aria-hidden="true" />
              <p className="text-primary font-medium">
                Analyzing image {currentImageIndex + 1} of {selectedImages.length}...
              </p>
              <span className="sr-only">Please wait while we analyze your menu</span>
            </div>
            {/* Progress bar */}
            <div className="w-full max-w-xs bg-muted rounded-full h-2 overflow-hidden">
              <div 
                className="h-full bg-primary transition-all duration-300 ease-out"
                style={{ width: `${((currentImageIndex + 0.5) / selectedImages.length) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Clear all button */}
        {!isLoading && (
          <div className="mt-4 flex justify-center">
            <Button
              onClick={onClear}
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-destructive gap-2"
            >
              <X className="w-4 h-4" />
              Clear all images
            </Button>
          </div>
        )}

        {/* Hidden inputs */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={handleFileSelect}
          className="hidden"
          aria-hidden="true"
        />
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto space-y-4">
      {/* Main drop zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={openFileSelector}
        className={cn(
          "relative w-full border-2 border-dashed rounded-2xl p-12 transition-all duration-300 cursor-pointer group focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2",
          isDragging 
            ? "border-primary bg-primary/5 scale-[1.02]" 
            : "border-border hover:border-primary/50 hover:bg-muted/50"
        )}
        role="button"
        tabIndex={0}
        aria-label="Upload menu images by clicking or dropping files"
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openFileSelector();
          }
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={handleFileSelect}
          className="hidden"
          aria-label="Upload menu image files"
          id="menu-upload"
        />
        
        <div className="flex flex-col items-center gap-4 pointer-events-none">
          <div className={cn(
            "w-20 h-20 rounded-2xl flex items-center justify-center transition-all duration-300",
            isDragging 
              ? "gradient-hero text-primary-foreground scale-110" 
              : "bg-secondary text-secondary-foreground group-hover:gradient-hero group-hover:text-primary-foreground"
          )}>
            {isDragging ? (
              <ImageIcon className="w-10 h-10" aria-hidden="true" />
            ) : (
              <Upload className="w-10 h-10" aria-hidden="true" />
            )}
          </div>
          
          <div className="text-center">
            <p className="text-lg font-semibold text-foreground">
              {isDragging ? "Drop your images here" : "Upload menu images"}
            </p>
            <p className="text-muted-foreground mt-1">
              Drag & drop or click to select (up to 5 images)
            </p>
          </div>
          
          <div className="flex items-center gap-2 text-sm text-muted-foreground" aria-label="Supported formats">
            <span className="px-3 py-1 rounded-full bg-muted">JPG</span>
            <span className="px-3 py-1 rounded-full bg-muted">PNG</span>
            <span className="px-3 py-1 rounded-full bg-muted">WEBP</span>
          </div>
        </div>
      </div>

      {/* Camera button */}
      <div className="flex justify-center">
        <Button
          onClick={openCamera}
          variant="outline"
          size="lg"
          className="gap-3 rounded-xl"
          type="button"
        >
          <Camera className="w-5 h-5" />
          Take Photo with Camera
        </Button>
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture
          onChange={handleFileSelect}
          className="hidden"
          aria-label="Take photo with camera"
        />
      </div>
    </div>
  );
}
