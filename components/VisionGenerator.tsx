
import React, { useState } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Sparkles, Image as ImageIcon, Loader2, Wand2, Stars } from 'lucide-react';
import { Vision } from '../types';

const VisionCard: React.FC<{ vision: Vision }> = ({ vision }) => {
  const [isLoaded, setIsLoaded] = useState(false);

  return (
    <div 
      className={`group relative overflow-hidden rounded-3xl border-4 border-white/5 bg-slate-900 aspect-video shadow-2xl transition-all duration-1000 ease-out hover:scale-[1.02] ${
        isLoaded ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-10 scale-95'
      }`}
    >
      <img 
        src={vision.url} 
        alt={vision.prompt} 
        onLoad={() => setIsLoaded(true)}
        className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110" 
      />
      <div className={`absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-6 ${isLoaded ? 'block' : 'hidden'}`}>
        <div className="bg-amber-500/20 backdrop-blur-md p-3 rounded-xl border border-white/10 w-full">
          <p className="text-sm text-amber-100 italic">"Tu imaginaste: {vision.prompt}"</p>
        </div>
      </div>
      {!isLoaded && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-amber-500/30 animate-spin" />
        </div>
      )}
    </div>
  );
};

const VisionGenerator: React.FC = () => {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [visions, setVisions] = useState<Vision[]>([]);

  const generateVision = async () => {
    if (!prompt || loading) return;
    setLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      // Prompt reforçado para estilo infantil e seguro
      const fullPrompt = `Ilustração infantil mágica: ${prompt}. Estilo aguarela suave para crianças, personagens fofos, céu noturno com estrelas brilhantes, cores quentes e reconfortantes, sem realismo, aspeto de livro de contos de fadas português.`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: fullPrompt }] },
        config: { imageConfig: { aspectRatio: "16:9" } }
      });

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          const newVision: Vision = { 
            id: Date.now().toString(), 
            url: `data:image/png;base64,${part.inlineData.data}`, 
            prompt: prompt, 
            timestamp: Date.now() 
          };
          setVisions(prev => [newVision, ...prev]);
          setPrompt("");
          break;
        }
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-10">
      <div className="bg-slate-900/60 p-8 rounded-[2rem] border-2 border-amber-500/20 shadow-2xl backdrop-blur-sm">
        <div className="flex flex-col md:flex-row gap-6">
          <div className="flex-1 relative">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ex: Os 3 Reis a lanchar bolachas e leite..."
              className="w-full bg-black/40 border-2 border-amber-900/30 rounded-2xl px-6 py-4 text-amber-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-500 transition-all text-lg"
            />
            <Stars className="absolute right-4 top-1/2 -translate-y-1/2 text-amber-500/30 w-6 h-6" />
          </div>
          <button
            onClick={generateVision}
            disabled={loading || !prompt}
            className="bg-gradient-to-r from-amber-700 to-amber-600 hover:from-amber-600 hover:to-amber-500 disabled:from-slate-800 disabled:to-slate-800 text-white px-10 py-4 rounded-2xl font-cinzel text-xl flex items-center justify-center gap-3 transition-all hover:scale-105 shadow-lg min-w-[200px]"
          >
            {loading ? <Loader2 className="animate-spin w-6 h-6" /> : <Wand2 className="w-6 h-6" />}
            {loading ? "A Pintar..." : "Criar Desenho"}
          </button>
        </div>
        <p className="text-center mt-4 text-slate-500 text-sm italic">
          Podes pedir o que quiseres imaginar! A Estrela vai tentar desenhar.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {visions.map((vision) => (
          <VisionCard key={vision.id} vision={vision} />
        ))}
        {visions.length === 0 && !loading && (
          <div className="col-span-full h-64 border-4 border-dashed border-slate-800 rounded-[3rem] flex flex-col items-center justify-center text-slate-600 animate-pulse">
            <ImageIcon className="w-16 h-16 mb-4 opacity-10" />
            <p className="font-cinzel text-xl">A tua galeria mágica está vazia</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default VisionGenerator;
