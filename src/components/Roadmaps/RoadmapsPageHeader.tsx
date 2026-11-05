import { Sparkles, Terminal } from 'lucide-react';

export function RoadmapsPageHeader() {
  return (
    <div className="relative overflow-hidden border-b border-white/10 bg-[#05050B] pt-28 pb-16 sm:pt-36 sm:pb-24">
      {/* Ambient Cyber Glows */}
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-[340px] w-[860px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-600/15 blur-[130px]" />
      <div className="pointer-events-none absolute top-0 right-1/4 h-[240px] w-[400px] rounded-full bg-cyan-500/10 blur-[110px]" />

      <div className="mx-auto max-w-[1400px] px-4 sm:px-8 relative z-10">
        <div className="flex flex-col items-start lg:flex-row lg:items-end lg:justify-between gap-8">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3.5 py-1 font-mono text-[10px] tracking-[0.3em] text-violet-300 uppercase">
              <Terminal size={12} className="text-cyan-400" />
              <span>INDEX // 90+ INTERACTIVE BLUEPRINTS</span>
            </div>
            <h1 className="text-4xl font-black tracking-tighter text-white uppercase sm:text-6xl md:text-7xl leading-[0.95]">
              Developer <span className="bg-gradient-to-r from-violet-400 via-cyan-300 to-indigo-400 bg-clip-text text-transparent">Roadmaps</span>
            </h1>
            <p className="mt-4 max-w-2xl text-base text-slate-400 sm:text-lg leading-relaxed">
              Esplora l'archivio completo dei percorsi formativi interattivi: i 12 moduli accademici curati in italiano e oltre 80 blueprint ufficiali per ogni ruolo, linguaggio e architettura software.
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:gap-4">
            <a
              className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-cyan-600 px-7 py-3.5 font-mono text-xs font-bold tracking-[0.2em] text-white uppercase transition-all hover:scale-[1.02] hover:shadow-[0_0_35px_rgba(139,92,246,0.45)] cursor-pointer"
              href="/ai"
            >
              <Sparkles size={14} />
              <span>Genera con AI</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
