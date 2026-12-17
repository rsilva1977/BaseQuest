/**
 * Definição dos 6 níveis progressivos da Campanha e das Conquistas (Medalhas).
 */

export const CAMPAIGN_LEVELS = [
  {
    id: 1,
    code: 'MUNDO 1',
    title: 'Acender os Bits',
    subtitle: 'Decimal → Binário (4 bits)',
    badgeText: 'DEC → BIN',
    description:
      'Liga e desliga os 4 interruptores (8, 4, 2, 1) para construir o número decimal pedido!',
    questionsCount: 6,
    lives: 3,
    xpReward: 80,
    config: {
      pairs: [['dec', 'bin']],
      min: 1,
      max: 15,
      bitWidth: 4,
      inputMode: 'switches',
    },
    tip: 'Cada bit ligado soma o seu peso (8, 4, 2 ou 1). Começa sempre pela esquerda!',
  },
  {
    id: 2,
    code: 'MUNDO 2',
    title: 'Leitor de Sinais',
    subtitle: 'Binário → Decimal (4 a 6 bits)',
    badgeText: 'BIN → DEC',
    description:
      'Lê o código binário e calcula o valor decimal somando os pesos dos bits iguais a 1.',
    questionsCount: 6,
    lives: 3,
    xpReward: 100,
    config: {
      pairs: [['bin', 'dec']],
      min: 2,
      max: 63,
      bitWidth: 6,
      inputMode: 'keypad',
    },
    tip: 'Os pesos da direita para a esquerda dobram sempre: 1, 2, 4, 8, 16, 32.',
  },
  {
    id: 3,
    code: 'MUNDO 3',
    title: 'Segredo dos Nibbles',
    subtitle: 'Binário ↔ Hexadecimal (4 bits)',
    badgeText: 'BIN ↔ HEX',
    description:
      'Domina os 16 símbolos hexadecimais (0–9 e A–F) e a sua ligação direta a 4 bits!',
    questionsCount: 7,
    lives: 3,
    xpReward: 120,
    config: {
      pairs: [
        ['bin', 'hex'],
        ['hex', 'bin'],
      ],
      min: 1,
      max: 15,
      bitWidth: 4,
      inputMode: 'auto',
    },
    tip: 'A = 10 (1010), B = 11, C = 12 (1100), D = 13, E = 14, F = 15 (1111).',
  },
  {
    id: 4,
    code: 'MUNDO 4',
    title: 'Mestre do Byte',
    subtitle: 'Decimal ↔ Binário (8 bits)',
    badgeText: 'DEC ↔ BIN (8b)',
    description:
      'Agora com 1 byte completo (8 bits, de 0 a 255)! Constrói e descodifica números maiores.',
    questionsCount: 7,
    lives: 3,
    xpReward: 150,
    config: {
      pairs: [
        ['dec', 'bin'],
        ['bin', 'dec'],
      ],
      min: 16,
      max: 255,
      bitWidth: 8,
      inputMode: 'auto',
    },
    tip: 'Os pesos de 1 byte são: 128, 64, 32, 16 | 8, 4, 2, 1.',
  },
  {
    id: 5,
    code: 'MUNDO 5',
    title: 'Forja Hexadecimal',
    subtitle: 'Hex ↔ Decimal e Hex ↔ Binário (8 bits)',
    badgeText: 'HEX ↔ DEC/BIN',
    description:
      'Converte bytes de 2 dígitos hexadecimais (10₁₆ a FF₁₆) para decimal e para binário!',
    questionsCount: 8,
    lives: 3,
    xpReward: 180,
    config: {
      pairs: [
        ['hex', 'dec'],
        ['dec', 'hex'],
        ['bin', 'hex'],
        ['hex', 'bin'],
      ],
      min: 16,
      max: 255,
      bitWidth: 8,
      inputMode: 'auto',
    },
    tip: 'Para HEX → DEC de 2 dígitos: (1º dígito × 16) + 2º dígito. Para BIN ↔ HEX: divide em 2 grupos de 4 bits!',
  },
  {
    id: 6,
    code: 'MUNDO 6',
    title: 'Poliglota das Bases',
    subtitle: 'Desafio Final — Todas as 6 conversões',
    badgeText: 'TODAS AS BASES',
    description:
      'A prova suprema! Converte livremente entre Decimal, Binário e Hexadecimal sem limites.',
    questionsCount: 10,
    lives: 3,
    xpReward: 250,
    config: {
      pairs: [
        ['dec', 'bin'],
        ['bin', 'dec'],
        ['dec', 'hex'],
        ['hex', 'dec'],
        ['bin', 'hex'],
        ['hex', 'bin'],
      ],
      min: 10,
      max: 255,
      bitWidth: 8,
      inputMode: 'auto',
    },
    tip: 'Atenção à base de origem e à base de destino antes de responderes!',
  },
];

