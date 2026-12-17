/**
 * Gestão de progresso e preferências do jogador em localStorage.
 */

const STORAGE_KEY = 'basequest_progress_v1';

export function getDefaultState() {
  return {
    xp: 0,
    totalCorrect: 0,
    totalAnswered: 0,
    bestStreak: 0,
    labInteractions: 0,
    guideExplains: 0,
    soundEnabled: true,
    theme: 'dark',
    levels: {
      // levelId: { unlocked: boolean, stars: 0..3, bestScore: number, completed: boolean }
      1: { unlocked: true, stars: 0, bestScore: 0, completed: false },
    },
    arcadeBest: {
      easy: 0,
      medium: 0,
      hard: 0,
    },
    badges: [],
  };
}

export function loadProgress() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw);
    const def = getDefaultState();
    return {
      ...def,
      ...parsed,
      levels: { ...def.levels, ...(parsed.levels || {}) },
      arcadeBest: { ...def.arcadeBest, ...(parsed.arcadeBest || {}) },
      badges: Array.isArray(parsed.badges) ? parsed.badges : [],
    };
  } catch {
    return getDefaultState();
  }
}

export function saveProgress(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignorar se localStorage estiver desativado / modo privado restrito
  }
}

export function resetProgress() {
  const fresh = getDefaultState();
  saveProgress(fresh);
  return fresh;
}

/**
 * Calcula o posto/título do jogador com base no XP acumulado.
 */
export function getPlayerRank(xp) {
  const ranks = [
    { minXp: 0, title: 'Aprendiz de Bits', icon: '🌱' },
    { minXp: 150, title: 'Explorador Binário', icon: '🔌' },
    { minXp: 400, title: 'Decifrador de Nibbles', icon: '🧩' },
    { minXp: 800, title: 'Engenheiro de Bytes', icon: '⚙️' },
    { minXp: 1400, title: 'Alquimista Hexadecimal', icon: '🔮' },
    { minXp: 2200, title: 'Mestre das Bases', icon: '👑' },
  ];
  let current = ranks[0];
  let next = ranks[1] || null;
  for (let i = 0; i < ranks.length; i++) {
    if (xp >= ranks[i].minXp) {
      current = ranks[i];
      next = ranks[i + 1] || null;
    }
  }
  return { current, next };
}
