
import React, { useState, useRef } from 'react';
import { JOGO_POEMA } from '../constants';
import { Sparkles, CheckCircle2, XCircle, Trophy, RefreshCcw, Volume2, User, Star } from 'lucide-react';
import { GoogleGenAI, Modality } from '@google/genai';
import { decode, decodeAudioData } from '../services/audioUtils';

const PoemGame: React.FC = () => {
  const [playerName, setPlayerName] = useState("");
  const [isStarted, setIsStarted] = useState(false);
  const [step, setStep] = useState(0);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [isNarrating, setIsNarrating] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);

  const playFeedbackSound = (type: 'correct' | 'wrong') => {
    const sound = new Audio(
      type === 'correct' 
        ? 'https://assets.mixkit.co/active_storage/sfx/2018/2018-preview.mp3' 
        : 'https://assets.mixkit.co/active_storage/sfx/2014/2014-preview.mp3'
    );
    sound.volume = 0.3;
    sound.play().catch(() => {});
  };

  const narrarSucesso = async (palavra: string) => {
    if (isNarrating) return;
    setIsNarrating(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `És uma criança de Portugal muito feliz. Diz: "Boa, ${playerName}! A palavra certa é ${palavra}! Estás a ir muito bem!" OBRIGATORIAMENTE em Português de Portugal (Europeu). Pronuncia o "s" final como "sh" e o "e" de forma fechada, como é típico em Portugal. Não uses sotaque do Brasil.`;
      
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
        source.onended = () => setIsNarrating(false);
        source.start();
      } else {
        setIsNarrating(false);
      }
    } catch (e) {
      console.error(e);
      setIsNarrating(false);
    }
  };

  const handleOptionClick = (option: string) => {
    if (feedback || finished) return;

    if (option === JOGO_POEMA[step].correta) {
      setFeedback('correct');
      setScore(prev => prev + 1);
      playFeedbackSound('correct');
      narrarSucesso(option);
      
      setTimeout(() => {
        setFeedback(null);
        if (step < JOGO_POEMA.length - 1) {
          setStep(prev => prev + 1);
        } else {
          setFinished(true);
        }
      }, 3000);
    } else {
      setFeedback('wrong');
      playFeedbackSound('wrong');
      setTimeout(() => setFeedback(null), 1000);
    }
  };

  const startGame = (e: React.FormEvent) => {
    e.preventDefault();
    if (playerName.trim()) {
      setIsStarted(true);
    }
  };

  const restart = () => {
    setStep(0);
    setScore(0);
    setFinished(false);
    setFeedback(null);
    setIsStarted(false);
    setPlayerName("");
  };

  if (!isStarted) {
    return (
      <div className="max-w-xl mx-auto bg-[#0a1535] p-12 rounded-[4rem] border-8 border-amber-500/20 shadow-2xl text-center space-y-8 animate-in zoom-in duration-500">
        <div className="w-24 h-24 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto border-4 border-amber-500">
          <User className="w-12 h-12 text-amber-500" />
        </div>
        <h2 className="text-4xl font-cinzel text-amber-400 font-black uppercase">Como te chamas?</h2>
        <form onSubmit={startGame} className="space-y-6">
          <input
            type="text"
            required
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            placeholder="Escreve o teu nome aqui..."
            className="w-full bg-black/40 border-4 border-amber-900/30 rounded-3xl px-8 py-5 text-2xl text-amber-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-500 transition-all text-center"
          />
          <button
            type="submit"
            className="w-full bg-amber-500 hover:bg-amber-400 text-white py-5 rounded-3xl font-cinzel text-2xl font-black shadow-lg transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-3"
          >
            Começar Jogo <Star className="w-8 h-8 fill-current" />
          </button>
        </form>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="bg-[#0a1535] p-12 rounded-[4rem] border-8 border-amber-500/20 text-center space-y-8 animate-in zoom-in duration-500">
        <div className="w-32 h-32 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto border-4 border-amber-500">
          <Trophy className="w-16 h-16 text-amber-500 animate-bounce" />
        </div>
        <h2 className="text-5xl font-cinzel text-amber-400 font-black uppercase">Parabéns, {playerName}!</h2>
        <p className="text-2xl text-slate-300">És um verdadeiro Maguito! Completaste o poema todo.</p>
        <div className="text-6xl font-black text-amber-500">{score} / {JOGO_POEMA.length}</div>
        <button 
          onClick={restart}
          className="bg-amber-500 hover:bg-amber-400 text-white px-10 py-5 rounded-3xl font-cinzel text-2xl font-black flex items-center gap-4 mx-auto transition-all hover:scale-105 active:scale-95 shadow-xl"
        >
          Jogar de novo <RefreshCcw className="w-8 h-8" />
        </button>
      </div>
    );
  }

  const currentChallenge = JOGO_POEMA[step];

  return (
    <div className="max-w-3xl mx-auto bg-[#0a1535] p-10 md:p-16 rounded-[4rem] border-8 border-amber-500/20 shadow-2xl relative overflow-hidden">
      <div className="absolute top-6 left-10 text-amber-500/30 font-cinzel text-xl font-bold">
        Jogador: {playerName}
      </div>
      <div className="absolute top-6 right-10 text-amber-500/30 font-cinzel text-xl font-bold">
        Desafio {step + 1} de {JOGO_POEMA.length}
      </div>

      <div className="space-y-12">
        <div className="text-center pt-8">
          <h3 className="text-3xl font-cinzel text-amber-400 mb-6 font-black uppercase tracking-tighter">Completa o Verso Mágico</h3>
          <div className="bg-black/40 p-10 rounded-[3rem] border-4 border-dashed border-amber-500/30">
            <p className="text-3xl md:text-4xl text-white font-serif italic leading-relaxed">
              {currentChallenge.frase.split('______').map((part, i, arr) => (
                <React.Fragment key={i}>
                  {part}
                  {i < arr.length - 1 && (
                    <span className={`inline-block mx-2 min-w-[120px] border-b-4 border-amber-500/50 text-amber-400 transition-all ${feedback === 'correct' ? 'scale-110' : ''}`}>
                      {feedback === 'correct' ? currentChallenge.correta : '...'}
                    </span>
                  )}
                </React.Fragment>
              ))}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {currentChallenge.opcoes.map((opcao) => (
            <button
              key={opcao}
              onClick={() => handleOptionClick(opcao)}
              disabled={feedback === 'correct'}
              className={`group relative p-6 rounded-[2rem] border-4 text-2xl font-black transition-all hover:scale-105 active:scale-95 ${
                feedback === 'correct' && opcao === currentChallenge.correta
                  ? 'bg-green-500 border-green-300 text-white scale-110 shadow-[0_0_30px_rgba(34,197,94,0.4)]'
                  : feedback === 'wrong' && opcao === currentChallenge.correta
                  ? 'bg-slate-800 border-slate-700 text-slate-400'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500 hover:text-white hover:border-amber-300 shadow-lg'
              }`}
            >
              {opcao}
              <div className="absolute -top-3 -right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                <Sparkles className="w-8 h-8 text-amber-200 animate-pulse" />
              </div>
            </button>
          ))}
        </div>

        <div className="flex justify-center h-12">
          {feedback === 'correct' && (
            <div className="flex items-center gap-3 text-green-400 font-black uppercase tracking-widest animate-bounce">
              <CheckCircle2 className="w-8 h-8" /> Muito bem, {playerName}!
            </div>
          )}
          {feedback === 'wrong' && (
            <div className="flex items-center gap-3 text-red-400 font-black uppercase tracking-widest animate-shake">
              <XCircle className="w-8 h-8" /> Tenta outra vez!
            </div>
          )}
        </div>
      </div>
      
      {isNarrating && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-amber-500 text-white px-4 py-1 rounded-full text-xs font-black uppercase tracking-widest flex items-center gap-2">
           <Volume2 className="w-3 h-3 animate-pulse" /> Narração PT-PT Ativa
        </div>
      )}
    </div>
  );
};

export default PoemGame;
