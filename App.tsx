
import React, { useState, useEffect, useRef } from 'react';
import { Star, Compass, Music, Map, Sparkles, ScrollText, Users, Gift, Moon, BookOpen, Volume2, VolumeX, Key, Play, Loader2, Gamepad2, Volume1, Stars, X, Headset, Mic2 } from 'lucide-react';
import { GoogleGenAI, Modality } from '@google/genai';
import { POEMA_REIS, MAGOS_INFO } from './constants';
import MagiCard from './components/MagiCard';
import VoiceChat from './components/VoiceChat';
import VisionGenerator from './components/VisionGenerator';
import PoemGame from './components/PoemGame';
import ActivityWorkspace from './components/ActivityWorkspace';
import { decode, decodeAudioData } from './services/audioUtils';
import { Mago } from './types';

interface Ripple {
  x: number;
  y: number;
  id: number;
  size: number;
}

const RippleContainer: React.FC<{ ripples: Ripple[] }> = ({ ripples }) => (
  <>
    {ripples.map(r => (
      <span
        key={r.id}
        className="ripple-effect"
        style={{
          left: r.x,
          top: r.y,
          width: r.size,
          height: r.size,
          marginLeft: -r.size / 2,
          marginTop: -r.size / 2,
        }}
      />
    ))}
  </>
);

