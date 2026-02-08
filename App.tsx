
import React, { useState, useRef, useCallback } from 'react';
import { AppStep, HeadshotStyle, GeneratedImage, AppMode, MediaFile } from './types';
import { STYLE_PRESETS } from './constants';
import { generateHeadshot, editHeadshot, analyzeImage, analyzeVideo } from './services/gemini';
import Markdown from 'react-markdown';

const App: React.FC = () => {
  // Headshot Studio States
  const [appMode, setAppMode] = useState<AppMode>('headshot_studio');
  const [headshotStep, setHeadshotStep] = useState<AppStep>('upload');
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [selectedStyle, setSelectedStyle] = useState<HeadshotStyle | null>(null);
  const [resultImage, setResultImage] = useState<GeneratedImage | null>(null);
  const [headshotIsProcessing, setHeadshotIsProcessing] = useState(false);
  const [editPrompt, setEditPrompt] = useState('');
  const [backgroundBlur, setBackgroundBlur] = useState(50); // Default blur intensity

  // Analysis States
  const [analysisMedia, setAnalysisMedia] = useState<MediaFile | null>(null);
  const [analysisQuery, setAnalysisQuery] = useState('');
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [analysisIsProcessing, setAnalysisIsProcessing] = useState(false);

  // Global States
  const [error, setError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const headshotFileInputRef = useRef<HTMLInputElement>(null);
  const analysisFileInputRef = useRef<HTMLInputElement>(null);

  const resetAllStates = useCallback(() => {
    // Headshot Studio
    setHeadshotStep('upload');
    setOriginalImage(null);
    setSelectedStyle(null);
    setResultImage(null);
    setHeadshotIsProcessing(false);
    setEditPrompt('');
    setBackgroundBlur(50);

    // Analysis
    setAnalysisMedia(null);
    setAnalysisQuery('');
    setAnalysisResult(null);
    setAnalysisIsProcessing(false);

    // Global
    setError(null);
    setShowSettings(false);
    setShowDeleteConfirm(false);
  }, []);


  // --- Headshot Studio Handlers ---
  const handleHeadshotFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setOriginalImage(reader.result as string);
        setHeadshotStep('style');
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerHeadshotUpload = () => headshotFileInputRef.current?.click();

  const handleStyleSelect = (style: HeadshotStyle) => {
    setSelectedStyle(style);
  };

  const handleGenerateHeadshot = async () => {
    if (!originalImage || !selectedStyle) return;

    setHeadshotStep('generating');
    setHeadshotIsProcessing(true);
    setError(null);

    try {
      const resultB64 = await generateHeadshot(originalImage, selectedStyle.prompt);
      setResultImage({ url: resultB64, base64: resultB64 });
      setHeadshotStep('result');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred during generation');
      setHeadshotStep('style');
    } finally {
      setHeadshotIsProcessing(false);
    }
  };

  const handleEditHeadshot = async () => {
    if (!resultImage) return;

    setHeadshotIsProcessing(true);
    setError(null);

    try {
      const editedB64 = await editHeadshot(resultImage.base64, editPrompt, backgroundBlur);
      setResultImage({ url: editedB64, base64: editedB64 });
      setEditPrompt('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred during editing');
    } finally {
      setHeadshotIsProcessing(false);
    }
  };

  const handleDeleteHeadshot = () => {
    if (confirm("Are you sure you want to delete this specific headshot?")) {
      setResultImage(null);
      setHeadshotStep('style');
    }
  };

  const handleSharePortrait = async () => {
    if (!resultImage || !resultImage.base64) {
      setError("No image available to share.");
      return;
    }

    if (navigator.share) {
      try {
        // Convert base64 data URL to Blob, then to File
        const response = await fetch(resultImage.base64);
        const blob = await response.blob();
        const filename = `perfect-pixel-portrait-${Date.now()}.png`; // Example filename

        const file = new File([blob], filename, { type: 'image/png' });

        await navigator.share({
          title: 'Perfect Pixel Studio Portrait',
          text: 'Check out my new professional headshot created with Perfect Pixel Studio!',
          files: [file], // Share the actual image file
        });
        console.log('Portrait shared successfully');
      } catch (err) {
        if ((err as Error).name === 'AbortError') {
          console.log('Share cancelled by user');
        } else {
          setError('Error sharing portrait: ' + (err as Error).message);
          console.error('Error sharing portrait:', err);
        }
      }
    } else {
      // Fallback for browsers that don't support Web Share API
      alert('Web Share API is not supported in this browser. You can download the image instead.');
    }
  };


  // --- Analysis Handlers ---
  const handleAnalysisFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement> | React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setError(null);
    const files = (e as React.ChangeEvent<HTMLInputElement>).target?.files || (e as React.DragEvent<HTMLDivElement>).dataTransfer?.files;

    if (files && files.length > 0) {
      const file = files[0];
      if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
        setError("Only image or video files are supported for analysis.");
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        setAnalysisMedia({
          dataUrl: reader.result as string,
          mimeType: file.type,
          name: file.name,
          type: file.type.startsWith('image/') ? 'image' : 'video'
        });
        setAnalysisResult(null); // Clear previous results
      };
      reader.readAsDataURL(file);
    }
  }, []);

  const triggerAnalysisUpload = () => analysisFileInputRef.current?.click();


  const handleAnalyze = async () => {
    if (!analysisMedia || !analysisQuery.trim()) {
      setError("Please upload media and enter a query to analyze.");
      return;
    }

    setAnalysisIsProcessing(true);
    setAnalysisResult(null);
    setError(null);

    try {
      let result = '';
      if (analysisMedia.type === 'image') {
        result = await analyzeImage(analysisMedia.dataUrl, analysisQuery);
      } else if (analysisMedia.type === 'video') {
        result = await analyzeVideo(analysisMedia.dataUrl, analysisQuery);
      }
      setAnalysisResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred during analysis');
    } finally {
      setAnalysisIsProcessing(false);
    }
  };

  // --- Global Handlers ---
  const handleDeleteAllData = () => {
    localStorage.clear();
    setHeadshotStep('deleted'); // Use headshotStep as a global 'deleted' indicator
    setShowDeleteConfirm(false);
    setShowSettings(false);
    resetAllStates(); // Full reset
  };

  if (headshotStep === 'deleted') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-[#020617] text-white animate-in fade-in duration-700">
        <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center text-red-500 mb-8 border border-red-500/30">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </div>
        <h1 className="text-4xl font-outfit font-bold mb-4">Studio Data Purged</h1>
        <p className="text-slate-400 text-center max-w-md mb-8">
          All your session assets, uploaded source files, and generated studio portraits have been permanently deleted.
        </p>
        <button 
          onClick={resetAllStates}
          className="px-8 py-3 accent-gradient text-white rounded-full font-bold hover:opacity-90 transition-all shadow-lg"
        >
          Open New Session
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center p-4 md:p-8">
      {/* Header */}
      <header className="w-full max-w-6xl flex justify-between items-center mb-8 relative z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 accent-gradient rounded-xl flex items-center justify-center text-white text-xl font-black">PP</div>
          <h1 className="text-2xl font-outfit font-bold tracking-tight text-white">Perfect Pixel <span className="text-slate-500 font-normal">Studio</span></h1>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={resetAllStates}
            className="text-slate-400 hover:text-white text-sm font-medium transition-colors hidden md:block"
          >
            New Session
          </button>
          <button 
            onClick={() => setShowSettings(!showSettings)}
            className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all border border-white/10"
            aria-label="Settings"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </header>

      {/* Mode Selector */}
      <div className="w-full max-w-2xl bg-white/5 rounded-full p-2 flex justify-around gap-2 mb-12 border border-white/10 shadow-xl">
        <button 
          onClick={() => { setAppMode('headshot_studio'); resetAllStates(); }}
          className={`flex-1 py-3 rounded-full text-sm font-semibold transition-all ${appMode === 'headshot_studio' ? 'accent-gradient text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
        >
          Headshot Studio
        </button>
        <button 
          onClick={() => { setAppMode('image_analysis'); resetAllStates(); }}
          className={`flex-1 py-3 rounded-full text-sm font-semibold transition-all ${appMode === 'image_analysis' ? 'accent-gradient text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
        >
          Image Analysis
        </button>
        <button 
          onClick={() => { setAppMode('video_analysis'); resetAllStates(); }}
          className={`flex-1 py-3 rounded-full text-sm font-semibold transition-all ${appMode === 'video_analysis' ? 'accent-gradient text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
        >
          Video Analysis
        </button>
      </div>


      {/* Settings Drawer */}
      <div className={`fixed inset-0 bg-black/80 backdrop-blur-md z-[60] transition-opacity duration-300 ${showSettings ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} onClick={() => setShowSettings(false)}>
        <div 
          className={`absolute right-0 top-0 bottom-0 w-full max-w-sm glass-effect bg-slate-950 shadow-2xl p-8 flex flex-col settings-drawer ${showSettings ? 'open' : ''}`}
          onClick={e => e.stopPropagation()}
        >
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-xl font-outfit font-bold">Studio Settings</h2>
            <button onClick={() => setShowSettings(false)} className="text-slate-500 hover:text-white">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="flex-grow">
            <p className="text-slate-400 text-sm mb-6">
              Perfect Pixel Studio is built on a "Private-by-Default" philosophy. Your biometric data and images are processed in a volatile session state.
            </p>
            
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <h3 className="font-bold text-sm mb-1">Session Data</h3>
                <p className="text-xs text-slate-500">Volatile storage active. No images are saved to cloud servers permanently.</p>
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-white/10">
            <h3 className="text-xs font-bold text-red-500 uppercase tracking-widest mb-4">Account Deletion</h3>
            <button 
              onClick={() => setShowDeleteConfirm(true)}
              className="w-full py-3 bg-red-500/10 hover:bg-red-600 text-red-500 hover:text-white border border-red-500/50 rounded-xl font-bold transition-all text-sm"
            >
              Purge All Session Data
            </button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 flex items-center justify-center z-[70] p-4 bg-black/90 backdrop-blur-sm">
          <div className="bg-[#020617] border border-red-500/30 p-8 rounded-3xl max-w-md w-full animate-in zoom-in-95">
            <h3 className="text-2xl font-outfit font-bold text-white mb-2">Final Data Purge?</h3>
            <p className="text-slate-400 mb-8">This will immediately delete all your current work-in-progress headshots and original source images. This cannot be undone.</p>
            <div className="flex flex-col gap-3">
              <button 
                onClick={handleDeleteAllData}
                className="w-full py-3 bg-red-600 hover:bg-red-500 text-white rounded-xl font-bold transition-all shadow-lg shadow-red-600/20"
              >
                Permanently Delete Everything
              </button>
              <button 
                onClick={() => setShowDeleteConfirm(false)}
                className="w-full py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl font-bold transition-all"
              >
                Back to Studio
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="w-full max-w-6xl flex-grow flex flex-col items-center">
        {error && (
          <div className="w-full bg-red-500/10 border border-red-500/50 text-red-500 p-4 rounded-xl mb-6 text-center animate-in slide-in-from-top-4">
            {error}
          </div>
        )}

        {/* --- HEADSHOT STUDIO MODE --- */}
        {appMode === 'headshot_studio' && (
          <>
            {/* Step 1: Upload */}
            {headshotStep === 'upload' && (
              <div className="w-full max-w-2xl text-center flex flex-col items-center py-12">
                <h2 className="text-5xl md:text-6xl font-outfit font-bold mb-6 text-white leading-tight">
                  The Future of <span className="text-accent-gradient">Portraits.</span>
                </h2>
                <p className="text-slate-400 text-xl mb-12 max-w-lg">
                  Upload a casual photo and watch our AI studio craft your perfect professional identity.
                </p>
                
                <div 
                  onClick={triggerHeadshotUpload}
                  className="w-full aspect-video md:w-[400px] md:h-[400px] border-2 border-dashed border-emerald-500/20 rounded-[40px] flex flex-col items-center justify-center p-8 glass-effect cursor-pointer hover:border-emerald-500/50 transition-all group relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-emerald-500/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  <div className="w-20 h-20 accent-gradient rounded-3xl flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform shadow-xl">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                  </div>
                  <p className="text-white text-xl font-bold">Import Source Photo</p>
                  <p className="text-slate-500 text-sm mt-2">RAW, JPEG, PNG supported</p>
                  <input 
                    type="file" 
                    ref={headshotFileInputRef} 
                    onChange={handleHeadshotFileUpload} 
                    className="hidden" 
                    accept="image/*"
                  />
                </div>
                
                <div className="mt-16 flex items-center gap-8 text-slate-500 opacity-50 grayscale">
                  <span className="font-bold tracking-widest text-xs uppercase">Studio Standards:</span>
                  <span className="text-sm font-medium">8K Resolution</span>
                  <span className="text-sm font-medium">Neural Lighting</span>
                  <span className="text-sm font-medium">Privacy Protected</span>
                </div>
              </div>
            )}

            {/* Step 2: Style Selection */}
            {headshotStep === 'style' && (
              <div className="w-full flex flex-col items-center animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="text-center mb-12">
                  <h2 className="text-4xl font-outfit font-bold mb-3 text-white">Select Your Photography Style</h2>
                  <p className="text-slate-500">Choose from our curated library of studio "Photography Ideas" for your portrait.</p>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 w-full mb-16">
                  {STYLE_PRESETS.map((style) => (
                    <div 
                      key={style.id}
                      onClick={() => handleStyleSelect(style)}
                      className={`
                        glass-effect rounded-[32px] overflow-hidden cursor-pointer transition-all border-2 group
                        ${selectedStyle?.id === style.id ? 'border-emerald-500 ring-8 ring-emerald-500/10 scale-[1.03]' : 'border-white/5 hover:border-slate-700'}
                      `}
                    >
                      <div className="aspect-square w-full relative">
                        <img src={style.thumbnail} alt={style.name} className="w-full h-full object-cover grayscale-[0.3] group-hover:grayscale-0 transition-all duration-500" />
                        <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-xl rounded-2xl w-10 h-10 flex items-center justify-center text-2xl border border-white/10">
                          {style.icon}
                        </div>
                      </div>
                      <div className="p-6">
                        <h3 className="text-xl font-bold text-white mb-2">{style.name}</h3>
                        <p className="text-slate-500 text-sm leading-relaxed">{style.description}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="fixed bottom-8 left-0 right-0 flex justify-center z-50 pointer-events-none">
                  <button 
                    onClick={handleGenerateHeadshot}
                    disabled={!selectedStyle}
                    className={`
                      px-12 py-5 rounded-2xl font-bold text-lg transition-all pointer-events-auto shadow-2xl
                      ${selectedStyle 
                        ? 'accent-gradient text-white hover:scale-105 active:scale-95 shadow-emerald-500/20' 
                        : 'bg-slate-900 text-slate-700 cursor-not-allowed border border-white/5'}
                    `}
                  >
                    Generate Studio Portrait
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Generating */}
            {headshotStep === 'generating' && (
              <div className="w-full max-w-md flex flex-col items-center text-center py-20">
                <div className="relative mb-12">
                  <div className="w-64 h-80 rounded-[40px] overflow-hidden glass-effect shimmer relative z-10">
                    <div className="w-full h-full bg-slate-900/50"></div>
                  </div>
                  <div className="absolute -inset-4 accent-gradient rounded-[48px] blur-3xl opacity-20 animate-pulse"></div>
                </div>
                <h2 className="text-3xl font-outfit font-bold mb-4 text-white">Developing Negatives...</h2>
                <p className="text-slate-500 leading-relaxed">Our neural studio is mapping facial topography and applying high-fidelity texture reconstructions.</p>
                
                <div className="mt-12 w-full max-w-xs h-1.5 bg-slate-900 rounded-full overflow-hidden">
                  <div className="h-full accent-gradient animate-[shimmer_2s_infinite]"></div>
                </div>
              </div>
            )}

            {/* Step 4: Result & Edit */}
            {headshotStep === 'result' && resultImage && (
              <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-16 items-start animate-in zoom-in-95 duration-700">
                <div className="flex flex-col items-center">
                  <div className="w-full max-w-md rounded-[48px] overflow-hidden shadow-[0_0_80px_rgba(16,185,129,0.15)] border border-white/10 group relative">
                    <img src={resultImage.url} alt="Result" className="w-full h-auto" />
                    {headshotIsProcessing && (
                      <div className="absolute inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center">
                        <div className="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                      </div>
                    )}
                    <div className="absolute top-6 right-6 flex gap-3">
                      <button 
                        onClick={handleDeleteHeadshot}
                        className="w-12 h-12 bg-red-500/90 backdrop-blur-xl rounded-2xl flex items-center justify-center text-white hover:bg-red-600 transition-all shadow-xl border border-white/10"
                        title="Delete Portrait"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  <div className="mt-10 flex gap-4">
                    <a 
                      href={resultImage.url} 
                      download="perfect-pixel-portrait.png"
                      className="px-10 py-4 accent-gradient text-white rounded-2xl font-bold transition-all shadow-xl hover:scale-105 active:scale-95"
                    >
                      Download Master File
                    </a>
                    <button 
                      onClick={handleSharePortrait}
                      className="px-10 py-4 bg-blue-600 text-white rounded-2xl font-bold transition-all shadow-xl hover:scale-105 active:scale-95 flex items-center gap-2"
                      title="Share Portrait"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.314l4.94 2.47a3 3 0 10.832-1.664l-1.025-.512a3 3 0 00-1.287-1.287l1.022-.511A3 3 0 0015 8z" />
                      </svg>
                      Share Portrait
                    </button>
                  </div>
                </div>

                <div className="glass-effect p-10 rounded-[40px] flex flex-col gap-8 border border-white/5">
                  <div>
                    <h3 className="text-3xl font-outfit font-bold mb-3 text-white">Retouching Console</h3>
                    <p className="text-slate-500 leading-relaxed">
                      Apply specific photography adjustments to your portrait using natural language instructions.
                    </p>
                  </div>

                  <div className="space-y-6">
                    {/* Background Blur Slider */}
                    <div className="flex flex-col gap-3">
                      <label htmlFor="blur-slider" className="text-xs font-bold text-slate-600 uppercase tracking-[0.2em]">Background Blur</label>
                      <div className="flex items-center gap-4">
                        <input
                          id="blur-slider"
                          type="range"
                          min="0"
                          max="100"
                          step="5"
                          value={backgroundBlur}
                          onChange={(e) => setBackgroundBlur(Number(e.target.value))}
                          className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-slate-800 accent-emerald-500"
                          aria-label="Background Blur Intensity"
                        />
                        <span className="text-white text-lg font-bold w-12 text-right">{backgroundBlur}%</span>
                      </div>
                    </div>

                    {/* Adjustment Request Textarea */}
                    <div className="flex flex-col gap-3">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-[0.2em]">Additional Retouch Command</label>
                      <textarea 
                        value={editPrompt}
                        onChange={(e) => setEditPrompt(e.target.value)}
                        placeholder="e.g., 'Enhance the eye catchlights', 'Switch the background to a darker wood', 'Adjust the tie color to navy'..."
                        className="w-full bg-slate-950 border border-white/10 rounded-[24px] p-6 text-white placeholder:text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all min-h-[140px] text-lg"
                      />
                    </div>
                    
                    <button 
                      onClick={handleEditHeadshot}
                      disabled={headshotIsProcessing || (!editPrompt.trim() && backgroundBlur === 50)} // Enable if prompt is not empty OR blur has changed from default
                      className="w-full py-5 bg-white text-slate-950 disabled:bg-slate-900 disabled:text-slate-700 rounded-[24px] font-bold text-lg transition-all flex items-center justify-center gap-3"
                    >
                      {headshotIsProcessing ? (
                        <>
                          <div className="w-5 h-5 border-3 border-slate-400 border-t-slate-950 rounded-full animate-spin"></div>
                          Retouching in Progress...
                        </>
                      ) : (
                        'Run Studio Retouch'
                      )}
                    </button>
                  </div>

                  <div className="pt-8 border-t border-white/5">
                    <h4 className="text-xs font-bold text-slate-600 uppercase tracking-[0.2em] mb-5">Retouching Presets</h4>
                    <div className="flex flex-wrap gap-3">
                      {[
                        "Golden Hour Glow",
                        "Matte Professional",
                        "Sharpen Details",
                        "Lush Studio Bokeh",
                        "Classic B&W Filter"
                      ].map((preset) => (
                        <button 
                          key={preset}
                          onClick={() => setEditPrompt(preset)}
                          className="px-5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl text-sm text-slate-400 hover:text-white transition-all"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* --- IMAGE ANALYSIS MODE --- */}
        {appMode === 'image_analysis' && (
          <div className="w-full max-w-4xl flex flex-col items-center animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-4xl font-outfit font-bold mb-3 text-white">Image Analysis</h2>
            <p className="text-slate-500 mb-12 text-center max-w-lg">Upload an image and ask Gemini Pro to analyze its content.</p>

            <div 
              onClick={triggerAnalysisUpload}
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleAnalysisFileUpload}
              className="w-full aspect-video md:w-[600px] md:h-[400px] border-2 border-dashed border-emerald-500/20 rounded-[40px] flex flex-col items-center justify-center p-8 glass-effect cursor-pointer hover:border-emerald-500/50 transition-all group relative overflow-hidden mb-8"
            >
              <div className="absolute inset-0 bg-emerald-500/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              {analysisMedia?.type === 'image' && analysisMedia.dataUrl ? (
                <img src={analysisMedia.dataUrl} alt="Uploaded for analysis" className="max-h-full max-w-full object-contain rounded-3xl" />
              ) : (
                <>
                  <div className="w-20 h-20 accent-gradient rounded-3xl flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform shadow-xl">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                  </div>
                  <p className="text-white text-xl font-bold">Upload Image</p>
                  <p className="text-slate-500 text-sm mt-2">Drag & drop or click to browse (JPEG, PNG)</p>
                </>
              )}
              <input 
                type="file" 
                ref={analysisFileInputRef} 
                onChange={handleAnalysisFileUpload} 
                className="hidden" 
                accept="image/jpeg,image/png"
              />
            </div>

            <div className="w-full max-w-lg glass-effect p-8 rounded-[40px] flex flex-col gap-6 border border-white/5">
              <div className="flex flex-col gap-3">
                <label className="text-xs font-bold text-slate-600 uppercase tracking-[0.2em]">Analysis Query</label>
                <textarea 
                  value={analysisQuery}
                  onChange={(e) => setAnalysisQuery(e.target.value)}
                  placeholder="e.g., 'Describe the scene in detail', 'Identify all objects', 'What is the person doing?'"
                  className="w-full bg-slate-950 border border-white/10 rounded-[24px] p-6 text-white placeholder:text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all min-h-[100px] text-lg"
                />
              </div>
              <button 
                onClick={handleAnalyze}
                disabled={!analysisMedia || !analysisQuery.trim() || analysisIsProcessing}
                className="w-full py-5 bg-white text-slate-950 disabled:bg-slate-900 disabled:text-slate-700 rounded-[24px] font-bold text-lg transition-all flex items-center justify-center gap-3"
              >
                {analysisIsProcessing ? (
                  <>
                    <div className="w-5 h-5 border-3 border-slate-400 border-t-slate-950 rounded-full animate-spin"></div>
                    Analyzing Image...
                  </>
                ) : (
                  'Run Image Analysis'
                )}
              </button>
            </div>

            {analysisResult && (
              <div className="w-full max-w-lg glass-effect p-8 rounded-[40px] mt-8 border border-white/5 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <h3 className="text-xl font-outfit font-bold mb-4 text-white">Analysis Result:</h3>
                <div className="text-slate-300 prose prose-invert max-w-none">
                  <Markdown>{analysisResult}</Markdown>
                </div>
              </div>
            )}
          </div>
        )}

        {/* --- VIDEO ANALYSIS MODE --- */}
        {appMode === 'video_analysis' && (
          <div className="w-full max-w-4xl flex flex-col items-center animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-4xl font-outfit font-bold mb-3 text-white">Video Analysis</h2>
            <p className="text-slate-500 mb-12 text-center max-w-lg">Upload a video and ask Gemini Pro to analyze its content, events, and context.</p>

            <div 
              onClick={triggerAnalysisUpload}
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleAnalysisFileUpload}
              className="w-full aspect-video md:w-[600px] md:h-[400px] border-2 border-dashed border-emerald-500/20 rounded-[40px] flex flex-col items-center justify-center p-8 glass-effect cursor-pointer hover:border-emerald-500/50 transition-all group relative overflow-hidden mb-8"
            >
              <div className="absolute inset-0 bg-emerald-500/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              {analysisMedia?.type === 'video' && analysisMedia.dataUrl ? (
                <video controls src={analysisMedia.dataUrl} className="max-h-full max-w-full object-contain rounded-3xl" />
              ) : (
                <>
                  <div className="w-20 h-20 accent-gradient rounded-3xl flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform shadow-xl">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <p className="text-white text-xl font-bold">Upload Video</p>
                  <p className="text-slate-500 text-sm mt-2">Drag & drop or click to browse (MP4, WebM)</p>
                </>
              )}
              <input 
                type="file" 
                ref={analysisFileInputRef} 
                onChange={handleAnalysisFileUpload} 
                className="hidden" 
                accept="video/mp4,video/webm"
              />
            </div>

            <div className="w-full max-w-lg glass-effect p-8 rounded-[40px] flex flex-col gap-6 border border-white/5">
              <div className="flex flex-col gap-3">
                <label className="text-xs font-bold text-slate-600 uppercase tracking-[0.2em]">Analysis Query</label>
                <textarea 
                  value={analysisQuery}
                  onChange={(e) => setAnalysisQuery(e.target.value)}
                  placeholder="e.g., 'Summarize the main events', 'Identify all people and objects', 'What is the mood of the video?'"
                  className="w-full bg-slate-950 border border-white/10 rounded-[24px] p-6 text-white placeholder:text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all min-h-[100px] text-lg"
                />
              </div>
              <button 
                onClick={handleAnalyze}
                disabled={!analysisMedia || !analysisQuery.trim() || analysisIsProcessing}
                className="w-full py-5 bg-white text-slate-950 disabled:bg-slate-900 disabled:text-slate-700 rounded-[24px] font-bold text-lg transition-all flex items-center justify-center gap-3"
              >
                {analysisIsProcessing ? (
                  <>
                    <div className="w-5 h-5 border-3 border-slate-400 border-t-slate-950 rounded-full animate-spin"></div>
                    Analyzing Video...
                  </>
                ) : (
                  'Run Video Analysis'
                )}
              </button>
            </div>

            {analysisResult && (
              <div className="w-full max-w-lg glass-effect p-8 rounded-[40px] mt-8 border border-white/5 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <h3 className="text-xl font-outfit font-bold mb-4 text-white">Analysis Result:</h3>
                <div className="text-slate-300 prose prose-invert max-w-none">
                  <Markdown>{analysisResult}</Markdown>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="w-full max-w-6xl py-12 mt-20 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-8 text-slate-600 text-sm">
        <div className="flex flex-col items-center md:items-start gap-2">
          <p className="font-bold text-slate-400">Perfect Pixel Studio v2.5</p>
          <p>&copy; 2025 Neural Labs Inc. All Rights Reserved.</p>
        </div>
        <div className="flex gap-10">
          <button onClick={() => setShowSettings(true)} className="hover:text-emerald-500 transition-colors font-medium">Privacy Vault</button>
          <a href="#" className="hover:text-emerald-500 transition-colors font-medium">Studio Access</a>
          <a href="#" className="hover:text-emerald-500 transition-colors font-medium">Terms</a>
        </div>
      </footer>
    </div>
  );
};

export default App;
