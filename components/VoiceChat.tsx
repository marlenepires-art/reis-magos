
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, Modality } from '@google/genai';
import { Mic, MicOff, Star, Sparkles, Loader2, Music, AlertCircle } from 'lucide-react';
import { SYSTEM_INSTRUCTION } from '../constants';
import { encode, decode, decodeAudioData } from '../services/audioUtils';

const VoiceChat: React.FC = () => {
  const [isActive, setIsActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [transcription, setTranscription] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const sessionRef = useRef<any>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const ambientMusicRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!ambientMusicRef.current) {
      ambientMusicRef.current = new Audio('https://www.chosic.com/wp-content/uploads/2021/11/We-Three-Kings-Instrumental.mp3');
      ambientMusicRef.current.loop = true;
      ambientMusicRef.current.volume = 0.15;
    }

    const playAmbient = () => {
      ambientMusicRef.current?.play().catch(() => {
        console.log("Música ambiente aguardando interação do utilizador.");
      });
    };

    playAmbient();

    return () => {
      if (ambientMusicRef.current) {
        ambientMusicRef.current.pause();
        ambientMusicRef.current.currentTime = 0;
      }
    };
  }, []);

  const stopSession = useCallback(() => {
    if (sessionRef.current) {
      sessionRef.current = null;
    }
    setIsActive(false);
    setIsConnecting(false);
    sourcesRef.current.forEach(source => source.stop());
    sourcesRef.current.clear();
    
    if (ambientMusicRef.current) ambientMusicRef.current.volume = 0.15;
  }, []);

  const startSession = async () => {
    if (isConnecting) return;
    setIsConnecting(true);
    setError(null);
    
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      }
      if (!outputAudioContextRef.current) {
        outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }

      // Garantir que os contextos de áudio estão ativos (necessário em alguns browsers)
      await audioContextRef.current.resume();
      await outputAudioContextRef.current.resume();

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }).catch(err => {
        throw new Error("Não conseguimos aceder ao teu microfone. Verifica as permissões!");
      });

      if (ambientMusicRef.current) ambientMusicRef.current.volume = 0.08;

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Charon' } } },
          systemInstruction: SYSTEM_INSTRUCTION,
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
        callbacks: {
          onopen: () => {
            setIsConnecting(false);
            setIsActive(true);
            const source = audioContextRef.current!.createMediaStreamSource(stream);
            const scriptProcessor = audioContextRef.current!.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (e) => {
              // Reliar exclusivamente no resolve da sessionPromise conforme diretrizes
              const inputData = e.inputBuffer.getChannelData(0);
              const int16 = new Int16Array(inputData.length);
              for (let i = 0; i < inputData.length; i++) int16[i] = inputData[i] * 32768;
              const pcmBlob = { 
                data: encode(new Uint8Array(int16.buffer)), 
                mimeType: 'audio/pcm;rate=16000' 
              };
              
              sessionPromise.then(session => {
                if (session) {
                  session.sendRealtimeInput({ media: pcmBlob });
                }
              }).catch(() => {});
            };
            
            source.connect(scriptProcessor);
            scriptProcessor.connect(audioContextRef.current!.destination);
          },
          onmessage: async (message) => {
            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio && outputAudioContextRef.current) {
              const ctx = outputAudioContextRef.current;
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              const audioBuffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
              const source = ctx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(ctx.destination);
              source.addEventListener('ended', () => sourcesRef.current.delete(source));
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += audioBuffer.duration;
              sourcesRef.current.add(source);
            }
            if (message.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => s.stop());
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
            }
            if (message.serverContent?.inputTranscription) {
               setTranscription(prev => `Tu: ${message.serverContent?.inputTranscription?.text}\n${prev}`);
            }
            if (message.serverContent?.outputTranscription) {
               setTranscription(prev => `Guia: ${message.serverContent?.outputTranscription?.text}\n${prev}`);
            }
          },
          onerror: (e) => {
            console.error("Erro na sessão Live:", e);
            setError("Houve um pequeno problema na ligação mágica. Tenta de novo!");
            stopSession();
          },
          onclose: () => stopSession()
        }
      });
      sessionRef.current = await sessionPromise;
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Erro ao iniciar a conversa.");
      setIsConnecting(false);
    }
  };

  return (
    <div className="flex flex-col items-center space-y-8 p-10 bg-[#0a1535] rounded-[4rem] border-8 border-amber-500/20 backdrop-blur-sm max-w-2xl mx-auto shadow-2xl relative overflow-hidden">
      <div className="absolute -top-10 -right-10 opacity-10 rotate-12">
        <Music className="w-32 h-32 text-amber-400" />
      </div>

      <div className="text-center relative z-10">
        <h3 className="text-3xl font-cinzel text-amber-400 mb-2 flex items-center justify-center gap-3 font-black uppercase">
          <Sparkles className="w-8 h-8" /> Fala com o Guia <Sparkles className="w-8 h-8" />
        </h3>
        <p className="text-amber-100/70 text-lg italic font-medium">
          Carrega no botão e diz "Olá"! O guia vai contar-te uma história fantástica com música mágica.
        </p>
      </div>

      {error && (
        <div className="bg-red-500/20 border-2 border-red-500 p-4 rounded-2xl flex items-center gap-3 text-red-200 animate-in fade-in slide-in-from-top">
          <AlertCircle className="w-6 h-6 flex-shrink-0" />
          <p className="text-sm font-bold">{error}</p>
        </div>
      )}

      <div className="relative">
        <div className={`absolute inset-0 bg-amber-400 rounded-full blur-3xl opacity-30 animate-pulse ${isActive ? 'scale-150' : 'scale-0'} transition-transform duration-1000`}></div>
        <button
          onClick={isActive ? stopSession : startSession}
          disabled={isConnecting}
          className={`relative z-10 w-32 h-32 rounded-full flex items-center justify-center transition-all duration-300 transform active:scale-90 border-b-8 shadow-2xl ${
            isActive ? 'bg-red-500 border-red-800' : 'bg-amber-500 border-amber-800'
          } ${isConnecting ? 'cursor-not-allowed opacity-70' : ''}`}
        >
          {isConnecting ? <Loader2 className="w-14 h-14 text-white animate-spin" /> : isActive ? <MicOff className="w-14 h-14 text-white" /> : <Mic className="w-14 h-14 text-white" />}
        </button>
      </div>

      <div className="w-full h-56 overflow-y-auto bg-black/40 rounded-[2rem] p-6 font-serif text-lg space-y-4 border-4 border-slate-800 scrollbar-hide shadow-inner">
        {transcription ? transcription.split('\n').map((line, i) => (
          <div key={i} className={`p-3 rounded-2xl ${line.startsWith('Tu:') ? 'bg-amber-500/10 text-amber-200 border-l-4 border-amber-500' : 'bg-white/5 text-slate-100 border-l-4 border-blue-500'}`}>
            {line}
          </div>
        )) : <div className="text-slate-600 italic text-center pt-20 font-bold uppercase tracking-widest text-sm">O Guia está à espera do teu "Olá"...</div>}
      </div>

      <div className="flex gap-6 text-[12px] text-amber-500 font-black uppercase tracking-[0.3em] items-center">
        <Music className="w-4 h-4 animate-bounce" />
        <span>Ambiente Festivo Ativado</span>
        <Music className="w-4 h-4 animate-bounce" />
      </div>
    </div>
  );
};

export default VoiceChat;