function App() {
  const [activeTab, setActiveTab] = useState<'home' | 'magos' | 'dialogo' | 'visoes' | 'jogo'>('home');
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isMuted, setIsMuted] = useState(true);
  const [ripples, setRipples] = useState<{ [key: string]: Ripple[] }>({});
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);
  const [isPlayingPoem, setIsPlayingPoem] = useState(false);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [stanzaPlaying, setStanzaPlaying] = useState<number | null>(null);
  
  const [activeActivity, setActiveActivity] = useState<{ mago: Mago; type: 'reading' | 'writing' } | null>(null);

  const [kingAnimate, setKingAnimate] = useState(false);
  const [starAnimate, setStarAnimate] = useState(false);
  const [camelAnimate, setCamelAnimate] = useState(false);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const poemMusicRef = useRef<HTMLAudioElement | null>(null);
  const ttsAudioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const clickSoundRef = useRef<HTMLAudioElement | null>(null);
  const festiveAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio) {
        const selected = await window.aistudio.hasSelectedApiKey();
        setHasApiKey(selected);
      } else {
        setHasApiKey(true); 
      }
    };
    checkKey();
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 15;
      const y = (e.clientY / window.innerHeight - 0.5) * 15;
      setMousePos({ x, y });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const playClickSound = () => {
    if (!clickSoundRef.current) {
      clickSoundRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3');
      clickSoundRef.current.volume = 0.2;
    }
    clickSoundRef.current.currentTime = 0;
    clickSoundRef.current.play().catch(() => {});
  };

  const playFestiveSound = (type: 'king' | 'star' | 'camel') => {
    if (isMuted) return;
    
    let url = '';
    switch(type) {
      case 'king':
        url = 'https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3';
        break;
      case 'star':
        url = 'https://assets.mixkit.co/active_storage/sfx/2012/2012-preview.mp3';
        break;
      case 'camel':
        url = 'https://assets.mixkit.co/active_storage/sfx/1314/1314-preview.mp3';
        break;
    }

    if (festiveAudioRef.current) {
      festiveAudioRef.current.pause();
    }
    festiveAudioRef.current = new Audio(url);
    festiveAudioRef.current.volume = 0.4;
    festiveAudioRef.current.play().catch(() => {});
  };

  const addRipple = (e: React.MouseEvent, key: string) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = Date.now();
    const newRipple: Ripple = { x, y, id, size };
    setRipples(prev => ({ ...prev, [key]: [...(prev[key] || []), newRipple] }));
    setTimeout(() => {
      setRipples(prev => ({ ...prev, [key]: (prev[key] || []).filter(r => r.id !== id) }));
    }, 600);
  };

  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio('https://www.chosic.com/wp-content/uploads/2021/11/Deck-the-Halls-Instrumental.mp3');
      audioRef.current.loop = true;
      audioRef.current.volume = 0.3;
    }

    if (isMuted || isPlayingPoem || activeActivity || stanzaPlaying !== null) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(() => {});
    }
  }, [isMuted, isPlayingPoem, activeActivity, stanzaPlaying]);

  const stopPoem = () => {
    if (ttsAudioSourceRef.current) {
      try { ttsAudioSourceRef.current.stop(); } catch(e) {}
      ttsAudioSourceRef.current = null;
    }
    if (poemMusicRef.current) {
      poemMusicRef.current.pause();
      poemMusicRef.current.currentTime = 0;
    }
    setIsPlayingPoem(false);
    setIsGeneratingAudio(false);
    setStanzaPlaying(null);
    if (audioRef.current && !isMuted) {
      audioRef.current.play().catch(() => {});
    }
  };

  const listenToStanza = async (stanza: string, index: number) => {
    playClickSound();
    if (stanzaPlaying === index || isPlayingPoem) {
      stopPoem();
      return;
    }
    
    stopPoem();
    setStanzaPlaying(index);
    setIsGeneratingAudio(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Lê esta estrofe do poema dos Reis Magos com uma voz calorosa e expressiva, OBRIGATORIAMENTE em Português de Portugal (PT-PT) com sotaque europeu. Não uses sotaque brasileiro: ${stanza}`;
      
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } } },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        if (!audioCtxRef.current) audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        const buffer = await decodeAudioData(decode(base64Audio), audioCtxRef.current, 24000, 1);
        const source = audioCtxRef.current.createBufferSource();
        source.buffer = buffer;
        source.connect(audioCtxRef.current.destination);
        source.onended = () => setStanzaPlaying(null);
        ttsAudioSourceRef.current = source;
        setIsGeneratingAudio(false);
        source.start();
      } else {
        setStanzaPlaying(null);
      }
    } catch (err) {
      console.error(err);
      setStanzaPlaying(null);
    }
  };

  const listenToPoem = async (e: React.MouseEvent<HTMLButtonElement>) => {
    playClickSound();
    if (isPlayingPoem) {
      stopPoem();
      return;
    }
    
    stopPoem();
    addRipple(e, 'listen-poem');
    setIsPlayingPoem(true);
    setIsGeneratingAudio(true);

    if (!poemMusicRef.current) {
      poemMusicRef.current = new Audio('https://www.chosic.com/wp-content/uploads/2021/11/We-Three-Kings-Instrumental.mp3');
      poemMusicRef.current.loop = true;
      poemMusicRef.current.volume = 0.25;
    }
    poemMusicRef.current.currentTime = 0;
    poemMusicRef.current.play().catch(() => {});

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `És um contador de histórias mágico de Portugal. Lê este poema dos Reis Magos de forma muito expressiva, com voz calorosa e OBRIGATORIAMENTE em Português de Portugal (PT-PT). Usa sotaque de Lisboa ou Coimbra, sem qualquer influência do Brasil. Faz pausas ligeiras entre estrofes: ${POEMA_REIS}`;
      
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } } },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        if (!audioCtxRef.current) audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        const buffer = await decodeAudioData(decode(base64Audio), audioCtxRef.current, 24000, 1);
        const source = audioCtxRef.current.createBufferSource();
        source.buffer = buffer;
        source.connect(audioCtxRef.current.destination);
        source.onended = () => stopPoem();
        ttsAudioSourceRef.current = source;
        setIsGeneratingAudio(false);
        source.start();
      } else {
        stopPoem();
      }
    } catch (err) {
      console.error(err);
      stopPoem();
    }
  };

  const handleNavClick = (e: React.MouseEvent<HTMLButtonElement>, tab: any) => {
    playClickSound();
    addRipple(e, tab);
    setActiveTab(tab);
    stopPoem();
  };

  const handleMuteToggle = (e: React.MouseEvent) => {
    playClickSound();
    addRipple(e, 'mute');
    setIsMuted(!isMuted);
    if (!isMuted && (isPlayingPoem || stanzaPlaying !== null)) stopPoem();
  };

  return (
    <div className="min-h-screen star-bg flex flex-col bg-[#050b1f]">
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" style={{ transform: `translate(${mousePos.x}px, ${mousePos.y}px)` }}>
        <Star className="absolute top-[15%] left-[10%] w-2 h-2 text-amber-200 animate-twinkle opacity-30" />
        <Star className="absolute top-[40%] left-[5%] w-1 h-1 text-white animate-twinkle-delayed opacity-20" />
        <Star className="absolute top-[70%] left-[15%] w-2 h-2 text-amber-100 animate-twinkle-fast opacity-40" />
        <Star className="absolute top-[10%] right-[15%] w-3 h-3 text-amber-300 animate-twinkle-delayed opacity-30" />
        <Star className="absolute top-[50%] right-[8%] w-2 h-2 text-white animate-twinkle opacity-20" />
        <Star className="absolute top-[85%] right-[20%] w-1 h-1 text-amber-200 animate-twinkle-fast opacity-40" />
      </div>

      <nav className="sticky top-0 z-50 bg-[#0a1535]/95 backdrop-blur-xl border-b-4 border-amber-500/30 shadow-xl">
        <div className="max-w-6xl mx-auto px-4 h-24 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => { playClickSound(); setActiveTab('home'); }}>
            <div className="relative bg-amber-500/20 p-2 rounded-2xl border border-amber-400/50">
              <Star className="w-10 h-10 text-amber-400 animate-pulse group-hover:rotate-12 transition-transform" />
            </div>
            <div className="hidden xs:flex flex-col leading-none">
              <span className="text-2xl font-cinzel font-black text-amber-500 tracking-tighter uppercase">Eram os 3 Reis Magos</span>
              <span className="text-[10px] text-amber-200/60 font-bold tracking-widest uppercase">Projeto de Natal</span>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button onClick={(e) => handleNavClick(e, 'home')} className={`relative overflow-hidden p-3 rounded-2xl flex flex-col items-center gap-1 transition-all ${activeTab === 'home' ? 'bg-amber-500 text-white shadow-lg' : 'bg-slate-900 text-slate-400'}`}>
              <RippleContainer ripples={ripples['home'] || []} /><BookOpen className="w-6 h-6" /><span className="text-[10px] font-bold uppercase hidden md:block">Capa</span>
            </button>
            <button onClick={(e) => handleNavClick(e, 'magos')} className={`relative overflow-hidden p-3 rounded-2xl flex flex-col items-center gap-1 transition-all ${activeTab === 'magos' ? 'bg-amber-500 text-white shadow-lg' : 'bg-slate-900 text-slate-400'}`}>
              <RippleContainer ripples={ripples['magos'] || []} /><Users className="w-6 h-6" /><span className="text-[10px] font-bold uppercase hidden md:block">Amigos</span>
            </button>
            <button onClick={(e) => handleNavClick(e, 'jogo')} className={`relative overflow-hidden p-3 rounded-2xl flex flex-col items-center gap-1 transition-all ${activeTab === 'jogo' ? 'bg-amber-500 text-white shadow-lg' : 'bg-slate-900 text-slate-400'}`}>
              <RippleContainer ripples={ripples['jogo'] || []} /><Gamepad2 className="w-6 h-6" /><span className="text-[10px] font-bold uppercase hidden md:block">Jogo</span>
            </button>
            <button onClick={(e) => handleNavClick(e, 'dialogo')} className={`relative overflow-hidden p-3 rounded-2xl flex flex-col items-center gap-1 transition-all ${activeTab === 'dialogo' ? 'bg-amber-500 text-white shadow-lg' : 'bg-slate-900 text-slate-400'}`}>
              <RippleContainer ripples={ripples['dialogo'] || []} /><Music className="w-6 h-6" /><span className="text-[10px] font-bold uppercase hidden md:block">Ouvir</span>
            </button>
            <button onClick={(e) => handleNavClick(e, 'visoes')} className={`relative overflow-hidden p-3 rounded-2xl flex flex-col items-center gap-1 transition-all ${activeTab === 'visoes' ? 'bg-amber-500 text-white shadow-lg' : 'bg-slate-900 text-slate-400'}`}>
              <RippleContainer ripples={ripples['visoes'] || []} /><Compass className="w-6 h-6" /><span className="text-[10px] font-bold uppercase hidden md:block">Pintar</span>
            </button>
            <button onClick={handleMuteToggle} className={`relative overflow-hidden ml-2 p-4 rounded-full border-4 transition-all ${!isMuted ? 'bg-amber-500 border-amber-300 text-white' : 'bg-slate-800 border-slate-700 text-slate-500'}`}>
              <RippleContainer ripples={ripples['mute'] || []} />{!isMuted ? <Volume2 className="w-6 h-6" /> : <VolumeX className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </nav>

      <main className="flex-grow max-w-6xl mx-auto px-4 py-10 w-full relative z-10">
        {activeTab === 'home' && (
          <div className="space-y-12 animate-in fade-in zoom-in duration-1000">
            <section className="relative bg-gradient-to-br from-[#1e3a8a] via-[#0f172a] to-[#020617] rounded-[4rem] p-10 md:p-16 border-8 border-amber-600/40 shadow-2xl overflow-hidden">
              <div className="absolute top-10 right-10 opacity-20 animate-spin-slow"><Moon className="w-40 h-40 text-amber-200" /></div>
              
              <div className="relative z-10 flex flex-col items-center text-center space-y-10">
                <div className="flex justify-center gap-8 mb-4">
                  <div onClick={() => { playFestiveSound('king'); setKingAnimate(true); }} className={`flex flex-col items-center cursor-pointer transition-all ${kingAnimate ? 'scale-125 bounce-once' : ''}`} onAnimationEnd={() => setKingAnimate(false)}><div className="w-20 h-20 bg-blue-500/20 rounded-[1.5rem] flex items-center justify-center border-4 border-blue-400/50 shadow-2xl"><span className="text-4xl">👳‍♂️</span></div><span className="text-[10px] text-blue-400 font-black mt-2 uppercase">Rei</span></div>
                  <div onClick={() => { playFestiveSound('star'); setStarAnimate(true); }} className={`flex flex-col items-center cursor-pointer transition-all ${starAnimate ? 'rotate-180' : ''}`} onAnimationEnd={() => setStarAnimate(false)}><div className="w-28 h-28 bg-amber-500/40 rounded-full flex items-center justify-center border-4 border-amber-300 shadow-xl"><Star className="w-14 h-14 text-amber-200 fill-amber-200" /></div><span className="text-[10px] text-amber-300 font-black mt-2 uppercase">Estrela</span></div>
                  <div onClick={() => { playFestiveSound('camel'); setCamelAnimate(true); }} className={`flex flex-col items-center cursor-pointer transition-all ${camelAnimate ? 'animate-camel-walk' : ''}`} onAnimationEnd={() => setCamelAnimate(false)}><div className="w-20 h-20 bg-orange-500/20 rounded-[1.5rem] flex items-center justify-center border-4 border-orange-400/50 shadow-2xl"><span className="text-4xl">🐫</span></div><span className="text-[10px] text-orange-400 font-black mt-2 uppercase">Camelo</span></div>
                </div>

                <h1 className="text-5xl md:text-8xl font-cinzel font-black tracking-tighter drop-shadow-2xl iridescent-glow">Viagem de Magia</h1>
                
                <div className={`max-w-2xl transition-all duration-700 p-10 rounded-[3rem] border-4 relative ${isPlayingPoem ? 'bg-amber-500/30 border-amber-400 shadow-[0_0_60px_rgba(245,158,11,0.5)] scale-105' : 'bg-[#0a1535]/80 border-amber-500/20 shadow-2xl backdrop-blur-lg'}`}>
                  <div className="absolute -top-6 -left-6 bg-amber-500 p-4 rounded-2xl shadow-lg transform -rotate-12 animate-bounce"><ScrollText className="w-8 h-8 text-white" /></div>
                  
                  <div className="flex justify-center mb-10">
                    <button 
                      onClick={listenToPoem}
                      className={`group relative overflow-hidden flex items-center gap-6 px-12 py-7 rounded-[2.5rem] border-4 transition-all hover:scale-105 active:scale-95 ${isPlayingPoem ? 'bg-red-600 border-red-400 text-white shadow-[0_0_40px_rgba(220,38,38,0.5)]' : 'bg-amber-500 border-amber-300 text-white shadow-[0_0_50px_rgba(245,158,11,0.5)] animate-pulse'}`}
                    >
                      <RippleContainer ripples={ripples['listen-poem'] || []} />
                      {isPlayingPoem ? (
                        <>
                          {isGeneratingAudio ? <Loader2 className="w-9 h-9 animate-spin" /> : <Volume2 className="w-9 h-9 animate-pulse" />}
                          <span className="font-cinzel font-bold text-2xl uppercase tracking-tighter">{isGeneratingAudio ? 'A Criar Narração...' : 'Parar História'}</span>
                          <X className="w-8 h-8 ml-2" />
                        </>
                      ) : (
                        <>
                          <Play className="w-9 h-9 fill-current" />
                          <div className="flex flex-col items-start leading-none text-left">
                            <span className="font-cinzel font-bold text-2xl uppercase tracking-tighter text-white">COMEÇAR O LIVRO</span>
                            <span className="text-[10px] font-black uppercase opacity-70 tracking-[0.2em] text-white">Abrir História</span>
                          </div>
                          <Stars className="w-8 h-8 animate-pulse text-amber-200" />
                        </>
                      )}
                    </button>
                  </div>

                  <div className={`text-xl md:text-3xl text-amber-50 font-serif leading-relaxed italic space-y-6 font-medium transition-all duration-1000 ${isPlayingPoem ? 'opacity-100' : 'opacity-80'}`}>
                    {POEMA_REIS.split('\n\n').map((estrofe, idx) => (
                      <button 
                        key={idx} 
                        onClick={() => listenToStanza(estrofe, idx)}
                        className={`w-full text-left p-8 rounded-[2.5rem] border transition-all duration-700 relative group/stanza ${
                          isPlayingPoem || stanzaPlaying === idx 
                          ? 'bg-amber-500/25 border-amber-300 text-white shadow-inner scale-102 transform translate-y-[-4px]' 
                          : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-amber-500/30'
                        }`}
                      >
                        {estrofe.split('\n').map((linha, lIdx) => (
                          <span key={lIdx} className="block">{linha}</span>
                        ))}
                        <div className={`absolute top-4 right-4 transition-opacity ${stanzaPlaying === idx ? 'opacity-100' : 'opacity-0 group-hover/stanza:opacity-40'}`}>
                          {isGeneratingAudio && stanzaPlaying === idx ? <Loader2 className="w-6 h-6 animate-spin" /> : <Volume2 className="w-6 h-6" />}
                        </div>
                      </button>
                    ))}
                  </div>
                  <p className="mt-6 text-amber-200/40 text-xs font-black uppercase tracking-widest">Dica: Clica numa estrofe para a ouvires sozinha!</p>
                </div>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'jogo' && <div className="animate-in slide-in-from-right duration-700"><PoemGame /></div>}
        {activeTab === 'magos' && (
          <div className="space-y-12 animate-in slide-in-from-bottom duration-700">
            <div className="text-center bg-[#0a1535]/50 p-10 rounded-[3rem] border-4 border-amber-500/20 shadow-2xl backdrop-blur-md">
                <h2 className="text-5xl font-cinzel text-amber-500 font-black uppercase tracking-tighter">Os Nossos Amigos Reis</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
              {MAGOS_INFO.map((mago) => (
                <MagiCard 
                  key={mago.nome} 
                  mago={mago} 
                  onStartActivity={(type) => { playClickSound(); setActiveActivity({ mago, type }); }} 
                />
              ))}
            </div>
          </div>
        )}
        {activeTab === 'dialogo' && <div className="animate-in fade-in duration-700"><VoiceChat /></div>}
        {activeTab === 'visoes' && <div className="animate-in fade-in duration-700"><VisionGenerator /></div>}
      </main>

      {activeActivity && (
        <ActivityWorkspace 
          mago={activeActivity.mago} 
          type={activeActivity.type} 
          onClose={() => { playClickSound(); setActiveActivity(null); }} 
        />
      )}

      <footer className="mt-20 border-t-8 border-amber-600/30 py-16 bg-[#0a1535] relative z-10 text-center space-y-6">
        <div className="flex justify-center gap-6">{[1,2,3,4,5,6,7].map(i => <Star key={i} className={`w-8 h-8 text-amber-500/30 animate-pulse`} />)}</div>
        <div className="space-y-2">
          <p className="font-cinzel text-amber-500 text-2xl tracking-widest uppercase font-black">Eram os 3 Reis Magos</p>
          <p className="font-cinzel text-amber-600/70 text-lg tracking-widest uppercase font-bold">Marlene Pires 2026</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
