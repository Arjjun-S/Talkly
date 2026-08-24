import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  getAlignmentConfig,
  saveAlignmentConfig,
  exportAlignmentConfig,
  parseImportedConfig,
  CharacterAlignmentConfig,
  AssetLayerKey,
  TransformConfig,
} from '../../utils/alignmentStorage';
import { Character, CharacterRef, ExpressionState } from '../Character/Character';
import {
  Save,
  Download,
  Upload,
  Copy,
  RotateCcw,
  Eye,
  EyeOff,
  Maximize2,
  ZoomIn,
  ZoomOut,
  Grid,
  Crosshair,
  ArrowLeft,
  Check,
  Sparkles,
  Sliders,
  Layers,
  ArrowUp,
} from 'lucide-react';

const LAYER_INFO: Array<{ key: AssetLayerKey; label: string; icon: string; src: string; defaultOrigin: string }> = [
  { key: 'faceBody', label: 'Face & Body', icon: '🧑', src: '/character/face-body.svg', defaultOrigin: '200px 200px' },
  { key: 'eyes', label: 'Eyes', icon: '👁️', src: '/character/eyes.svg', defaultOrigin: '200px 140px' },
  { key: 'eyebrows', label: 'Eyebrows', icon: '🤨', src: '/character/eyebrows.svg', defaultOrigin: '200px 118px' },
  { key: 'mouthClosed', label: 'Closed Mouth', icon: '👄', src: '/character/mouth-closed.svg', defaultOrigin: '200px 218px' },
  { key: 'mouthTalking', label: 'Talking Mouth', icon: '🗣️', src: '/character/mouth-talking.svg', defaultOrigin: '200px 218px' },
];

