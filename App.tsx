
import React, { useState, useRef, useCallback } from 'react';
import { StitchedImage, StitchSettings, FitMode } from './types';
import { Button } from './components/Button';
import { generateImageMetadata } from './services/geminiService';

const App: React.FC = () => {
  const [images, setImages] = useState<StitchedImage[]>([]);
  const [settings, setSettings] = useState<StitchSettings>({
    columns: 5,
    gap: 10,
    padding: 20,
    backgroundColor: '#ffffff',
    fitMode: 'width',
    outputFormat: 'image/png',
    quality: 0.92
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiTitle, setAiTitle] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Explicitly cast the Array.from result to File[] to fix the 'unknown' or empty object type errors.
    const files: File[] = Array.from(e.target.files || []);
    if (files.length === 0) return;

    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const newImg: StitchedImage = {
            id: Math.random().toString(36).substr(2, 9),
            // 'file' is correctly captured here as a File object from the forEach loop.
            file,
            previewUrl: event.target?.result as string,
            width: img.width,
            height: img.height
          };
          setImages(prev => [...prev, newImg]);
        };
        img.src = event.target?.result as string;
      };
      // Read the file object; explicitly identified as File (which inherits from Blob).
      reader.readAsDataURL(file);
    });
    
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeImage = (id: string) => {
    setImages(prev => prev.filter(img => img.id !== id));
  };

  const moveImage = (index: number, direction: 'up' | 'down') => {
    const newImages = [...images];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newImages.length) return;
    [newImages[index], newImages[targetIndex]] = [newImages[targetIndex], newImages[index]];
    setImages(newImages);
  };

  const generateCollage = useCallback(async () => {
    if (images.length === 0) return;
    setIsGenerating(true);

    try {
      // Get AI Title if not already fetched or if context changed
      const title = await generateImageMetadata(images.map(img => img.previewUrl));
      setAiTitle(title);

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const { columns, gap, padding, backgroundColor } = settings;
      const rows = Math.ceil(images.length / columns);

      // Simple layout logic: find the max width/height to normalize
      // We will normalize all images to the same width for a clean grid
      const cellWidth = Math.max(...images.map(img => img.width));
      const cellHeight = Math.max(...images.map(img => img.height));

      const totalWidth = (columns * cellWidth) + ((columns - 1) * gap) + (padding * 2);
      const totalHeight = (rows * cellHeight) + ((rows - 1) * gap) + (padding * 2);

      canvas.width = totalWidth;
      canvas.height = totalHeight;

      // Draw background
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, totalWidth, totalHeight);

      // Load all images and draw
      const drawPromises = images.map((imgData, index) => {
        return new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            const row = Math.floor(index / columns);
            const col = index % columns;
            
            const x = padding + (col * (cellWidth + gap));
            const y = padding + (row * (cellHeight + gap));

            // Fit logic
            let drawWidth = cellWidth;
            let drawHeight = cellHeight;
            let offsetX = 0;
            let offsetY = 0;

            if (settings.fitMode === 'contain') {
               const scale = Math.min(cellWidth / imgData.width, cellHeight / imgData.height);
               drawWidth = imgData.width * scale;
               drawHeight = imgData.height * scale;
               offsetX = (cellWidth - drawWidth) / 2;
               offsetY = (cellHeight - drawHeight) / 2;
            } else if (settings.fitMode === 'width') {
               const scale = cellWidth / imgData.width;
               drawWidth = cellWidth;
               drawHeight = imgData.height * scale;
               offsetY = (cellHeight - drawHeight) / 2;
            } else if (settings.fitMode === 'height') {
               const scale = cellHeight / imgData.height;
               drawWidth = imgData.width * scale;
               drawHeight = cellHeight;
               offsetX = (cellWidth - drawWidth) / 2;
            }

            ctx.drawImage(img, x + offsetX, y + offsetY, drawWidth, drawHeight);
            resolve();
          };
          img.src = imgData.previewUrl;
        });
      });

      await Promise.all(drawPromises);

      // Trigger download
      const link = document.createElement('a');
      link.download = `${title || 'collage'}.${settings.outputFormat === 'image/png' ? 'png' : 'jpg'}`;
      link.href = canvas.toDataURL(settings.outputFormat, settings.quality);
      link.click();

    } catch (err) {
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  }, [images, settings]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <header className="mb-10 text-center">
        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
          Smart Image Stitcher
        </h1>
        <p className="text-slate-500 max-w-2xl mx-auto">
          Combine your photos into a perfect grid automatically. Customizable layouts, AI-suggested titles, and professional exports.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Settings & Upload */}
        <div className="lg:col-span-4 space-y-6">
          <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
              <span className="bg-indigo-100 text-indigo-600 p-1.5 rounded-lg mr-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"></path></svg>
              </span>
              Layout Settings
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Images per Row (1-5)</label>
                <input 
                  type="range" min="1" max="5" step="1"
                  value={settings.columns}
                  onChange={(e) => setSettings({...settings, columns: parseInt(e.target.value)})}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                <div className="flex justify-between text-xs text-slate-400 mt-1">
                  <span>1</span>
                  <span className="font-bold text-indigo-600">{settings.columns}</span>
                  <span>5</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Gap (px)</label>
                  <input 
                    type="number"
                    value={settings.gap}
                    onChange={(e) => setSettings({...settings, gap: parseInt(e.target.value) || 0})}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Padding (px)</label>
                  <input 
                    type="number"
                    value={settings.padding}
                    onChange={(e) => setSettings({...settings, padding: parseInt(e.target.value) || 0})}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Background Color</label>
                <div className="flex items-center gap-3">
                  <input 
                    type="color"
                    value={settings.backgroundColor}
                    onChange={(e) => setSettings({...settings, backgroundColor: e.target.value})}
                    className="w-10 h-10 p-1 rounded border border-slate-200 cursor-pointer"
                  />
                  <input 
                    type="text"
                    value={settings.backgroundColor}
                    onChange={(e) => setSettings({...settings, backgroundColor: e.target.value})}
                    className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Image Fitting</label>
                <select 
                  value={settings.fitMode}
                  onChange={(e) => setSettings({...settings, fitMode: e.target.value as StitchSettings['fitMode']})}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="width">Fill Width (Crop Height)</option>
                  <option value="height">Fill Height (Crop Width)</option>
                  <option value="contain">Contain (Keep Aspect)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Export Format</label>
                <div className="flex bg-slate-100 p-1 rounded-lg">
                  <button 
                    onClick={() => setSettings({...settings, outputFormat: 'image/png'})}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${settings.outputFormat === 'image/png' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500'}`}
                  >PNG</button>
                  <button 
                    onClick={() => setSettings({...settings, outputFormat: 'image/jpeg'})}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${settings.outputFormat === 'image/jpeg' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500'}`}
                  >JPEG</button>
                </div>
              </div>
            </div>
          </section>

          <Button 
            className="w-full shadow-lg shadow-indigo-200 h-12 text-lg" 
            onClick={generateCollage} 
            disabled={images.length === 0}
            isLoading={isGenerating}
          >
            Stitch & Download
          </Button>

          {aiTitle && (
            <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-xl text-xs text-indigo-700">
              <p className="font-bold mb-1 flex items-center">
                <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20"><path d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" fillRule="evenodd" clipRule="evenodd"></path></svg>
                AI Suggestion
              </p>
              Smart Filename: <span className="italic">"{aiTitle}"</span>
            </div>
          )}
        </div>

        {/* Right: Image Preview & Sorting */}
        <div className="lg:col-span-8">
          <div className="bg-white rounded-2xl border border-slate-200 min-h-[500px] flex flex-col shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-800">
                Image Collection <span className="text-slate-400 font-normal ml-2">({images.length})</span>
              </h3>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => setImages([])} disabled={images.length === 0}>
                  Clear All
                </Button>
                <Button variant="primary" size="sm" onClick={() => fileInputRef.current?.click()}>
                  Add Images
                </Button>
              </div>
            </div>

            <div className="flex-1 p-6">
              {images.length === 0 ? (
                <div 
                  className="h-full border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center p-12 text-center cursor-pointer hover:border-indigo-300 hover:bg-slate-50 transition-all"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <div className="w-16 h-16 bg-indigo-50 text-indigo-500 rounded-full flex items-center justify-center mb-4">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"></path></svg>
                  </div>
                  <h4 className="text-lg font-semibold text-slate-700 mb-1">Upload your images</h4>
                  <p className="text-slate-400 text-sm max-w-xs">
                    Drag and drop your files here or click to browse. Supports JPG, PNG, and WebP.
                  </p>
                </div>
              ) : (
                <div className={`grid gap-4`} style={{ gridTemplateColumns: `repeat(auto-fill, minmax(140px, 1fr))` }}>
                  {images.map((img, idx) => (
                    <div key={img.id} className="group relative bg-slate-50 rounded-xl border border-slate-100 p-2 hover:shadow-md transition-all">
                      <img 
                        src={img.previewUrl} 
                        className="w-full aspect-square object-cover rounded-lg mb-2 border border-slate-200"
                        alt={`Preview ${idx}`}
                      />
                      <div className="flex items-center justify-between px-1">
                        <span className="text-[10px] font-bold text-slate-400">#{idx + 1}</span>
                        <div className="flex gap-1">
                          <button 
                            onClick={() => moveImage(idx, 'up')}
                            disabled={idx === 0}
                            className="p-1 hover:bg-indigo-100 rounded text-slate-400 hover:text-indigo-600 disabled:opacity-30"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg>
                          </button>
                          <button 
                             onClick={() => moveImage(idx, 'down')}
                             disabled={idx === images.length - 1}
                             className="p-1 hover:bg-indigo-100 rounded text-slate-400 hover:text-indigo-600 disabled:opacity-30"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
                          </button>
                          <button 
                             onClick={() => removeImage(img.id)}
                             className="p-1 hover:bg-red-100 rounded text-slate-400 hover:text-red-600"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <input 
        type="file" 
        multiple 
        accept="image/*" 
        ref={fileInputRef} 
        onChange={handleFileUpload} 
        className="hidden" 
      />
      
      {/* Hidden canvas for rendering the output */}
      <canvas ref={canvasRef} className="hidden" />

      <footer className="mt-16 pt-8 border-t border-slate-200 text-center text-slate-400 text-sm">
        Built with React and Gemini AI &bull; Smart Stitching Engine v1.0
      </footer>
    </div>
  );
};

export default App;
