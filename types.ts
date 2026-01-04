
export interface Mago {
  nome: string;
  origem: string;
  presente: string;
  simbolismo: string;
  descricao: string;
  imagem: string;
  atividadesLeitura: string[];
  atividadesEscrita: { palavra: string; instrucao: string }[];
}

export interface Vision {
  id: string;
  url: string;
  prompt: string;
  timestamp: number;
}
