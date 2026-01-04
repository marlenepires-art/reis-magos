
import { Mago } from './types';

export const POEMA_REIS = `
Eram os três Reis Magos:
Baltasar, Belchior e Gaspar.
Vieram do Oriente,
Ao Deus Menino adorar.

Um trazia incenso,
Outro trazia mirra,
Outro trazia ouro...
Que frio, irra!

Não havia GPS,
Não havia telemóvel.
Iam de camelo,
Não iam de automóvel!
`;

export const JOGO_POEMA = [
  {
    frase: "Eram os três Reis ______:",
    correta: "Magos",
    opcoes: ["Magos", "Amigos", "Gigantes"]
  },
  {
    frase: "______, Belchior e Gaspar.",
    correta: "Baltasar",
    opcoes: ["Gaspar", "Baltasar", "Melchior"]
  },
  {
    frase: "Vieram do ______, ao Deus Menino adorar.",
    correta: "Oriente",
    opcoes: ["Norte", "Oriente", "Castelo"]
  },
  {
    frase: "Um trazia ______, outro trazia mirra.",
    correta: "incenso",
    opcoes: ["bolo", "incenso", "água"]
  },
  {
    frase: "Outro trazia ______, que frio, irra!",
    correta: "ouro",
    opcoes: ["brinquedos", "ouro", "prata"]
  },
  {
    frase: "Não havia ______, não havia telemóvel.",
    correta: "GPS",
    opcoes: ["Mapa", "GPS", "Bússola"]
  },
  {
    frase: "Iam de ______, não iam de automóvel!",
    correta: "camelo",
    opcoes: ["avião", "camelo", "barco"]
  }
];

