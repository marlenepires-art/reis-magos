
import React, { useRef, useState, useEffect } from 'react';
import { Mago } from '../types';
import { Gift, MapPin, Sparkles, BookOpen, PenTool, ArrowRight, Volume2, Loader2, HelpCircle, AudioLines } from 'lucide-react';
import { GoogleGenAI, Modality } from '@google/genai';
import { decode, decodeAudioData } from '../services/audioUtils';

interface MagiCardProps {
  mago: Mago;
  onStartActivity: (type: 'reading' | 'writing') => void;
}

const MagiCard: React.FC<MagiCardProps> = ({ mago, onStartActivity }) => {
  const [showGiftInfo, setShowGiftInfo] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const hoverMusicRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const musicUrl = 'https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3'; 
    hoverMusicRef.current = new Audio(musicUrl);
    hoverMusicRef.current.loop = true;
    hoverMusicRef.current.volume = 0.15;

    return () => {
      if (hoverMusicRef.current) {
        hoverMusicRef.current.pause();
        hoverMusicRef.current = null;
      }
    };
  }, []);

  const handleMouseEnter = () => {
    if (hoverMusicRef.current) {
      hoverMusicRef.current.play().catch(() => {});
    }
  };

  const handleMouseLeave = () => {
    if (hoverMusicRef.current) {
      hoverMusicRef.current.pause();
      hoverMusicRef.current.currentTime = 0;
    }
  };

  const narrarTexto = async (texto: string, voice: string = 'Puck', isNameOnly: boolean = false) => {
    if (activeSourceRef.current) {
      try {
        activeSourceRef.current.stop();
      } catch (e) {}
    }

    setIsSpeaking(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = isNameOnly 
        ? `Diz apenas o nome "${texto}" com sotaque de Portugal (Europeu). Pronuncia o nome de forma clara e pausada, sem qualquer influência brasileira.`
        : `Lê este texto de forma majestosa e bondosa, usando OBRIGATORIAMENTE o sotaque de Portugal (PT-PT). Usa vocabulário europeu e entoação típica de Lisboa ou Coimbra. Não uses sotaque brasileiro: ${texto}`;
      
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { 
            voiceConfig: { 
              prebuiltVoiceConfig: { voiceName: voice } 
            } 
          },
        },
      });

      const data = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (data) {
        if (!audioCtxRef.current) {
          audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
        if (audioCtxRef.current.state === 'suspended') await audioCtxRef.current.resume();

        const buffer = await decodeAudioData(decode(data), audioCtxRef.current, 24000, 1);
        const source = audioCtxRef.current.createBufferSource();
        source.buffer = buffer;
        source.connect(audioCtxRef.current.destination);
        source.onended = () => {
          setIsSpeaking(false);
          activeSourceRef.current = null;
        };
        activeSourceRef.current = source;
        source.start();
      } else { 
        setIsSpeaking(false); 
      }
    } catch (e) { 
      setIsSpeaking(false); 
    }
  };

  const getVoiceForMago = (nome: string) => {
    if (nome.includes("Belchior")) return "Charon";
    if (nome.includes("Gaspar")) return "Puck";
    if (nome.includes("Baltasar")) return "Kore";
    return "Puck";
  };

  const getGiftExplanation = (presente: string) => {
    switch (presente.toLowerCase()) {
      case 'ouro': return "O Ouro é um metal precioso que brilha como o sol! Ofereci-o para mostrar que o Menino é o Rei dos Reis.";
      case 'incenso': return "O Incenso é uma resina perfumada que deita um fumo mágico que sobe até ao céu.";
      case 'mirra': return "A Mirra é um óleo especial da terra, para proteger e cuidar da pele.";
      default: return "";
    }
  };

  const getGiftStyles = (presente: string) => {
    switch (presente.toLowerCase()) {
      case 'ouro': return 'bg-amber-500 border-amber-300 text-white shadow-amber-900/40';
      case 'incenso': return 'bg-purple-600 border-purple-400 text-white shadow-purple-900/40';
      case 'mirra': return 'bg-emerald-600 border-emerald-400 text-white shadow-emerald-900/40';
      default: return 'bg-slate-700 border-slate-700 text-white';
    }
  };

  const getCardTheme = (nome: string) => {
    if (nome.includes("Belchior")) return "from-blue-900/40 to-blue-950 border-blue-500/40";
    if (nome.includes("Gaspar")) return "from-amber-900/40 to-amber-950 border-amber-500/40";
    if (nome.includes("Baltasar")) return "from-emerald-900/40 to-emerald-950 border-emerald-500/40";
    return "from-slate-900 to-slate-950 border-white/10";
  };

  const handleOuvirHistoria = () => {
    const textoCompleto = `Olá! Eu sou o ${mago.nome}. Vim da ${mago.origem}. ${mago.descricao} Trouxe o ${mago.presente} para o Menino Jesus. ${getGiftExplanation(mago.presente)}`;
    narrarTexto(textoCompleto, getVoiceForMago(mago.nome));
  };

  const handleOuvirNome = (e: React.MouseEvent) => {
    e.stopPropagation();
    narrarTexto(mago.nome, 'Puck', true);
  };

  return (
    <div 
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`group relative overflow-hidden rounded-[4rem] bg-gradient-to-br border-8 transition-all duration-700 shadow-2xl flex flex-col h-full p-8 ${getCardTheme(mago.nome)}`}
    >
      <div className="absolute top-6 right-8">
        <button 
          onClick={handleOuvirHistoria}
          disabled={isSpeaking}
          className="bg-amber-500 p-4 rounded-2xl shadow-xl hover:scale-110 active:scale-95 transition-all text-white disabled:opacity-50 border-b-4 border-amber-700"
          title="Ouvir a minha história"
        >
          {isSpeaking ? <Loader2 className="w-6 h-6 animate-spin" /> : <Volume2 className="w-6 h-6 animate-pulse" />}
        </button>
      </div>

      <div className="flex flex-col flex-grow space-y-6 pt-4">
        <div className="text-center space-y-2">
            <h2 className="text-amber-500 font-cinzel font-black uppercase text-lg tracking-[0.1em] block mb-4 pr-12">
              Lê o que está escrito
            </h2>
            <div className="flex items-center justify-center gap-3">
              <h3 className="text-4xl font-cinzel text-amber-400 font-black tracking-tighter uppercase leading-tight drop-shadow-lg">
                {mago.nome}
              </h3>
              <button 
                onClick={handleOuvirNome}
                disabled={isSpeaking}
                className="p-3 bg-amber-400/20 rounded-full hover:bg-amber-400/40 transition-all text-amber-400 disabled:opacity-30 active:scale-90 shadow-lg border border-amber-400/30"
                title="Ouvir apenas o nome"
              >
                <AudioLines className="w-6 h-6" />
              </button>
            </div>
            <div className="flex items-center justify-center gap-2 text-slate-400 font-bold italic pt-2">
              <MapPin className="w-5 h-5 text-amber-600" />
              <span>Vindo da {mago.origem}</span>
            </div>
        </div>

        <div className="relative group/gift-container">
          <button 
            onClick={() => { 
              setShowGiftInfo(!showGiftInfo); 
              if(!showGiftInfo) narrarTexto(`Eu trouxe o ${mago.presente}. ${getGiftExplanation(mago.presente)}`, getVoiceForMago(mago.nome)); 
            }} 
            className={`w-full flex items-center justify-center gap-4 text-3xl py-6 rounded-[2.5rem] border-b-8 shadow-2xl transition-all hover:brightness-110 active:scale-95 outline-none ${getGiftStyles(mago.presente)}`}
          >
              <Gift className="w-9 h-9" />
              <span className="font-black uppercase tracking-[0.1em]">{mago.presente}</span>
              <HelpCircle className="w-6 h-6 text-white/50" />
          </button>
          
          {showGiftInfo && (
            <div className="absolute bottom-full left-0 w-full mb-6 animate-in fade-in zoom-in z-20">
              <div className="bg-amber-50 p-6 rounded-[2.5rem] shadow-2xl border-4 border-amber-500 text-slate-900 text-base font-black leading-relaxed">
                <div className="flex items-center gap-3 mb-2 text-amber-600">
                  <Sparkles className="w-6 h-6" />
                  <span className="uppercase text-xs tracking-widest font-black">Curiosidade</span>
                </div>
                {getGiftExplanation(mago.presente)}
              </div>
            </div>
          )}
        </div>

        <div className="text-xl text-amber-50/80 leading-snug italic font-medium bg-white/5 p-8 rounded-[3rem] border border-white/10 text-center shadow-inner">
          "{mago.descricao}"
        </div>

        <div className="mt-4 space-y-4 bg-black/40 p-6 rounded-[3.5rem] border-2 border-dashed border-white/10">
            <button 
              onClick={() => onStartActivity('reading')} 
              className="w-full flex items-center gap-5 p-5 rounded-3xl bg-blue-600 hover:bg-blue-500 text-white border-b-4 border-blue-800 transition-all hover:translate-y-[-2px] hover:brightness-110 active:translate-y-[2px] active:scale-95 shadow-xl"
            >
                <div className="p-3 bg-white/20 rounded-2xl"><BookOpen className="w-6 h-6" /></div>
                <div className="flex-grow text-left">
                  <p className="text-[10px] font-black uppercase tracking-tighter opacity-80">Jornada das Letras</p>
                  <p className="text-lg font-black leading-tight uppercase">Desafios de Leitura</p>
                </div>
                <ArrowRight className="w-6 h-6 opacity-40" />
            </button>
            <button 
              onClick={() => onStartActivity('writing')} 
              className="w-full flex items-center gap-5 p-5 rounded-3xl bg-orange-600 hover:bg-orange-500 text-white border-b-4 border-orange-800 transition-all hover:translate-y-[-2px] hover:brightness-110 active:translate-y-[2px] active:scale-95 shadow-xl"
            >
                <div className="p-3 bg-white/20 rounded-2xl"><PenTool className="w-6 h-6" /></div>
                <div className="flex-grow text-left">
                  <p className="text-[10px] font-black uppercase tracking-tighter opacity-80">Oficina de Escrita</p>
                  <p className="text-lg font-black leading-tight uppercase">Missões de Arte</p>
                </div>
                <ArrowRight className="w-6 h-6 opacity-40" />
            </button>
        </div>
      </div>
    </div>
  );
};

export default MagiCard;
