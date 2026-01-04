
import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Mago } from '../types';
import { X, Volume2, Eraser, Sparkles, BookOpen, PenTool, Star, CheckCircle, RotateCcw, Keyboard, Loader2, Mic, MicOff, AlertCircle, ThumbsUp, ArrowLeft, ArrowRight } from 'lucide-react';
import { GoogleGenAI, Modality, Type } from '@google/genai';
import { decode, decodeAudioData } from '../services/audioUtils';

interface ActivityWorkspaceProps {
  mago: Mago;
  type: 'reading' | 'writing';
  onClose: () => void;
}

const ActivityWorkspace: React.FC<ActivityWorkspaceProps> = ({ mago, type, onClose }) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isNarrating, setIsNarrating] = useState(false);
  const [isInstructionSpeaking, setIsInstructionSpeaking] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [speechFeedback, setSpeechFeedback] = useState<{ status: 'idle' | 'success' | 'retry', message: string }>({ status: 'idle', message: '' });
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [typedChars, setTypedChars] = useState<string>("");
  const [showKeyboardHint, setShowKeyboardHint] = useState(false);
  
  const audioCtxRef = useRef<AudioContext | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const clickSoundRef = useRef<HTMLAudioElement | null>(null);

  const totalActivities = type === 'reading' ? mago.atividadesLeitura.length : mago.atividadesEscrita.length;
  
  const currentActivityText = type === 'reading' ? mago.atividadesLeitura[currentIdx] : mago.atividadesEscrita[currentIdx].instrucao;
  const targetWord = type === 'reading' 
    ? (mago.atividadesLeitura[currentIdx].split(':')[1]?.trim().split(' ')[0].replace(/[^a-zA-ZáéíóúÁÉÍÓÚ]/g, '').toUpperCase() || "REI")
    : mago.atividadesEscrita[currentIdx].palavra.toUpperCase();

  const playClickSound = () => {
    if (!clickSoundRef.current) {
      clickSoundRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3');
      clickSoundRef.current.volume = 0.2;
    }
    clickSoundRef.current.currentTime = 0;
    clickSoundRef.current.play().catch(() => {});
  };

  useEffect(() => {
    if (type === 'writing' && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#f59e0b';
      }
    }
  }, [type, currentIdx]);

  const handleNext = () => {
    if (currentIdx < totalActivities - 1) {
      playClickSound();
      setCurrentIdx(prev => prev + 1);
      clearCanvas();
      setSpeechFeedback({ status: 'idle', message: '' });
    }
  };

  const handlePrev = () => {
    if (currentIdx > 0) {
      playClickSound();
      setCurrentIdx(prev => prev - 1);
      clearCanvas();
      setSpeechFeedback({ status: 'idle', message: '' });
    }
  };

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (type === 'writing') {
      const key = e.key.toUpperCase();
      if (targetWord.startsWith(typedChars + key)) {
        setTypedChars(prev => prev + key);
        new Audio('https://assets.mixkit.co/active_storage/sfx/2018/2018-preview.mp3').play().catch(() => {});
      } else if (e.key === 'Backspace') {
        setTypedChars(prev => prev.slice(0, -1));
      }
    }
  }, [type, targetWord, typedChars]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const narrarTexto = async (texto: string, isInstruction: boolean = false) => {
    if (isNarrating || isInstructionSpeaking) return;
    if (isInstruction) setIsInstructionSpeaking(true);
    else setIsNarrating(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Lê este texto de forma clara e educativa, OBRIGATORIAMENTE com o sotaque de Portugal (Europeu). Pronuncia bem as sílabas e as consoantes conforme o sotaque de Lisboa. Não uses entoação brasileira: ${texto}`;
      
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } } },
        },
      });

      const data = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (data) {
        if (!audioCtxRef.current) audioCtxRef.current = new AudioContext({ sampleRate: 24000 });
        const buffer = await decodeAudioData(decode(data), audioCtxRef.current, 24000, 1);
        const source = audioCtxRef.current.createBufferSource();
        source.buffer = buffer;
        source.connect(audioCtxRef.current.destination);
        source.onended = () => {
          if (isInstruction) setIsInstructionSpeaking(false);
          else setIsNarrating(false);
        };
        source.start();
      } else {
        setIsInstructionSpeaking(false);
        setIsNarrating(false);
      }
    } catch (e) {
      console.error(e);
      setIsInstructionSpeaking(false);
      setIsNarrating(false);
    }
  };

  const startListening = async () => {
    setSpeechFeedback({ status: 'idle', message: '' });
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];
      mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        await analyzeSpeech(audioBlob);
      };
      mediaRecorder.start();
      setIsRecording(true);
      setTimeout(() => { if (mediaRecorderRef.current?.state === 'recording') stopListening(); }, 3000);
    } catch (err) {
      setSpeechFeedback({ status: 'retry', message: 'Verifica o microfone!' });
    }
  };

  const stopListening = () => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  const analyzeSpeech = async (audioBlob: Blob) => {
    setIsAnalyzing(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      reader.onloadend = async () => {
        const base64Audio = (reader.result as string).split(',')[1];
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: [{ parts: [
            { inlineData: { data: base64Audio, mimeType: 'audio/webm' } },
            { text: `A criança devia dizer a palavra "${targetWord}". Analisa se a pronúncia está correta no sotaque de Portugal (PT-PT Europeu). Responde JSON com: "correto" (boolean) e "mensagem" (string curta de incentivo em PT-PT).` }
          ]}],
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: { correto: { type: Type.BOOLEAN }, mensagem: { type: Type.STRING } },
              required: ['correto', 'mensagem']
            }
          }
        });
        const result = JSON.parse(response.text || '{}');
        setSpeechFeedback({ status: result.correto ? 'success' : 'retry', message: result.mensagem });
        if (result.correto) new Audio('https://assets.mixkit.co/active_storage/sfx/2018/2018-preview.mp3').play();
        narrarTexto(result.mensagem);
        setIsAnalyzing(false);
      };
    } catch (err) { setIsAnalyzing(false); }
  };

  const startDrawing = (e: any) => { setIsDrawing(true); draw(e); };
  const stopDrawing = () => { setIsDrawing(false); canvasRef.current?.getContext('2d')?.beginPath(); };
  const draw = (e: any) => {
    if (!isDrawing || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
    const y = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
    ctx?.lineTo(x, y);
    ctx?.stroke();
  };

  const clearCanvas = () => {
    const ctx = canvasRef.current?.getContext('2d');
    ctx?.clearRect(0, 0, 800, 600);
    setTypedChars("");
  };

  return (
    <div className="fixed inset-0 z-[100] bg-[#050b1f] flex flex-col items-center justify-center p-6 animate-in fade-in zoom-in duration-500">
      <div className="max-w-4xl w-full bg-[#0a1535] rounded-[4rem] border-8 border-amber-500/30 shadow-[0_0_100px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col h-[90vh]">
        
        <div className="p-8 border-b-4 border-amber-500/20 flex justify-between items-center bg-black/20">
          <div className="flex items-center gap-4">
            <div className={`p-4 rounded-3xl ${type === 'reading' ? 'bg-blue-600' : 'bg-orange-600'}`}>
              {type === 'reading' ? <BookOpen className="w-8 h-8 text-white" /> : <PenTool className="w-8 h-8 text-white" />}
            </div>
            <div>
              <h2 className="text-3xl font-cinzel font-black text-amber-400 uppercase leading-none">
                {type === 'reading' ? 'Oficina de Leitura' : 'Oficina de Escrita'}
              </h2>
              <p className="text-amber-100/50 font-bold uppercase text-[10px] tracking-widest mt-1">Missão {currentIdx + 1} de {totalActivities} • {mago.nome}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-4 bg-red-500 hover:bg-red-400 text-white rounded-2xl transition-all active:scale-90 shadow-xl">
            <X className="w-8 h-8" />
          </button>
        </div>

        <div className="flex-grow p-10 overflow-y-auto flex flex-col items-center justify-center space-y-10">
          
          <div className="w-full text-center space-y-8">
            <div className="bg-black/40 p-12 rounded-[4rem] border-4 border-amber-500/30 shadow-inner">
              <h3 className="text-8xl font-cinzel font-black text-white tracking-widest drop-shadow-2xl uppercase">
                {targetWord}
              </h3>
            </div>

            <div className="relative bg-white/5 p-8 rounded-[3rem] border-2 border-dashed border-white/10 max-w-2xl mx-auto">
              <p className="text-2xl text-amber-100/80 italic font-medium">"{currentActivityText}"</p>
              <button onClick={() => narrarTexto(currentActivityText, true)} className="mt-4 p-4 bg-amber-500/20 text-amber-500 rounded-full hover:bg-amber-500/40 transition-all">
                {isInstructionSpeaking ? <Loader2 className="w-6 h-6 animate-spin" /> : <Volume2 className="w-6 h-6" />}
              </button>
            </div>

            {type === 'writing' && (
              <div className="relative bg-white rounded-[3rem] shadow-2xl border-8 border-slate-800 overflow-hidden w-full max-w-2xl aspect-[16/9] mx-auto cursor-crosshair">
                <canvas ref={canvasRef} width={800} height={450} onMouseDown={startDrawing} onMouseUp={stopDrawing} onMouseMove={draw} onTouchStart={startDrawing} onTouchEnd={stopDrawing} className="w-full h-full" />
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center text-[10rem] font-cinzel font-black text-amber-500/10 uppercase select-none">{typedChars}</div>
                <button onClick={clearCanvas} className="absolute top-4 right-4 p-4 bg-slate-800 text-white rounded-2xl"><Eraser className="w-6 h-6" /></button>
              </div>
            )}

            {type === 'reading' && (
              <div className="flex flex-col items-center gap-6">
                <div className="flex gap-4">
                  <button onClick={() => narrarTexto(targetWord)} className="flex items-center gap-4 px-10 py-6 rounded-3xl font-cinzel text-2xl font-black bg-blue-500 text-white shadow-xl">
                    <Volume2 className="w-8 h-8" /> OUVIR
                  </button>
                  <button onClick={isRecording ? stopListening : startListening} className={`flex items-center gap-4 px-10 py-6 rounded-3xl font-cinzel text-2xl font-black text-white shadow-xl ${isRecording ? 'bg-red-500 animate-pulse' : 'bg-amber-50'}`}>
                    {isAnalyzing ? <Loader2 className="w-8 h-8 animate-spin" /> : <Mic className="w-8 h-8" />}
                    {isAnalyzing ? 'ANALISAR...' : isRecording ? 'PARAR' : 'LER'}
                  </button>
                </div>
                {speechFeedback.message && (
                  <div className={`p-6 rounded-[2.5rem] border-4 flex items-center gap-4 animate-in fade-in ${speechFeedback.status === 'success' ? 'bg-green-500/20 border-green-500 text-green-400' : 'bg-red-500/20 border-red-500 text-red-400'}`}>
                    {speechFeedback.status === 'success' ? <ThumbsUp className="w-8 h-8" /> : <AlertCircle className="w-8 h-8" />}
                    <p className="text-xl font-black uppercase">{speechFeedback.message}</p>
                  </div>
                )}
              </div>
            )}
          </div>

        </div>

        <div className="p-8 bg-black/40 flex items-center justify-between px-16 border-t-4 border-amber-500/20">
          <button 
            onClick={handlePrev} 
            disabled={currentIdx === 0}
            className={`flex items-center gap-3 px-8 py-4 rounded-2xl font-black uppercase transition-all ${currentIdx === 0 ? 'opacity-20 cursor-not-allowed' : 'bg-slate-700 text-white hover:bg-slate-600'}`}
          >
            <ArrowLeft className="w-6 h-6" /> Anterior
          </button>

          <div className="flex gap-2">
            {[...Array(totalActivities)].map((_, i) => (
              <div key={i} className={`w-3 h-3 rounded-full transition-all ${i === currentIdx ? 'bg-amber-500 scale-150' : 'bg-white/20'}`} />
            ))}
          </div>

          {currentIdx === totalActivities - 1 ? (
            <button onClick={onClose} className="bg-green-600 text-white px-8 py-4 rounded-2xl font-black uppercase flex items-center gap-3 shadow-xl">
              CONCLUÍDO <CheckCircle className="w-6 h-6" />
            </button>
          ) : (
            <button onClick={handleNext} className="bg-amber-500 text-white px-8 py-4 rounded-2xl font-black uppercase flex items-center gap-3 shadow-xl hover:bg-amber-400">
              Seguinte <ArrowRight className="w-6 h-6" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ActivityWorkspace;