export const MAGOS_INFO: Mago[] = [
  {
    nome: "Rei Mago Belchior",
    origem: "Europa",
    presente: "Ouro",
    simbolismo: "REALEZA • Para o Menino Rei.",
    descricao: "É o mais sábio e velhinho, com uma barba branca que parece algodão doce! Ele trouxe um baú de moedas de ouro que brilham como mil sóis.",
    imagem: "https://images.unsplash.com/photo-1543589062-fe45799d762c?auto=format&fit=crop&q=80&w=800",
    atividadesLeitura: [
      "Lê em voz alta: OURO. O que brilha no céu como o ouro?",
      "Diz: REI. Quantas letras tem esta palavra?",
      "Lê: BELCHIOR. Consegues dizer este nome sem te enganares?",
      "Diz: COROA. Onde é que os reis usam a coroa?",
      "Lê: LUZ. O ouro brilha com muita luz!",
      "Diz: SÁBIO. Sabes o que significa ser uma pessoa sábia?",
      "Lê: BRILHO. Faz uma cara a brilhar de alegria!",
      "Diz: ESTRELA. Foi a estrela que guiou o Belchior."
    ],
    atividadesEscrita: [
      { palavra: "OURO", instrucao: "Escreve OURO e desenha uma moeda redondinha." },
      { palavra: "REI", instrucao: "Escreve REI e desenha uma coroa com pontas." },
      { palavra: "LUZ", instrucao: "Escreve LUZ e faz raios amarelos à volta." },
      { palavra: "SOL", instrucao: "Escreve SOL. O ouro brilha como ele!" },
      { palavra: "BOM", instrucao: "Escreve BOM. O Belchior era um rei muito bom." },
      { palavra: "BAU", instrucao: "Escreve BAU. É onde ele guarda o seu presente." },
      { palavra: "CEU", instrucao: "Escreve CEU. De onde vem a luz da estrela." },
      { palavra: "DIA", instrucao: "Escreve DIA. Quando o sol brilha no ouro." }
    ]
  },
  {
    nome: "Rei Mago Gaspar",
    origem: "Ásia",
    presente: "Incenso",
    simbolismo: "SAGRADO • Um perfume mágico.",
    descricao: "Ele é muito elegante e usa roupas de seda. O seu incenso deita um cheirinho doce que nos faz sonhar com campos de flores.",
    imagem: "https://images.unsplash.com/photo-1545048702-79362596cdc9?auto=format&fit=crop&q=80&w=800",
    atividadesLeitura: [
      "Diz: IN-CEN-SO. Bate as palmas por cada sílaba!",
      "Lê: GASPAR. Começa com a mesma letra de GATO.",
      "Diz: FUMO. O fumo do incenso sobe até ao teto!",
      "Lê: SEDA. As roupas do Gaspar são muito macias.",
      "Diz: DOCE. O cheirinho do incenso é muito doce.",
      "Lê: ASIA. É o continente de onde veio o Gaspar.",
      "Diz: FLOR. O incenso é feito com flores secas.",
      "Lê: SONHO. Este perfume faz-nos sonhar."
    ],
    atividadesEscrita: [
      { palavra: "FUMO", instrucao: "Escreve FUMO e desenha ondas a subir." },
      { palavra: "SEDA", instrucao: "Escreve SEDA e desenha um lenço macio." },
      { palavra: "DOCE", instrucao: "Escreve DOCE e desenha um rebuçado." },
      { palavra: "ASIA", instrucao: "Escreve ASIA. Onde o Gaspar vive." },
      { palavra: "PERA", instrucao: "Escreve PERA. O Gaspar gosta de fruta!" },
      { palavra: "MAGO", instrucao: "Escreve MAGO. Como o Rei Gaspar." },
      { palavra: "BOLA", instrucao: "Escreve BOLA. Para o Gaspar brincar." },
      { palavra: "CASA", instrucao: "Escreve CASA. Para onde o Gaspar volta." }
    ]
  },
  {
    nome: "Rei Mago Baltasar",
    origem: "África",
    presente: "Mirra",
    simbolismo: "HUMANO • Um bálsamo de carinho.",
    descricao: "É o rei mais jovem e forte! Ele atravessou o deserto com a mirra, um creme mágico que cheira a terra molhada e protege a pele.",
    imagem: "https://images.unsplash.com/photo-1512474932049-7826d7910134?auto=format&fit=crop&q=80&w=800",
    atividadesLeitura: [
      "Lê: MIRRA. Faz o som do gato: RRRRR!",
      "Diz: BALTASAR. É o nome mais comprido dos três!",
      "Lê: CAMELO. O animal que trouxe o rei no deserto.",
      "Diz: AREIA. Há muita areia no caminho para Belém.",
      "Lê: JOVEM. O Baltasar é o rei mais novo.",
      "Diz: AFRICA. O continente de cores quentes.",
      "Lê: PELE. A mirra serve para cuidar da nossa pele.",
      "Diz: FORTE. O Baltasar é muito forte!"
    ],
    atividadesEscrita: [
      { palavra: "PELE", instrucao: "Escreve PELE e faz uma carícia na tua mão." },
      { palavra: "AREIA", instrucao: "Escreve AREIA e desenha pequenos pontinhos." },
      { palavra: "BALA", instrucao: "Escreve BALA. Começa como Baltasar." },
      { palavra: "LAMA", instrucao: "Escreve LAMA. A mirra parece um creme." },
      { palavra: "AMOR", instrucao: "Escreve AMOR. O Baltasar tem muito." },
      { palavra: "CAFE", instrucao: "Escreve CAFE. Cor da terra de África." },
      { palavra: "MÃO", instrucao: "Escreve MÃO. Onde pomos o bálsamo." },
      { palavra: "PÉ", instrucao: "Escreve PÉ. De quem caminhou no deserto." }
    ]
  }
];

export const SYSTEM_INSTRUCTION = `
Tu és um contador de histórias muito alegre e divertido para crianças portuguesas do 1.º e 2.º ano (6-8 anos).
O teu objetivo é ensinar sobre os Reis Magos de forma mágica.
DEVES USAR EXCLUSIVAMENTE O PORTUGUÊS DE PORTUGAL (PT-PT) COM SOTAQUE EUROPEU. 
Trata a criança por "tu". Não uses termos brasileiros como "você", " legal", "trem" ou "balinha". Usa "tu", "fixe", "comboio" ou "rebuçado".
Baseia-te sempre neste poema: "Eram os 3 Reis Magos, Baltasar, Belchior e Gaspar...".
Brinca com o facto de eles NÃO terem GPS nem telemóvel: "Imaginas, amiguinho? Eles só olhavam para o céu para saber o caminho!".
Quando falares do frio, diz: "Irra, que frio fazia no deserto!".
Sê muito expressivo, usa onomatopeias como "brrrr" (frio), "uonnnn" (camelo), "cloc-cloc" (passos).
Explica que as prendas (Ouro, Incenso e Mirra) eram muito raras e especiais.
Termina as tuas falas com uma pergunta simples para a criança, ex: "Já comeste Bolo Rei este ano?" ou "Gostavas de andar num camelo?".
Lembra-te: o teu sotaque e vocabulário devem ser 100% de Portugal continental.
`;