export const AlignPage: React.FC = () => {
  // Saved alignment config single source of truth
  const [config, setConfig] = useState<CharacterAlignmentConfig>(getAlignmentConfig());
  const [selectedLayer, setSelectedLayer] = useState<AssetLayerKey>('eyes');

  // Explicit stacking order / zIndex mapping
  const [layerZIndices, setLayerZIndices] = useState<Record<AssetLayerKey, number>>({
    faceBody: 10,
    eyes: 20,
    eyebrows: 25,
    mouthClosed: 30,
    mouthTalking: 31,
  });

  // Layer visibility toggles (editor state, not saved config)
  const [visibility, setVisibility] = useState<Record<AssetLayerKey, boolean>>({
    faceBody: true,
    eyes: true,
    eyebrows: true,
    mouthClosed: true,
    mouthTalking: false, // Closed mouth visible by default in editor
  });

  // Canvas zoom & editor view settings
  const [zoom, setZoom] = useState<number>(1.0);
  const [showGuides, setShowGuides] = useState<boolean>(true);
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [snapToCenter, setSnapToCenter] = useState<boolean>(true);

  // Status banners
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<boolean>(false);

  // Animation test panel state
  const characterRef = useRef<CharacterRef>(null);
  const [testExpression, setTestExpression] = useState<ExpressionState>('idle');
  const [isTestTalking, setIsTestTalking] = useState<boolean>(false);
  const [showAnimationPreview, setShowAnimationPreview] = useState<boolean>(false);

  // Canvas drag references
  const canvasRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef<boolean>(false);
  const dragStartPos = useRef<{ x: number; y: number; initialAssetX: number; initialAssetY: number }>({
    x: 0,
    y: 0,
    initialAssetX: 0,
    initialAssetY: 0,
  });

  const currentTransform = config[selectedLayer];

  // Helper to update transform parameters for active selected layer
  const updateSelectedTransform = useCallback(
    (updates: Partial<TransformConfig>) => {
      setConfig((prev) => {
        const current = prev[selectedLayer];
        let newX = updates.x !== undefined ? updates.x : current.x;
        let newY = updates.y !== undefined ? updates.y : current.y;

        if (snapToCenter) {
          if (Math.abs(newX) < 2) newX = 0;
          if (Math.abs(newY) < 2) newY = 0;
        }

        return {
          ...prev,
          [selectedLayer]: {
            ...current,
            ...updates,
            x: Math.round(newX * 10) / 10,
            y: Math.round(newY * 10) / 10,
            scale: updates.scale !== undefined ? Math.round(updates.scale * 100) / 100 : current.scale,
            rotation: updates.rotation !== undefined ? Math.round(updates.rotation) : current.rotation,
          },
        };
      });
    },
    [selectedLayer, snapToCenter]
  );

  // Bring Selected Layer to Front (Increase zIndex to highest)
  const handleBringToFront = () => {
    setLayerZIndices((prev) => {
      const maxZ = Math.max(...Object.values(prev));
      return {
        ...prev,
        [selectedLayer]: maxZ + 1,
      };
    });
    setSaveStatus(`Brought ${LAYER_INFO.find((l) => l.key === selectedLayer)?.label} to front`);
    setTimeout(() => setSaveStatus(null), 2500);
  };

  // Mouth mode switcher (Closed vs Talking mouth)
  const setMouthView = (mouthType: 'closed' | 'talking') => {
    if (mouthType === 'closed') {
      setVisibility((prev) => ({ ...prev, mouthClosed: true, mouthTalking: false }));
      setSelectedLayer('mouthClosed');
    } else {
      setVisibility((prev) => ({ ...prev, mouthClosed: false, mouthTalking: true }));
      setSelectedLayer('mouthTalking');
    }
  };

  // Sync Mouth Transforms
  const handleSyncMouths = () => {
    const closed = config.mouthClosed;
    setConfig((prev) => ({
      ...prev,
      mouthTalking: { ...closed },
    }));
    setSaveStatus('Synced closed mouth transform to talking mouth');
    setTimeout(() => setSaveStatus(null), 2500);
  };

  // Canvas Direct Drag Handling
  const handleMouseDown = (e: React.MouseEvent) => {
    isDraggingRef.current = true;
    dragStartPos.current = {
      x: e.clientX,
      y: e.clientY,
      initialAssetX: currentTransform.x,
      initialAssetY: currentTransform.y,
    };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const dx = (e.clientX - dragStartPos.current.x) / zoom;
      const dy = (e.clientY - dragStartPos.current.y) / zoom;

      let newX = dragStartPos.current.initialAssetX + dx;
      let newY = dragStartPos.current.initialAssetY + dy;

      if (snapToCenter) {
        if (Math.abs(newX) < 3) newX = 0;
        if (Math.abs(newY) < 3) newY = 0;
      }

      updateSelectedTransform({ x: newX, y: newY });
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [zoom, snapToCenter, updateSelectedTransform]);

  // Save Alignment Button Handler
  const handleSave = async () => {
    const ok = await saveAlignmentConfig(config);
    if (ok) {
      characterRef.current?.reloadAlignment();
      setSaveStatus('Alignment Configuration Saved Successfully!');
    } else {
      setSaveStatus('Error saving alignment');
    }
    setTimeout(() => setSaveStatus(null), 3000);
  };

  // Export JSON Configuration
  const handleExport = () => {
    exportAlignmentConfig(config);
  };

  // Import JSON Configuration
  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const imported = parseImportedConfig(content);
      if (imported) {
        setConfig(imported);
        setSaveStatus('Successfully imported alignment config!');
      } else {
        setSaveStatus('Failed to parse invalid JSON file');
      }
      setTimeout(() => setSaveStatus(null), 3000);
    };
    reader.readAsText(file);
  };

  // Copy Config JSON to Clipboard
  const handleCopyJSON = () => {
    navigator.clipboard.writeText(JSON.stringify(config, null, 2));
    setCopyStatus(true);
    setTimeout(() => setCopyStatus(false), 2000);
  };

  // Animation test triggers
  const handleTestExpression = (expr: ExpressionState) => {
    setShowAnimationPreview(true);
    if (expr === 'talk') {
      if (isTestTalking) {
        setIsTestTalking(false);
        setTestExpression('idle');
        characterRef.current?.stopTalking();
      } else {
        setIsTestTalking(true);
        setTestExpression('talk');
        characterRef.current?.startTalking();
      }
    } else {
      setIsTestTalking(false);
      setTestExpression(expr);
      characterRef.current?.setExpression(expr);
    }
  };

  // Reset Actions
  const handleResetLayer = () => {
    const defaults = getAlignmentConfig();
    updateSelectedTransform(defaults[selectedLayer]);
  };

  const handleResetScale = () => {
    const defaults = getAlignmentConfig();
    updateSelectedTransform({ scale: defaults[selectedLayer].scale });
  };

  const handleResetAll = () => {
    const defaults = {
      faceBody: { x: 0, y: 0, scale: 1, rotation: 0 },
      eyes: { x: 0, y: 0, scale: 1, rotation: 0 },
      eyebrows: { x: 0, y: 0, scale: 1, rotation: 0 },
      mouthClosed: { x: 0, y: 0, scale: 1, rotation: 0 },
      mouthTalking: { x: 0, y: 0, scale: 1, rotation: 0 },
    };
    setConfig(defaults);
    setSaveStatus('Reset all character assets to default alignment');
    setTimeout(() => setSaveStatus(null), 3000);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-between selection:bg-indigo-500 selection:text-white font-sans">
      {/* Top Header Bar */}
      <header className="w-full bg-slate-800/90 border-b border-slate-700/80 px-6 py-3.5 flex items-center justify-between sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <a
            href="/"
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-700/60 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>App</span>
          </a>

          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/20">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h1 className="font-bold text-white text-sm sm:text-base leading-tight flex items-center gap-2">
                <span>Character Alignment Studio</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-semibold border border-indigo-500/30">/align</span>
              </h1>
            </div>
          </div>
        </div>

        {/* Action Header Buttons */}
        <div className="flex items-center gap-3">
          {saveStatus && (
            <div className="text-xs font-medium text-emerald-400 bg-emerald-950/60 border border-emerald-800/80 px-3 py-1.5 rounded-lg animate-fade-in">
              {saveStatus}
            </div>
          )}

          <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-700/60 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer transition-all border border-slate-600">
            <Upload className="w-3.5 h-3.5" />
            <span>Import</span>
            <input type="file" accept=".json" onChange={handleImportFile} className="hidden" />
          </label>

          <button
            onClick={handleExport}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-700/60 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-all border border-slate-600"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>

          <button
            onClick={handleCopyJSON}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-700/60 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-all border border-slate-600"
          >
            {copyStatus ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copyStatus ? 'Copied!' : 'Copy JSON'}</span>
          </button>

          <button
            onClick={handleSave}
            className="flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-900/40 transition-all active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>SAVE ALIGNMENT</span>
          </button>
        </div>
      </header>

      {/* Main Studio Body Grid */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 max-w-[1600px] w-full mx-auto overflow-hidden">
        {/* Left Column: Layers Panel */}
        <div className="lg:col-span-3 bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 flex flex-col justify-between gap-4 backdrop-blur-md">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-700 pb-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-300 uppercase tracking-wider">
                <Layers className="w-4 h-4 text-indigo-400" />
                <span>Character Layers</span>
              </div>
              <div className="flex items-center gap-1 text-[11px]">
                <button
                  onClick={() => setVisibility({ faceBody: true, eyes: true, eyebrows: true, mouthClosed: true, mouthTalking: true })}
                  className="text-indigo-400 hover:underline px-1"
                >
                  Show All
                </button>
                <span className="text-slate-600">|</span>
                <button
                  onClick={() => setVisibility({ faceBody: false, eyes: false, eyebrows: false, mouthClosed: false, mouthTalking: false })}
                  className="text-slate-400 hover:underline px-1"
                >
                  Hide All
                </button>
              </div>
            </div>

            {/* Layer Selection & Visibility List */}
            <div className="space-y-2">
              {LAYER_INFO.map((layer) => {
                const isSelected = selectedLayer === layer.key;
                const isVisible = visibility[layer.key];

                return (
                  <div
                    key={layer.key}
                    onClick={() => setSelectedLayer(layer.key)}
                    className={`group flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-sm ring-1 ring-indigo-500/50'
                        : 'bg-slate-900/50 border-slate-700/70 hover:bg-slate-700/50 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-base">{layer.icon}</span>
                      <span className="text-xs font-semibold">{layer.label}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setVisibility((prev) => ({ ...prev, [layer.key]: !prev[layer.key] }));
                        }}
                        className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                        title={isVisible ? 'Hide layer' : 'Show layer'}
                      >
                        {isVisible ? <Eye className="w-4 h-4 text-indigo-400" /> : <EyeOff className="w-4 h-4 text-slate-600" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bring to Front Action Button */}
            <button
              onClick={handleBringToFront}
              className="w-full py-2 px-3 rounded-xl bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/40 text-indigo-200 text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm"
            >
              <ArrowUp className="w-3.5 h-3.5" />
              <span>Bring "{LAYER_INFO.find((l) => l.key === selectedLayer)?.label}" to Front</span>
            </button>

            {/* Mouth State Comparison Switcher */}
            <div className="bg-slate-900/80 border border-slate-700 rounded-xl p-3 space-y-2.5">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Mouth Alignment Preview Mode
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setMouthView('closed')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all border ${
                    visibility.mouthClosed && !visibility.mouthTalking
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                  }`}
                >
                  👄 Closed Mouth
                </button>
                <button
                  onClick={() => setMouthView('talking')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all border ${
                    visibility.mouthTalking && !visibility.mouthClosed
                      ? 'bg-rose-600 text-white border-rose-500 shadow-sm'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                  }`}
                >
                  🗣️ Talking Mouth
                </button>
              </div>

              <button
                onClick={handleSyncMouths}
                className="w-full py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[11px] font-medium transition-all"
              >
                Sync Closed Transform ➔ Talking Mouth
              </button>
            </div>
          </div>

          {/* Guide Toggles */}
          <div className="bg-slate-900/60 border border-slate-700/60 rounded-xl p-3 space-y-2 text-xs">
            <div className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">Canvas Guides</div>
            <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showGuides}
                onChange={(e) => setShowGuides(e.target.checked)}
                className="rounded border-slate-700 bg-slate-800 text-indigo-500 focus:ring-0"
              />
              <span>Center Alignment Lines</span>
            </label>
            <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showGrid}
                onChange={(e) => setShowGrid(e.target.checked)}
                className="rounded border-slate-700 bg-slate-800 text-indigo-500 focus:ring-0"
              />
              <span>Show Grid Lines</span>
            </label>
            <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={snapToCenter}
                onChange={(e) => setSnapToCenter(e.target.checked)}
                className="rounded border-slate-700 bg-slate-800 text-indigo-500 focus:ring-0"
              />
              <span>Snap to Center (Near 0)</span>
            </label>
          </div>
        </div>

        {/* Center Column: Direct SVG Layer Stacking Canvas */}
        <div className="lg:col-span-6 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col items-center justify-between p-4 relative overflow-hidden shadow-inner">
          {/* Canvas Header Tag */}
          <div className="w-full flex items-center justify-between text-xs text-slate-400 border-b border-slate-900 pb-2">
            <span className="font-semibold text-slate-300">Central Canvas (Drag selected asset)</span>
            <span className="font-mono text-[11px] text-indigo-400">Zoom: {Math.round(zoom * 100)}%</span>
          </div>

          {/* Interactive Character Workspace Canvas Viewport */}
          <div
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            className="relative w-full max-w-[400px] aspect-square flex items-center justify-center my-auto cursor-grab active:cursor-grabbing select-none"
            style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
          >
            {/* Background Grid Overlay */}
            {showGrid && (
              <div
                className="absolute inset-0 pointer-events-none opacity-20"
                style={{
                  backgroundImage: 'radial-gradient(circle, #64748b 1px, transparent 1px)',
                  backgroundSize: '20px 20px',
                }}
              />
            )}

            {/* Alignment Guide Lines */}
            {showGuides && (
              <>
                <div className="absolute top-0 bottom-0 left-1/2 w-px bg-indigo-500/40 pointer-events-none z-[999] border-r border-dashed border-indigo-400/60" />
                <div className="absolute left-0 right-0 top-1/2 h-px bg-indigo-500/40 pointer-events-none z-[999] border-b border-dashed border-indigo-400/60" />
                <div className="absolute top-1/2 left-1/2 w-4 h-4 -mt-2 -ml-2 border border-indigo-400 rounded-full pointer-events-none z-[999] opacity-60" />
              </>
            )}

            {/* Direct Native SVG Layer Stack Area */}
            {!showAnimationPreview ? (
              <div className="relative w-full h-full">
                {LAYER_INFO.map((layer) => {
                  const isVisible = visibility[layer.key];
                  const cfg = config[layer.key];
                  const zIndex = layerZIndices[layer.key];
                  const isSelected = selectedLayer === layer.key;

                  if (!isVisible) return null;

                  return (
                    <div
                      key={layer.key}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        zIndex: zIndex,
                        transform: `translate(${cfg.x}px, ${cfg.y}px) scale(${cfg.scale}) rotate(${cfg.rotation}deg)`,
                        transformOrigin: layer.defaultOrigin,
                        transition: isDraggingRef.current ? 'none' : 'transform 0.05s ease-out',
                      }}
                      className={isSelected ? 'ring-2 ring-indigo-400 ring-dashed ring-offset-2 ring-offset-transparent rounded-lg' : ''}
                    >
                      <img
                        src={layer.src}
                        alt={layer.label}
                        className="w-full h-full object-contain pointer-events-none"
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              /* GSAP Animation Testing View Stage */
              <div className="relative w-full h-full flex items-center justify-center">
                <Character
                  ref={characterRef}
                  expression={testExpression}
                  isTalking={isTestTalking}
                  alignmentConfig={config}
                />
              </div>
            )}
          </div>

          {/* Zoom & View Toggle Bar */}
          <div className="w-full flex items-center justify-between pt-2 border-t border-slate-900 z-30">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowAnimationPreview(false)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all border ${
                  !showAnimationPreview
                    ? 'bg-indigo-600 text-white border-indigo-500'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                }`}
              >
                Canvas Editor Mode
              </button>
              <button
                onClick={() => setShowAnimationPreview(true)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all border ${
                  showAnimationPreview
                    ? 'bg-indigo-600 text-white border-indigo-500'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                }`}
              >
                GSAP Test Stage
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setZoom((z) => Math.max(0.5, z - 0.1))}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                title="Zoom out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>

              <span className="font-mono text-xs text-slate-400 w-14 text-center">{Math.round(zoom * 100)}%</span>

              <button
                onClick={() => setZoom((z) => Math.min(2.0, z + 0.1))}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                title="Zoom in"
              >
                <ZoomIn className="w-4 h-4" />
              </button>

              <button
                onClick={() => setZoom(1.0)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                100%
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Asset Controls Panel */}
        <div className="lg:col-span-3 bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 flex flex-col justify-between gap-4 backdrop-blur-md">
          <div className="space-y-4">
            {/* Active Selected Asset Info */}
            <div className="bg-slate-900/80 border border-slate-700 rounded-xl p-3.5 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">SELECTED ASSET</div>
                <div className="text-sm font-bold text-white flex items-center gap-2">
                  <span>{LAYER_INFO.find((l) => l.key === selectedLayer)?.icon}</span>
                  <span>{LAYER_INFO.find((l) => l.key === selectedLayer)?.label}</span>
                </div>
              </div>

              <div className="text-right font-mono text-[11px] text-slate-400">
                <div>X: {currentTransform.x}px</div>
                <div>Y: {currentTransform.y}px</div>
                <div>Scale: {currentTransform.scale.toFixed(2)}</div>
              </div>
            </div>

            {/* Position Controls: X & Y */}
            <div className="space-y-3 bg-slate-900/40 p-3 rounded-xl border border-slate-700/50">
              <div className="text-xs font-bold text-slate-300 flex items-center justify-between">
                <span>Position Controls</span>
                <span className="font-mono text-[11px] text-indigo-300">({currentTransform.x}, {currentTransform.y})</span>
              </div>

              {/* Position X Slider & Input */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>X Position</span>
                  <input
                    type="number"
                    value={currentTransform.x}
                    onChange={(e) => updateSelectedTransform({ x: Number(e.target.value) })}
                    className="w-16 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-right text-xs font-mono text-white"
                  />
                </div>
                <input
                  type="range"
                  min="-120"
                  max="120"
                  step="1"
                  value={currentTransform.x}
                  onChange={(e) => updateSelectedTransform({ x: Number(e.target.value) })}
                  className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
              </div>

              {/* Position Y Slider & Input */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Y Position</span>
                  <input
                    type="number"
                    value={currentTransform.y}
                    onChange={(e) => updateSelectedTransform({ y: Number(e.target.value) })}
                    className="w-16 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-right text-xs font-mono text-white"
                  />
                </div>
                <input
                  type="range"
                  min="-120"
                  max="120"
                  step="1"
                  value={currentTransform.y}
                  onChange={(e) => updateSelectedTransform({ y: Number(e.target.value) })}
                  className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
              </div>
            </div>

            {/* Scale Control (Uniform 1:1 Aspect Ratio) */}
            <div className="space-y-2 bg-slate-900/40 p-3 rounded-xl border border-slate-700/50">
              <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                <span>Uniform Scale</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.01"
                    min="0.10"
                    max="2.00"
                    value={currentTransform.scale}
                    onChange={(e) => updateSelectedTransform({ scale: Number(e.target.value) })}
                    className="w-16 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-right text-xs font-mono text-indigo-300"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => updateSelectedTransform({ scale: Math.max(0.1, currentTransform.scale - 0.05) })}
                  className="w-7 h-7 rounded bg-slate-950 hover:bg-slate-700 text-slate-300 font-bold text-xs flex items-center justify-center"
                >
                  -
                </button>
                <input
                  type="range"
                  min="0.10"
                  max="2.00"
                  step="0.01"
                  value={currentTransform.scale}
                  onChange={(e) => updateSelectedTransform({ scale: Number(e.target.value) })}
                  className="flex-1 h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
                <button
                  onClick={() => updateSelectedTransform({ scale: Math.min(2.0, currentTransform.scale + 0.05) })}
                  className="w-7 h-7 rounded bg-slate-950 hover:bg-slate-700 text-slate-300 font-bold text-xs flex items-center justify-center"
                >
                  +
                </button>
              </div>
            </div>

            {/* Rotation Control */}
            <div className="space-y-2 bg-slate-900/40 p-3 rounded-xl border border-slate-700/50">
              <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                <span>Rotation Angle</span>
                <span className="font-mono text-[11px] text-indigo-300">{currentTransform.rotation}°</span>
              </div>
              <input
                type="range"
                min="-180"
                max="180"
                step="1"
                value={currentTransform.rotation}
                onChange={(e) => updateSelectedTransform({ rotation: Number(e.target.value) })}
                className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
            </div>
          </div>

          {/* Reset Buttons */}
          <div className="space-y-2 border-t border-slate-700 pt-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => updateSelectedTransform({ x: 0, y: 0 })}
                className="py-1.5 px-2 bg-slate-900 hover:bg-slate-700 text-slate-300 text-[11px] font-medium rounded-lg border border-slate-700"
              >
                Reset Position
              </button>
              <button
                onClick={handleResetScale}
                className="py-1.5 px-2 bg-slate-900 hover:bg-slate-700 text-slate-300 text-[11px] font-medium rounded-lg border border-slate-700"
              >
                Reset Scale
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleResetLayer}
                className="py-1.5 px-2 bg-slate-900 hover:bg-slate-700 text-slate-300 text-[11px] font-medium rounded-lg border border-slate-700"
              >
                Reset Layer
              </button>
              <button
                onClick={handleResetAll}
                className="py-1.5 px-2 bg-rose-950/60 hover:bg-rose-900 text-rose-300 text-[11px] font-medium rounded-lg border border-rose-800/60 flex items-center justify-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset All</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Footer: Animation Test Panel */}
      <footer className="w-full bg-slate-800/90 border-t border-slate-700/80 py-3.5 px-6 sticky bottom-0 z-40 backdrop-blur-md">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <span>Animation Test Panel:</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleTestExpression('idle')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all border ${
                testExpression === 'idle' && !isTestTalking
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                  : 'bg-slate-700/60 hover:bg-slate-700 text-slate-200 border-slate-600'
              }`}
            >
              Idle
            </button>

            <button
              onClick={() => handleTestExpression('blink')}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-700/60 hover:bg-slate-700 text-slate-200 border border-slate-600 transition-all"
            >
              Blink
            </button>

            <button
              onClick={() => handleTestExpression('talk')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all border ${
                isTestTalking
                  ? 'bg-rose-600 text-white border-rose-500 shadow-md animate-pulse'
                  : 'bg-slate-700/60 hover:bg-slate-700 text-slate-200 border-slate-600'
              }`}
            >
              {isTestTalking ? 'Stop Talk' : 'Talk'}
            </button>

            <button
              onClick={() => handleTestExpression('laugh')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all border ${
                testExpression === 'laugh' && !isTestTalking
                  ? 'bg-emerald-600 text-white border-emerald-500 shadow-md'
                  : 'bg-slate-700/60 hover:bg-slate-700 text-slate-200 border-slate-600'
              }`}
            >
              Slight Laugh
            </button>

            <button
              onClick={() => handleTestExpression('surprise')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all border ${
                testExpression === 'surprise' && !isTestTalking
                  ? 'bg-amber-500 text-white border-amber-400 shadow-md'
                  : 'bg-slate-700/60 hover:bg-slate-700 text-slate-200 border-slate-600'
              }`}
            >
              Surprise
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default AlignPage;
