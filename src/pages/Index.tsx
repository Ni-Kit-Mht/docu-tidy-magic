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