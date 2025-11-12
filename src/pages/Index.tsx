import { useState } from "react";
import { ImageUploader } from "@/components/ImageUploader";
import { ImageEditor } from "@/components/ImageEditor";
import { FileCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

const Index = () => {
  const [uploadedImage, setUploadedImage] = useState<File | null>(null);

  const handleImageUpload = (file: File) => {
    setUploadedImage(file);
  };

  const handleReset = () => {
    setUploadedImage(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <div className="max-w-7xl mx-auto px-4 py-8 md:py-12">
        <div className="space-y-8">
          {/* Header */}
          <header className="text-center space-y-4 mb-12">
            <div className="flex justify-center mb-4">
              <div className="relative">
                <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full"></div>
                <div className="relative p-4 bg-gradient-to-br from-primary/10 to-accent/10 rounded-2xl backdrop-blur-sm border border-primary/20">
                  <FileCheck className="w-12 h-12 text-primary" />
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <h1 className="text-4xl md:text-5xl font-bold text-foreground tracking-tight">
                Document Scanner & Corrector
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
                Upload, correct perspective, and fit your documents to standard paper sizes
              </p>
            </div>

            {/* Features */}
            <div className="flex flex-wrap justify-center gap-4 mt-8">
              <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20">
                <Sparkles className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium">Auto-detect corners</span>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-accent/10 border border-accent/20">
                <Sparkles className="w-4 h-4 text-accent" />
                <span className="text-sm font-medium">Perspective correction</span>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-scan-success/10 border border-scan-success/20">
                <Sparkles className="w-4 h-4 text-scan-success" />
                <span className="text-sm font-medium">High-quality output</span>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main>
            {!uploadedImage ? (
              <ImageUploader onImageUpload={handleImageUpload} />
            ) : (
              <ImageEditor imageFile={uploadedImage} onReset={handleReset} />
            )}
          </main>

          {/* Footer */}
          {!uploadedImage && (
            <footer className="text-center pt-12">
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Supports JPG, PNG, and WEBP formats • All processing happens in your browser
                </p>
                <div className="flex justify-center gap-2 text-xs text-muted-foreground">
                  <span>✓ No data uploaded</span>
                  <span>•</span>
                  <span>✓ Privacy friendly</span>
                  <span>•</span>
                  <span>✓ Free to use</span>
                </div>
              </div>
            </footer>
          )}
        </div>
      </div>
    </div>
  );
};

export default Index;