export const ARCADE_MODES = {
  easy: {
    id: 'easy',
    name: 'Iniciante (4 bits)',
    subtitle: 'Valores 1–15 • DEC ↔ BIN ↔ HEX',
    duration: 60,
    config: {
      pairs: [
        ['dec', 'bin'],
        ['bin', 'dec'],
        ['bin', 'hex'],
        ['hex', 'bin'],
      ],
      min: 1,
      max: 15,
      bitWidth: 4,
      inputMode: 'auto',
    },
  },
  medium: {
    id: 'medium',
    name: 'Intermédio (8 bits)',
    subtitle: 'Valores 16–255 • Todas as bases',
    duration: 75,
    config: {
      pairs: [
        ['dec', 'bin'],
        ['bin', 'dec'],
        ['bin', 'hex'],
        ['hex', 'bin'],
        ['hex', 'dec'],
      ],
      min: 16,
      max: 255,
      bitWidth: 8,
      inputMode: 'auto',
    },
  },
  hard: {
    id: 'hard',
    name: 'Mestre (Escrita Rápida)',
    subtitle: 'Valores 16–255 • Teclado em todas as 6 direções',
    duration: 90,
    config: {
      pairs: [
        ['dec', 'bin'],
        ['bin', 'dec'],
        ['dec', 'hex'],
        ['hex', 'dec'],
        ['bin', 'hex'],
        ['hex', 'bin'],
      ],
      min: 16,
      max: 255,
      bitWidth: 8,
      inputMode: 'keypad',
    },
  },
};

export const ACHIEVEMENTS = [
  {
    id: 'first_correct',
    icon: '⚡',
    title: 'Primeiro Bit Acendido',
    description: 'Acerta a tua primeira conversão num desafio.',
  },
  {
    id: 'lab_explorer',
    icon: '🔬',
    title: 'Cientista Curioso',
    description: 'Explora o Laboratório Interativo (10+ alterações).',
  },
  {
    id: 'streak_5',
    icon: '🔥',
    title: 'Em Chamas (Combo ×5)',
    description: 'Consegue 5 respostas certas consecutivas.',
  },
  {
    id: 'streak_10',
    icon: '🚀',
    title: 'Imparável (Combo ×10)',
    description: 'Consegue 10 respostas certas consecutivas.',
  },
  {
    id: 'perfect_level',
    icon: '🌟',
    title: 'Perfeição Absoluta',
    description: 'Completa um nível da campanha com 3 estrelas (sem erros).',
  },
  {
    id: 'nibble_master',
    icon: '🧩',
    title: 'Mestre dos Nibbles',
    description: 'Conclui o Mundo 3 (Binário ↔ Hexadecimal).',
  },
  {
    id: 'campaign_complete',
    icon: '👑',
    title: 'Conquistador das Bases',
    description: 'Completa todos os 6 mundos da campanha!',
  },
  {
    id: 'arcade_100',
    icon: '⏱️',
    title: 'Velocista das Conversões',
    description: 'Alcança pelo menos 120 pontos no modo Contra-Relógio.',
  },
  {
    id: 'guide_scholar',
    icon: '📖',
    title: 'Estudante Exemplar',
    description: 'Analisa 3 conversões passo a passo no Guia.',
  },
];
