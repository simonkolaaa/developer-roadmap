import React, { useEffect, useState } from 'react';
import {
  ART_CHANGE_EVENT,
  ART_PRESETS,
  type ArtDirectionConfig,
  type ArtPresetId,
  applyArtDirectionToDOM,
  getActiveArtDirection,
  saveAndBroadcastArtDirection,
} from '../config/art-direction';
import { Sliders, Sparkles, RotateCcw, Copy, Check, X } from 'lucide-react';

export default function ArtDirectorStudio() {
  const [isOpen, setIsOpen] = useState(false);
  const [config, setConfig] = useState<ArtDirectionConfig>(
    ART_PRESETS.CYBER_NEXUS
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const initial = getActiveArtDirection();
    setConfig(initial);
    applyArtDirectionToDOM(initial);

    const onExternalUpdate = (e: Event) => {
      const custom = e as CustomEvent<ArtDirectionConfig>;
      if (custom.detail) setConfig(custom.detail);
    };
    window.addEventListener(ART_CHANGE_EVENT, onExternalUpdate);
    return () => window.removeEventListener(ART_CHANGE_EVENT, onExternalUpdate);
  }, []);

  const selectPreset = (presetId: ArtPresetId) => {
    const next = structuredClone(ART_PRESETS[presetId]);
    setConfig(next);
    saveAndBroadcastArtDirection(next);
  };

  const updateShader = (
    key: keyof ArtDirectionConfig['shader'],
    value: number | boolean
  ) => {
    const next: ArtDirectionConfig = {
      ...config,
      shader: {
        ...config.shader,
        [key]: value,
      },
    };
    setConfig(next);
    saveAndBroadcastArtDirection(next);
  };

  const resetCurrentPreset = () => {
    selectPreset(config.preset);
  };

  const copyPresetSpec = () => {
    navigator.clipboard?.writeText(JSON.stringify(config, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed bottom-5 left-5 z-[110] font-mono select-none">
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          title="Open Awwwards Art Direction Live Studio"
          className="group flex cursor-pointer items-center gap-2.5 rounded-full border border-white/15 bg-[#07070F]/85 px-3.5 py-2 text-[10px] font-bold tracking-[0.22em] text-zinc-300 uppercase shadow-[0_12px_35px_rgba(0,0,0,0.65)] backdrop-blur-xl transition-all duration-300 hover:border-purple-400/60 hover:text-white"
        >
          <span
            className="h-2 w-2 rounded-full transition-transform duration-300 group-hover:scale-125"
            style={{
              backgroundColor: config.colors.accent,
              boxShadow: `0 0 10px ${config.colors.accent}`,
            }}
          />
          <span>AD // STUDIO</span>
          <Sliders className="h-3 w-3 text-purple-400 transition-transform duration-300 group-hover:rotate-90" />
        </button>
      ) : (
        <div className="w-[310px] sm:w-[340px] rounded-2xl border border-white/15 bg-[#06060D]/95 p-4 text-xs text-zinc-200 shadow-[0_25px_80px_rgba(0,0,0,0.85)] backdrop-blur-2xl">
          {/* Header */}
          <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2">
              <Sparkles
                className="h-3.5 w-3.5"
                style={{ color: config.colors.accent }}
              />
              <span className="text-[10px] font-bold tracking-[0.22em] text-white uppercase">
                ART DIRECTOR // HUD v2.5
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={resetCurrentPreset}
                title="Ripristina Preset"
                className="cursor-pointer rounded-md p-1 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Chiudi pannello"
                className="cursor-pointer rounded-md p-1 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Preset Matrix */}
          <div className="mb-3.5">
            <div className="mb-1.5 flex items-center justify-between text-[9px] tracking-[0.2em] text-zinc-400 uppercase">
              <span>ESTETICA / PALETTE</span>
              <span style={{ color: config.colors.accent }}>{config.preset}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(ART_PRESETS) as ArtPresetId[]).map((id) => {
                const p = ART_PRESETS[id];
                const active = config.preset === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => selectPreset(id)}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-[10px] font-semibold tracking-wider transition-all ${
                      active
                        ? 'border-white/40 bg-white/12 text-white shadow-inner'
                        : 'border-white/8 bg-white/[0.03] text-zinc-400 hover:border-white/20 hover:text-zinc-200'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{
                        background: `linear-gradient(135deg, ${p.colors.primary}, ${p.colors.accent})`,
                      }}
                    />
                    <span className="truncate">
                      {p.name.replace(/^\d+\s*\/\/\s*/, '')}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* GLSL Shader Controls */}
          <div className="space-y-2.5 border-t border-white/10 pt-3">
            <div className="flex items-center justify-between text-[9px] tracking-[0.2em] text-zinc-400 uppercase">
              <span>GLSL SHADER UNIFORMS</span>
              <button
                type="button"
                onClick={() => updateShader('enabled', !config.shader.enabled)}
                className={`cursor-pointer rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                  config.shader.enabled
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                {config.shader.enabled ? 'WEBGL ON' : 'PAUSED'}
              </button>
            </div>

            <label className="block">
              <div className="mb-1 flex justify-between text-[10px] text-zinc-400">
                <span>Warp Distortion</span>
                <span className="text-white">
                  {config.shader.distortion.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min="0.2"
                max="2.5"
                step="0.05"
                value={config.shader.distortion}
                onChange={(e) =>
                  updateShader('distortion', parseFloat(e.target.value))
                }
                className="h-1 w-full cursor-pointer appearance-none rounded-lg bg-white/15 accent-purple-400"
              />
            </label>

            <label className="block">
              <div className="mb-1 flex justify-between text-[10px] text-zinc-400">
                <span>Chromatic Dispersion</span>
                <span className="text-white">
                  {config.shader.chromaticDispersion.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min="0.0"
                max="1.5"
                step="0.05"
                value={config.shader.chromaticDispersion}
                onChange={(e) =>
                  updateShader(
                    'chromaticDispersion',
                    parseFloat(e.target.value)
                  )
                }
                className="h-1 w-full cursor-pointer appearance-none rounded-lg bg-white/15 accent-cyan-400"
              />
            </label>

            <label className="block">
              <div className="mb-1 flex justify-between text-[10px] text-zinc-400">
                <span>Cursor Gravity Force</span>
                <span className="text-white">
                  {config.shader.cursorForce.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min="0.0"
                max="2.5"
                step="0.05"
                value={config.shader.cursorForce}
                onChange={(e) =>
                  updateShader('cursorForce', parseFloat(e.target.value))
                }
                className="h-1 w-full cursor-pointer appearance-none rounded-lg bg-white/15 accent-lime-400"
              />
            </label>

            <label className="block">
              <div className="mb-1 flex justify-between text-[10px] text-zinc-400">
                <span>FUI Coordinate Grid</span>
                <span className="text-white">
                  {config.shader.gridIntensity.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min="0.0"
                max="1.0"
                step="0.05"
                value={config.shader.gridIntensity}
                onChange={(e) =>
                  updateShader('gridIntensity', parseFloat(e.target.value))
                }
                className="h-1 w-full cursor-pointer appearance-none rounded-lg bg-white/15 accent-purple-400"
              />
            </label>
          </div>

          {/* Copy JSON for Developer Iteration */}
          <div className="mt-3.5 border-t border-white/10 pt-2.5">
            <button
              type="button"
              onClick={copyPresetSpec}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.05] py-2 text-[10px] font-bold tracking-[0.16em] text-white uppercase transition-colors hover:bg-white/12"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span>CONFIG COPIATA NEGLI APPUNTI</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-zinc-400" />
                  <span>COPIA JSON PER FEEDBACK ART DIRECTOR</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

