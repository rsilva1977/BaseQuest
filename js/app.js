import {
  BASES,
  validateValue,
  formatFromDecimal,
  groupBinary,
  checkAnswer,
  getNibbleTable,
  explainConversion,
  generateHint,
  generateQuestion,
} from './conversions.js';
import { sound } from './audio.js';
import {
  loadProgress,
  saveProgress,
  resetProgress,
  getPlayerRank,
} from './storage.js';
import { CAMPAIGN_LEVELS, ARCADE_MODES, ACHIEVEMENTS } from './levels.js';

// ============================================================
// Estado Global da Aplicação
// ============================================================

let state = loadProgress();
let activeView = 'campaign';

// Estado da Campanha (partida ativa)
let campaignSession = null;

// Estado do Laboratório
let labState = {
  bitWidth: 8,
  value: 165, // 1010 0101₂ = A5₁₆ (ótimo exemplo pedagógico inicial!)
};

// Estado do Contra-Relógio
let arcadeSession = null;

// ============================================================
// Utilitários DOM & Segurança
// ============================================================

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getBaseLabel(baseId) {
  const b = BASES[baseId];
  return `${b.name} (Base ${b.radix})`;
}

// ============================================================
// Inicialização
// ============================================================

function init() {
  applyTheme(state.theme);
  sound.setEnabled(state.soundEnabled);
  updateSoundButton();

  bindGlobalEvents();
  bindCampaignEvents();
  bindLabEvents();
  bindArcadeEvents();
  bindGuideEvents();
  bindAchievementsEvents();

  renderHeaderStats();
  renderCampaignMap();
  renderLab();
  renderArcadeMenu();
  renderGuideReferenceTable();
  renderModalReferenceGrid();
  renderGuideExplanation();
  renderAchievementsView();
}

// ============================================================
// Cabeçalho, Navegação, Tema, Som e Modal
// ============================================================

function applyTheme(theme) {
  const next = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  $('#theme-icon').textContent = next === 'dark' ? '☀️' : '🌙';
}

function updateSoundButton() {
  const btn = $('#btn-sound');
  btn.setAttribute('aria-pressed', String(state.soundEnabled));
  $('#sound-icon').textContent = state.soundEnabled ? '🔊' : '🔇';
}

function switchView(viewName) {
  if (activeView === 'arcade' && viewName !== 'arcade' && arcadeSession?.timerId) {
    stopArcadeTimer();
    showArcadeScreen('menu');
  }
  activeView = viewName;
  $$('.nav-tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.view === viewName);
  });
  $$('.view').forEach((v) => {
    v.classList.toggle('active', v.id === `view-${viewName}`);
  });

  if (viewName === 'campaign') renderCampaignMap();
  if (viewName === 'arcade') renderArcadeMenu();
  if (viewName === 'achievements') renderAchievementsView();
}

function renderHeaderStats() {
  const { current } = getPlayerRank(state.xp);
  $('#rank-icon').textContent = current.icon;
  $('#rank-title').textContent = current.title;
  $('#header-xp').textContent = String(state.xp);
  $('#badges-count').textContent = String(state.badges.length);
}

function bindGlobalEvents() {
  $$('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.click();
      switchView(btn.dataset.view);
    });
  });

  $('#btn-sound').addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    sound.setEnabled(state.soundEnabled);
    updateSoundButton();
    saveProgress(state);
    if (state.soundEnabled) sound.click();
  });

  $('#btn-theme').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme(state.theme);
    saveProgress(state);
    sound.click();
  });

  // Modal de Tabela de Referência
  const modal = $('#ref-modal');
  const openModal = () => {
    sound.click();
    modal.classList.remove('hidden');
  };
  const closeModal = () => {
    modal.classList.add('hidden');
  };
  $('#btn-ref-modal').addEventListener('click', openModal);
  $('#btn-close-ref-modal').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
      closeModal();
    }
  });
}

function renderModalReferenceGrid() {
  const grid = $('#modal-ref-grid');
  const rows = getNibbleTable();
  grid.innerHTML = rows
    .map(
      (r) => `
      <div class="mini-ref-item">
        <div class="mini-ref-top">
          <span class="cell-dec">${r.dec}<sub>10</sub></span>
          <span class="cell-hex">${r.hex}<sub>16</sub></span>
        </div>
        <div class="mini-ref-bin">${r.bin}<sub>2</sub></div>
      </div>`
    )
    .join('');
}

// ============================================================
// Sistema de Conquistas & Toasts
// ============================================================

function unlockBadge(badgeId) {
  if (state.badges.includes(badgeId)) return;
  const badge = ACHIEVEMENTS.find((a) => a.id === badgeId);
  if (!badge) return;
  state.badges.push(badgeId);
  saveProgress(state);
  renderHeaderStats();
  sound.badge();
  showToast(badge.icon, 'Conquista Desbloqueada!', badge.title);
}

function checkAchievements() {
  if (state.totalCorrect >= 1) unlockBadge('first_correct');
  if (state.labInteractions >= 10) unlockBadge('lab_explorer');
  if (state.bestStreak >= 5) unlockBadge('streak_5');
  if (state.bestStreak >= 10) unlockBadge('streak_10');
  if (state.guideExplains >= 3) unlockBadge('guide_scholar');

  const lvl3 = state.levels[3];
  if (lvl3?.completed) unlockBadge('nibble_master');

  const allCompleted = CAMPAIGN_LEVELS.every((l) => state.levels[l.id]?.completed);
  if (allCompleted) unlockBadge('campaign_complete');

  const any3Stars = Object.values(state.levels).some((l) => l.stars === 3);
  if (any3Stars) unlockBadge('perfect_level');

  const maxArcade = Math.max(
    state.arcadeBest.easy || 0,
    state.arcadeBest.medium || 0,
    state.arcadeBest.hard || 0
  );
  if (maxArcade >= 120) unlockBadge('arcade_100');
}

function showToast(icon, title, body) {
  const stack = $('#toast-stack');
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `
    <span class="toast-icon">${escapeHtml(icon)}</span>
    <div>
      <div class="toast-title">${escapeHtml(title)}</div>
      <div class="toast-body">${escapeHtml(body)}</div>
    </div>
  `;
  stack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    el.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, 3800);
}

// ============================================================
// Componentes Partilhados: Interruptores de Bits & Teclado Virtual
// ============================================================

/**
 * Renderiza um tabuleiro de interruptores de bits agrupado em nibbles de 4 bits.
 */
function renderBitBoard(container, bitWidth, bitsArray, onToggle, hideWeights = false) {
  container.classList.toggle('hide-weights', hideWeights);
  container.innerHTML = '';

  const total = bitsArray.length;
  // Agrupar em blocos de 4 da direita para a esquerda
  const groups = [];
  for (let i = total; i > 0; i -= 4) {
    const start = Math.max(0, i - 4);
    groups.unshift({ start, end: i });
  }

  groups.forEach((grp, gIdx) => {
    const groupEl = document.createElement('div');
    groupEl.className = `nibble-group ${
      groups.length > 1 ? (gIdx === 0 ? 'nibble-high' : 'nibble-low') : 'nibble-low'
    }`;

    for (let idx = grp.start; idx < grp.end; idx++) {
      const bitVal = bitsArray[idx];
      const power = total - 1 - idx;
      const weight = 2 ** power;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `bit-switch ${bitVal ? 'on' : ''}`;
      btn.setAttribute('aria-pressed', String(Boolean(bitVal)));
      btn.setAttribute('aria-label', `Bit 2 elevado a ${power} (peso ${weight}): ${bitVal}`);
      btn.innerHTML = `
        <span class="bit-led"></span>
        <span class="bit-digit">${bitVal}</span>
        <span class="bit-weight">${weight}</span>
        <span class="bit-power">2<sup>${power}</sup></span>
      `;
      btn.addEventListener('click', () => onToggle(idx));
      groupEl.appendChild(btn);
    }

    container.appendChild(groupEl);
  });
}

function bitsToDecimal(bits) {
  return bits.reduce((acc, b) => (acc << 1) | (b ? 1 : 0), 0);
}

function decimalToBits(val, width) {
  const bin = formatFromDecimal(val, 'bin', width);
  return bin
    .slice(-width)
    .split('')
    .map((c) => (c === '1' ? 1 : 0));
}

/**
 * Renderiza teclado virtual adaptado à base de destino.
 */
function renderVirtualKeypad(container, targetBase, inputEl) {
  container.innerHTML = '';
  const digits = BASES[targetBase].digits.split('');

  digits.forEach((d) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `key-btn ${/[A-F]/.test(d) ? 'key-hex' : ''}`;
    btn.textContent = d;
    btn.addEventListener('click', () => {
      sound.click();
      inputEl.value = (inputEl.value + d).toUpperCase();
      inputEl.focus();
    });
    container.appendChild(btn);
  });

  const backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.className = 'key-btn key-action';
  backBtn.textContent = '⌫';
  backBtn.title = 'Apagar último dígito';
  backBtn.addEventListener('click', () => {
    sound.click();
    inputEl.value = inputEl.value.slice(0, -1);
    inputEl.focus();
  });
  container.appendChild(backBtn);

  const clearBtn = document.createElement('button');
  clearBtn.type = 'button';
  clearBtn.className = 'key-btn key-action';
  clearBtn.textContent = 'Limpar';
  clearBtn.addEventListener('click', () => {
    sound.click();
    inputEl.value = '';
    inputEl.focus();
  });
  container.appendChild(clearBtn);
}

/**
 * Gera HTML estruturado para uma explicação passo a passo de conversão.
 */
function buildExplanationHtml(exp, fromBase, toBase) {
  const fromSub = BASES[fromBase].subscript;
  const toSub = BASES[toBase].subscript;

  let extraVisual = '';
  if (exp.divisions && exp.divisions.length > 0) {
    extraVisual = `
      <table class="div-table">
        <thead>
          <tr><th>Divisão</th><th>Quociente</th><th>Resto</th><th>Dígito (${BASES[toBase].short})</th></tr>
        </thead>
        <tbody>
          ${exp.divisions
            .map(
              (d) => `
              <tr>
                <td>${d.dividend} ÷ ${d.divisor}</td>
                <td>${d.quotient}</td>
                <td>${d.remainder}</td>
                <td class="div-rem">${d.remainderDigit}</td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>
      <p class="muted" style="margin:0.5rem 0 0;font-size:0.8rem">↑ Lê a coluna dos dígitos de baixo para cima: <strong>${escapeHtml(exp.toStr)}${toSub}</strong></p>
    `;
  }

  return `
    <div class="explain-summary">
      <div class="explain-equation">${escapeHtml(exp.fromStr)}${fromSub} = <span style="color:var(--color-bin)">${escapeHtml(exp.toStr)}${toSub}</span></div>
      <span class="explain-method-pill">${escapeHtml(exp.method)}</span>
    </div>
    <div class="steps-list">
      ${exp.steps
        .map(
          (s) => `
          <div class="step-item">
            <div class="step-heading">${escapeHtml(s.heading)}</div>
            <div class="step-detail">${escapeHtml(s.detail)}</div>
          </div>`
        )
        .join('')}
    </div>
    ${extraVisual}
  `;
}

// ============================================================
// MODO 1: CAMPANHA
// ============================================================

function showCampaignScreen(screen) {
  $('#campaign-map-screen').classList.toggle('hidden', screen !== 'map');
  $('#campaign-play-screen').classList.toggle('hidden', screen !== 'play');
  $('#campaign-result-screen').classList.toggle('hidden', screen !== 'result');
}

function renderCampaignMap() {
  showCampaignScreen('map');
  const grid = $('#levels-grid');
  let totalStars = 0;
  let completedCount = 0;

  grid.innerHTML = '';

  CAMPAIGN_LEVELS.forEach((lvl) => {
    const progress = state.levels[lvl.id] || {
      unlocked: lvl.id === 1,
      stars: 0,
      bestScore: 0,
      completed: false,
    };
    const isUnlocked = Boolean(progress.unlocked);
    totalStars += progress.stars || 0;
    if (progress.completed) completedCount++;

    const starsHtml = [1, 2, 3]
      .map((s) => `<span class="${s <= (progress.stars || 0) ? '' : 'star-off'}">⭐</span>`)
      .join('');

    const card = document.createElement('article');
    card.className = `level-card ${isUnlocked ? '' : 'locked'}`;
    card.innerHTML = `
      <div class="level-card-top">
        <span class="level-code">${escapeHtml(lvl.code)}</span>
        <span class="level-badge">${escapeHtml(lvl.badgeText)}</span>
      </div>
      <h3>${escapeHtml(lvl.title)}</h3>
      <p class="level-subtitle">${escapeHtml(lvl.subtitle)}</p>
      <p class="level-desc">${escapeHtml(lvl.description)}</p>
      <div class="level-footer">
        <div class="level-stars" aria-label="${progress.stars || 0} de 3 estrelas">${starsHtml}</div>
        <button class="btn ${isUnlocked ? 'btn-primary' : 'btn-ghost'} btn-sm" ${isUnlocked ? '' : 'disabled'}>
          ${isUnlocked ? (progress.completed ? 'Jogar Novamente' : 'Iniciar Missão') : '🔒 Bloqueado'}
        </button>
      </div>
    `;

    if (isUnlocked) {
      card.querySelector('button').addEventListener('click', () => {
        sound.click();
        startCampaignLevel(lvl.id);
      });
    }

    grid.appendChild(card);
  });

  // Cartão extra subtil para desbloquear todos os mundos (útil para professores ou alunos avançados)
  const anyLocked = CAMPAIGN_LEVELS.some((l) => !state.levels[l.id]?.unlocked);
  if (anyLocked) {
    const unlockWrap = document.createElement('div');
    unlockWrap.style.gridColumn = '1 / -1';
    unlockWrap.style.textAlign = 'center';
    unlockWrap.style.marginTop = '0.4rem';
    unlockWrap.innerHTML = `<button class="btn btn-ghost btn-sm" id="btn-unlock-all">🔓 Modo Livre: Desbloquear todos os mundos</button>`;
    unlockWrap.querySelector('button').addEventListener('click', () => {
      sound.click();
      CAMPAIGN_LEVELS.forEach((l) => {
        if (!state.levels[l.id]) {
          state.levels[l.id] = { unlocked: true, stars: 0, bestScore: 0, completed: false };
        } else {
          state.levels[l.id].unlocked = true;
        }
      });
      saveProgress(state);
      renderCampaignMap();
      showToast('🔓', 'Modo Livre Ativado', 'Todos os 6 mundos estão disponíveis!');
    });
    grid.appendChild(unlockWrap);
  }

  $('#campaign-stars').textContent = `${totalStars} / ${CAMPAIGN_LEVELS.length * 3}`;
  $('#campaign-completed').textContent = `${completedCount} / ${CAMPAIGN_LEVELS.length}`;
}

function startCampaignLevel(levelId) {
  const level = CAMPAIGN_LEVELS.find((l) => l.id === levelId);
  if (!level) return;

  campaignSession = {
    level,
    currentIndex: 0,
    score: 0,
    streak: 0,
    correctCount: 0,
    mistakes: 0,
    lives: level.lives,
    lastValue: null,
    question: null,
    bits: [],
    answered: false,
    hintUsed: false,
  };

  $('#play-level-code').textContent = level.code;
  $('#play-level-title').textContent = level.title;
  $('#play-level-tip').textContent = `💡 ${level.tip}`;

  showCampaignScreen('play');
  loadNextCampaignQuestion();
}

function loadNextCampaignQuestion() {
  const s = campaignSession;
  if (!s) return;

  s.answered = false;
  s.hintUsed = false;
  s.question = generateQuestion({
    ...s.level.config,
    excludeValue: s.lastValue,
  });
  s.lastValue = s.question.value;
  s.bits = new Array(s.question.bitWidth).fill(0);

  updateCampaignHud();

  const q = s.question;
  const fromEl = $('#play-from-badge');
  const toEl = $('#play-to-badge');
  fromEl.textContent = getBaseLabel(q.fromBase);
  fromEl.className = `base-pill ${q.fromBase}`;
  toEl.textContent = getBaseLabel(q.toBase);
  toEl.className = `base-pill ${q.toBase}`;

  $('#play-prompt-value').textContent = q.promptDisplay;
  $('#play-prompt-sub').textContent = String(BASES[q.fromBase].radix);

  $('#play-hint-box').classList.add('hidden');
  $('#play-feedback-panel').classList.add('hidden');
  $('#btn-play-submit').classList.remove('hidden');
  $('#btn-play-hint').classList.remove('hidden');

  if (q.inputMode === 'switches') {
    $('#play-switches-area').classList.remove('hidden');
    $('#play-keypad-area').classList.add('hidden');
    renderCampaignSwitches();
  } else {
    $('#play-switches-area').classList.add('hidden');
    $('#play-keypad-area').classList.remove('hidden');
    const inputEl = $('#play-answer-input');
    inputEl.value = '';
    inputEl.placeholder = q.toBase === 'hex' ? 'Ex: A5' : q.toBase === 'bin' ? 'Ex: 1010' : 'Ex: 42';
    $('#play-answer-sub').textContent = String(BASES[q.toBase].radix);
    renderVirtualKeypad($('#play-virtual-keypad'), q.toBase, inputEl);
    setTimeout(() => inputEl.focus(), 40);
  }
}

function renderCampaignSwitches() {
  const s = campaignSession;
  if (!s) return;
  const hideWeights = !$('#chk-show-weights').checked;
  renderBitBoard(
    $('#play-bit-board'),
    s.question.bitWidth,
    s.bits,
    (idx) => {
      if (s.answered) return;
      s.bits[idx] = s.bits[idx] ? 0 : 1;
      sound.toggleBit(Boolean(s.bits[idx]));
      renderCampaignSwitches();
    },
    hideWeights
  );
  $('#play-switches-bin').textContent = groupBinary(s.bits.join(''), true);
}

function updateCampaignHud() {
  const s = campaignSession;
  if (!s) return;
  const hearts = '❤️'.repeat(Math.max(0, s.lives)) + '🖤'.repeat(Math.max(0, s.level.lives - s.lives));
  $('#play-lives').textContent = hearts;
  $('#play-streak').textContent = String(s.streak);
  $('#play-score').textContent = String(s.score);

  const pct = (s.currentIndex / s.level.questionsCount) * 100;
  $('#play-progress-fill').style.width = `${pct}%`;
  $('#play-q-counter').textContent = `Desafio ${Math.min(s.currentIndex + 1, s.level.questionsCount)} de ${s.level.questionsCount}`;
}

function submitCampaignAnswer() {
  const s = campaignSession;
  if (!s || s.answered) return;

  const q = s.question;
  let rawAnswer = '';
  if (q.inputMode === 'switches') {
    rawAnswer = s.bits.join('');
  } else {
    rawAnswer = $('#play-answer-input').value;
  }

  const res = checkAnswer(rawAnswer, q.value, q.toBase);
  if (res.invalid) {
    sound.wrong();
    const card = $('#campaign-challenge-card');
    card.classList.remove('shake');
    void card.offsetWidth;
    card.classList.add('shake');
    $('#play-hint-box').textContent = `⚠️ ${res.error}`;
    $('#play-hint-box').classList.remove('hidden');
    return;
  }

  s.answered = true;
  state.totalAnswered++;

  const panel = $('#play-feedback-panel');
  panel.classList.remove('hidden', 'is-correct', 'is-wrong');
  $('#btn-play-submit').classList.add('hidden');
  $('#btn-play-hint').classList.add('hidden');

  const exp = explainConversion(q.value, q.fromBase, q.toBase);

  if (res.correct) {
    s.correctCount++;
    s.streak++;
    state.totalCorrect++;
    if (s.streak > state.bestStreak) state.bestStreak = s.streak;

    const bonus = (s.streak - 1) * 10;
    const hintPenalty = s.hintUsed ? 10 : 0;
    const earned = Math.max(10, 30 + bonus - hintPenalty);
    s.score += earned;
    sound.correct(s.streak);

    panel.classList.add('is-correct');
    $('#play-feedback-icon').textContent = '✅';
    $('#play-feedback-title').textContent =
      s.streak >= 3 ? `Excelente! Combo ×${s.streak} (+${earned} pts)` : `Correto! (+${earned} pts)`;
    $('#play-feedback-msg').textContent = `${q.promptDisplay}${BASES[q.fromBase].subscript} equivale exatamente a ${res.expectedFormatted}${BASES[q.toBase].subscript}.`;
  } else {
    s.mistakes++;
    s.lives--;
    s.streak = 0;
    sound.wrong();

    const card = $('#campaign-challenge-card');
    card.classList.remove('shake');
    void card.offsetWidth;
    card.classList.add('shake');

    panel.classList.add('is-wrong');
    $('#play-feedback-icon').textContent = '❌';
    $('#play-feedback-title').textContent = 'Quase lá! Vê como se resolve:';
    $('#play-feedback-msg').textContent = `A tua resposta foi ${res.userCleaned}${BASES[q.toBase].subscript}, mas o valor correto é ${res.expectedFormatted}${BASES[q.toBase].subscript}.`;
  }

  $('#play-feedback-explain').innerHTML = buildExplanationHtml(exp, q.fromBase, q.toBase);

  const isLast = s.currentIndex + 1 >= s.level.questionsCount || s.lives <= 0;
  $('#btn-play-next').textContent = isLast ? 'Ver Resultado →' : 'Próximo Desafio →';

  updateCampaignHud();
  saveProgress(state);
  checkAchievements();
}

function advanceCampaign() {
  const s = campaignSession;
  if (!s) return;

  s.currentIndex++;
  if (s.lives <= 0 || s.currentIndex >= s.level.questionsCount) {
    finishCampaignLevel();
  } else {
    loadNextCampaignQuestion();
  }
}

function finishCampaignLevel() {
  const s = campaignSession;
  if (!s) return;

  const passed = s.lives > 0;
  let stars = 0;
  if (passed) {
    if (s.mistakes === 0) stars = 3;
    else if (s.mistakes === 1) stars = 2;
    else stars = 1;
  }

  const xpEarned = passed ? s.level.xpReward + stars * 20 : Math.round(s.correctCount * 8);
  state.xp += xpEarned;

  const prev = state.levels[s.level.id] || { unlocked: true, stars: 0, bestScore: 0, completed: false };
  state.levels[s.level.id] = {
    unlocked: true,
    stars: Math.max(prev.stars || 0, stars),
    bestScore: Math.max(prev.bestScore || 0, s.score),
    completed: prev.completed || passed,
  };

  // Desbloquear próximo nível
  const nextLvl = CAMPAIGN_LEVELS.find((l) => l.id === s.level.id + 1);
  if (passed && nextLvl) {
    if (!state.levels[nextLvl.id]) {
      state.levels[nextLvl.id] = { unlocked: true, stars: 0, bestScore: 0, completed: false };
    } else {
      state.levels[nextLvl.id].unlocked = true;
    }
  }

  saveProgress(state);
  renderHeaderStats();
  checkAchievements();

  if (passed) sound.victory();
  else sound.wrong();

  const totalAttempted = s.correctCount + s.mistakes;
  const accuracy = totalAttempted > 0 ? Math.round((s.correctCount / totalAttempted) * 100) : 0;

  $('#result-stars').innerHTML = passed
    ? [1, 2, 3].map((n) => `<span class="${n <= stars ? '' : 'star-off'}">⭐</span>`).join('')
    : '💔';
  $('#result-title').textContent = passed ? 'Missão Cumprida!' : 'Ficaste sem Vidas!';
  $('#result-subtitle').textContent = passed
    ? `Concluíste "${s.level.title}" com ${stars} ${stars === 1 ? 'estrela' : 'estrelas'}!`
    : `Boa tentativa! Usa o Laboratório ou o Guia Passo a Passo para treinar e tenta novamente.`;

  $('#result-score').textContent = String(s.score);
  $('#result-accuracy').textContent = `${accuracy}%`;
  $('#result-xp').textContent = `+${xpEarned} XP`;

  const nextBtn = $('#btn-result-next');
  if (passed && nextLvl) {
    nextBtn.classList.remove('hidden');
    nextBtn.dataset.nextId = String(nextLvl.id);
  } else {
    nextBtn.classList.add('hidden');
  }

  showCampaignScreen('result');
}

function bindCampaignEvents() {
  $('#btn-campaign-exit').addEventListener('click', () => {
    sound.click();
    campaignSession = null;
    renderCampaignMap();
  });

  $('#chk-show-weights').addEventListener('change', () => {
    renderCampaignSwitches();
  });

  $('#btn-play-hint').addEventListener('click', () => {
    if (!campaignSession || campaignSession.answered) return;
    sound.click();
    campaignSession.hintUsed = true;
    const q = campaignSession.question;
    const hintText = generateHint(q.value, q.fromBase, q.toBase);
    const box = $('#play-hint-box');
    box.textContent = `💡 Dica: ${hintText}`;
    box.classList.remove('hidden');
  });

  $('#btn-play-submit').addEventListener('click', submitCampaignAnswer);
  $('#btn-play-next').addEventListener('click', () => {
    sound.click();
    advanceCampaign();
  });

  $('#play-answer-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (campaignSession?.answered) advanceCampaign();
      else submitCampaignAnswer();
    }
  });

  $('#btn-result-map').addEventListener('click', () => {
    sound.click();
    renderCampaignMap();
  });
  $('#btn-result-retry').addEventListener('click', () => {
    sound.click();
    if (campaignSession) startCampaignLevel(campaignSession.level.id);
  });
  $('#btn-result-next').addEventListener('click', (e) => {
    sound.click();
    const nextId = Number(e.currentTarget.dataset.nextId);
    if (nextId) startCampaignLevel(nextId);
  });
}

// ============================================================
// MODO 2: LABORATÓRIO INTERATIVO
// ============================================================

function getLabMax() {
  return (1 << labState.bitWidth) - 1;
}

function setLabValue(newVal, sourceInput = null) {
  const max = getLabMax();
  const clamped = Math.max(0, Math.min(max, Math.floor(newVal)));
  labState.value = clamped;
  renderLab(sourceInput);
}

function recordLabInteraction() {
  state.labInteractions++;
  saveProgress(state);
  checkAchievements();
}

function renderLab(skipInputId = null) {
  const { bitWidth, value } = labState;
  const bits = decimalToBits(value, bitWidth);
  const binStr = bits.join('');
  const hexWidth = bitWidth / 4;
  const hexStr = formatFromDecimal(value, 'hex', hexWidth);

  // Interruptores
  renderBitBoard($('#lab-bit-board'), bitWidth, bits, (idx) => {
    bits[idx] = bits[idx] ? 0 : 1;
    sound.toggleBit(Boolean(bits[idx]));
    recordLabInteraction();
    setLabValue(bitsToDecimal(bits));
  });

  // Ponte Visual Nibbles (4 bits -> 1 dígito Hex)
  const bridge = $('#lab-nibble-bridge');
  const nibbles = [];
  for (let i = 0; i < binStr.length; i += 4) {
    const chunk = binStr.slice(i, i + 4);
    const dec = parseInt(chunk, 2);
    const hex = dec.toString(16).toUpperCase();
    nibbles.push({ chunk, dec, hex });
  }
  bridge.innerHTML = nibbles
    .map(
      (nb, i) => `
      <div class="nibble-card">
        <span class="muted">${nibbles.length === 2 ? (i === 0 ? 'Nibble Alto:' : 'Nibble Baixo:') : 'Nibble:'}</span>
        <span class="nibble-bits">${nb.chunk}₂</span>
        <span>=</span>
        <span>${nb.dec}₁₀</span>
        <span>=</span>
        <span class="nibble-hex">${nb.hex}₁₆</span>
      </div>`
    )
    .join('');

  // Campos sincronizados
  if (skipInputId !== 'lab-input-dec') $('#lab-input-dec').value = String(value);
  if (skipInputId !== 'lab-input-bin') $('#lab-input-bin').value = groupBinary(binStr, true);
  if (skipInputId !== 'lab-input-hex') $('#lab-input-hex').value = hexStr;

  // Fórmulas de decomposição
  const decDigits = String(value).split('');
  $('#lab-formula-dec').textContent = decDigits
    .map((d, i) => `${d}×10^${decDigits.length - 1 - i}`)
    .join(' + ');

  const activePowers = bits
    .map((b, i) => (b ? 2 ** (bitWidth - 1 - i) : null))
    .filter((w) => w !== null);
  $('#lab-formula-bin').textContent =
    activePowers.length > 0 ? `${activePowers.join(' + ')} = ${value}` : '0 (todos os bits desligados)';

  const hexDigits = hexStr.split('');
  $('#lab-formula-hex').textContent = hexDigits
    .map((ch, i) => {
      const p = hexDigits.length - 1 - i;
      const d = parseInt(ch, 16);
      return `${ch}(${d})×16^${p}`;
    })
    .join(' + ');

  // Extras: Soma de potências, Cor RGB, ASCII
  $('#lab-powers-sum').textContent =
    activePowers.length > 0
      ? activePowers.map((w) => `${w} (2^${Math.log2(w)})`).join(' + ')
      : '0';

  const scaledByte = bitWidth === 4 ? value * 17 : value;
  const chHex = formatFromDecimal(scaledByte, 'hex', 2);
  const rgbColor = `#${chHex}${chHex}${chHex}`;
  $('#lab-rgb-swatch').style.background = rgbColor;
  $('#lab-rgb-code').textContent = `${rgbColor} (cinza ${Math.round((scaledByte / 255) * 100)}%)`;

  if (value >= 32 && value <= 126) {
    const ch = value === 32 ? 'ESPAÇO' : String.fromCharCode(value);
    $('#lab-ascii-preview').textContent = `'${ch}' (código ${value})`;
  } else if (value < 32) {
    $('#lab-ascii-preview').textContent = `Controlo ASCII (${value})`;
  } else {
    $('#lab-ascii-preview').textContent = `ASCII estendido (${value})`;
  }
}

function bindLabEvents() {
  $$('[data-lab-bits]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.click();
      const width = Number(btn.dataset.labBits);
      labState.bitWidth = width;
      $$('[data-lab-bits]').forEach((b) => b.classList.toggle('active', b === btn));
      setLabValue(labState.value & ((1 << width) - 1));
    });
  });

  $('#lab-op-dec').addEventListener('click', () => {
    sound.click();
    recordLabInteraction();
    setLabValue(labState.value === 0 ? getLabMax() : labState.value - 1);
  });
  $('#lab-op-inc').addEventListener('click', () => {
    sound.click();
    recordLabInteraction();
    setLabValue(labState.value >= getLabMax() ? 0 : labState.value + 1);
  });
  $('#lab-op-shl').addEventListener('click', () => {
    sound.click();
    recordLabInteraction();
    setLabValue((labState.value << 1) & getLabMax());
  });
  $('#lab-op-shr').addEventListener('click', () => {
    sound.click();
    recordLabInteraction();
    setLabValue(labState.value >> 1);
  });
  $('#lab-op-not').addEventListener('click', () => {
    sound.click();
    recordLabInteraction();
    setLabValue(~labState.value & getLabMax());
  });
  $('#lab-op-rand').addEventListener('click', () => {
    sound.click();
    recordLabInteraction();
    setLabValue(Math.floor(Math.random() * (getLabMax() + 1)));
  });
  $('#lab-op-zero').addEventListener('click', () => {
    sound.click();
    setLabValue(0);
  });

  const bindSyncInput = (id, baseId) => {
    const el = $(`#${id}`);
    el.addEventListener('input', () => {
      const check = validateValue(el.value, baseId, getLabMax());
      if (check.valid) {
        recordLabInteraction();
        setLabValue(check.decimal, id);
      }
    });
    el.addEventListener('blur', () => {
      renderLab();
    });
  };

  bindSyncInput('lab-input-dec', 'dec');
  bindSyncInput('lab-input-bin', 'bin');
  bindSyncInput('lab-input-hex', 'hex');
}

// ============================================================
// MODO 3: CONTRA-RELÓGIO (ARCADE)
// ============================================================

function showArcadeScreen(screen) {
  $('#arcade-menu-screen').classList.toggle('hidden', screen !== 'menu');
  $('#arcade-play-screen').classList.toggle('hidden', screen !== 'play');
  $('#arcade-result-screen').classList.toggle('hidden', screen !== 'result');
}

function renderArcadeMenu() {
  showArcadeScreen('menu');
  const grid = $('#arcade-modes-grid');
  grid.innerHTML = '';

  Object.values(ARCADE_MODES).forEach((mode) => {
    const best = state.arcadeBest[mode.id] || 0;
    const card = document.createElement('article');
    card.className = 'arcade-card';
    card.innerHTML = `
      <span class="eyebrow">${mode.duration} SEGUNDOS</span>
      <h3>${escapeHtml(mode.name)}</h3>
      <p class="muted" style="margin:0">${escapeHtml(mode.subtitle)}</p>
      <div class="arcade-record">🏆 Recorde Pessoal: ${best} pts</div>
      <button class="btn btn-primary" style="margin-top:auto">Começar Corrida ⚡</button>
    `;
    card.querySelector('button').addEventListener('click', () => {
      sound.click();
      startArcade(mode.id);
    });
    grid.appendChild(card);
  });
}

function startArcade(modeId) {
  const mode = ARCADE_MODES[modeId];
  if (!mode) return;

  stopArcadeTimer();
  arcadeSession = {
    mode,
    timeLeft: mode.duration,
    score: 0,
    correct: 0,
    streak: 0,
    bestStreak: 0,
    lastValue: null,
    question: null,
    bits: [],
    timerId: null,
  };

  showArcadeScreen('play');
  $('#arcade-flash').textContent = '';
  loadNextArcadeQuestion();
  updateArcadeHud();

  arcadeSession.timerId = setInterval(() => {
    if (!arcadeSession) return;
    arcadeSession.timeLeft--;
    if (arcadeSession.timeLeft <= 10 && arcadeSession.timeLeft > 0) {
      sound.tick();
    }
    updateArcadeHud();
    if (arcadeSession.timeLeft <= 0) {
      finishArcade();
    }
  }, 1000);
}

function stopArcadeTimer() {
  if (arcadeSession?.timerId) {
    clearInterval(arcadeSession.timerId);
    arcadeSession.timerId = null;
  }
}

function getArcadeMultiplier(streak) {
  if (streak >= 9) return 4;
  if (streak >= 6) return 3;
  if (streak >= 3) return 2;
  return 1;
}

function updateArcadeHud() {
  const a = arcadeSession;
  if (!a) return;
  const timerEl = $('#arcade-timer');
  timerEl.textContent = `${Math.max(0, a.timeLeft)}s`;
  timerEl.classList.toggle('urgent', a.timeLeft <= 10);
  $('#arcade-streak').textContent = String(a.streak);
  $('#arcade-mult').textContent = `×${getArcadeMultiplier(a.streak)}`;
  $('#arcade-score').textContent = String(a.score);
}

function loadNextArcadeQuestion() {
  const a = arcadeSession;
  if (!a) return;

  a.question = generateQuestion({
    ...a.mode.config,
    excludeValue: a.lastValue,
  });
  a.lastValue = a.question.value;
  a.bits = new Array(a.question.bitWidth).fill(0);

  const q = a.question;
  const fromEl = $('#arcade-from-badge');
  const toEl = $('#arcade-to-badge');
  fromEl.textContent = getBaseLabel(q.fromBase);
  fromEl.className = `base-pill ${q.fromBase}`;
  toEl.textContent = getBaseLabel(q.toBase);
  toEl.className = `base-pill ${q.toBase}`;

  $('#arcade-prompt-value').textContent = q.promptDisplay;
  $('#arcade-prompt-sub').textContent = String(BASES[q.fromBase].radix);

  if (q.inputMode === 'switches') {
    $('#arcade-switches-area').classList.remove('hidden');
    $('#arcade-keypad-area').classList.add('hidden');
    renderArcadeSwitches();
  } else {
    $('#arcade-switches-area').classList.add('hidden');
    $('#arcade-keypad-area').classList.remove('hidden');
    const inputEl = $('#arcade-answer-input');
    inputEl.value = '';
    $('#arcade-answer-sub').textContent = String(BASES[q.toBase].radix);
    renderVirtualKeypad($('#arcade-virtual-keypad'), q.toBase, inputEl);
    setTimeout(() => inputEl.focus(), 30);
  }
}

function renderArcadeSwitches() {
  const a = arcadeSession;
  if (!a) return;
  renderBitBoard($('#arcade-bit-board'), a.question.bitWidth, a.bits, (idx) => {
    a.bits[idx] = a.bits[idx] ? 0 : 1;
    sound.toggleBit(Boolean(a.bits[idx]));
    renderArcadeSwitches();
  });
  $('#arcade-switches-bin').textContent = groupBinary(a.bits.join(''), true);
}

function submitArcadeAnswer() {
  const a = arcadeSession;
  if (!a) return;
  const q = a.question;
  const raw = q.inputMode === 'switches' ? a.bits.join('') : $('#arcade-answer-input').value;
  const res = checkAnswer(raw, q.value, q.toBase);
  const flash = $('#arcade-flash');

  if (res.invalid) {
    sound.wrong();
    flash.className = 'arcade-flash err';
    flash.textContent = `⚠️ ${res.error}`;
    return;
  }

  state.totalAnswered++;

  if (res.correct) {
    a.correct++;
    a.streak++;
    state.totalCorrect++;
    if (a.streak > a.bestStreak) a.bestStreak = a.streak;
    if (a.streak > state.bestStreak) state.bestStreak = a.streak;

    const mult = getArcadeMultiplier(a.streak);
    const pts = 20 * mult;
    a.score += pts;

    let bonusMsg = '';
    if (a.streak % 3 === 0) {
      a.timeLeft += 3;
      bonusMsg = ' • +3s bónus!';
    }
    sound.correct(a.streak);
    flash.className = 'arcade-flash ok';
    flash.textContent = `✅ Correto! +${pts} pts${bonusMsg}`;
    updateArcadeHud();
    loadNextArcadeQuestion();
  } else {
    a.streak = 0;
    sound.wrong();
    const card = $('#arcade-challenge-card');
    card.classList.remove('shake');
    void card.offsetWidth;
    card.classList.add('shake');

    flash.className = 'arcade-flash err';
    flash.textContent = `❌ Era ${res.expectedFormatted}${BASES[q.toBase].subscript} — tenta o próximo!`;
    updateArcadeHud();
    loadNextArcadeQuestion();
  }

  saveProgress(state);
  checkAchievements();
}

function finishArcade() {
  stopArcadeTimer();
  const a = arcadeSession;
  if (!a) return;

  const prevBest = state.arcadeBest[a.mode.id] || 0;
  const isNewRecord = a.score > prevBest;
  if (isNewRecord) {
    state.arcadeBest[a.mode.id] = a.score;
  }

  const xpEarned = Math.round(a.score / 4);
  state.xp += xpEarned;
  saveProgress(state);
  renderHeaderStats();
  checkAchievements();

  if (a.score > 0) sound.victory();

  $('#arcade-result-badge').textContent = isNewRecord ? '🏆' : '⚡';
  $('#arcade-result-title').textContent = isNewRecord ? 'Novo Recorde Pessoal!' : 'Tempo Esgotado!';
  $('#arcade-result-subtitle').textContent = `Modo ${a.mode.name} • Ganhaste +${xpEarned} XP!`;
  $('#arcade-res-score').textContent = String(a.score);
  $('#arcade-res-correct').textContent = String(a.correct);
  $('#arcade-res-streak').textContent = String(a.bestStreak);

  showArcadeScreen('result');
}

function bindArcadeEvents() {
  $('#btn-arcade-quit').addEventListener('click', () => {
    sound.click();
    stopArcadeTimer();
    arcadeSession = null;
    renderArcadeMenu();
  });

  $('#btn-arcade-submit').addEventListener('click', submitArcadeAnswer);

  $('#btn-arcade-skip').addEventListener('click', () => {
    if (!arcadeSession) return;
    sound.click();
    const q = arcadeSession.question;
    arcadeSession.streak = 0;
    const flash = $('#arcade-flash');
    flash.className = 'arcade-flash';
    flash.textContent = `⏭️ Saltado (resposta: ${q.expected}${BASES[q.toBase].subscript})`;
    updateArcadeHud();
    loadNextArcadeQuestion();
  });

  $('#arcade-answer-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submitArcadeAnswer();
    }
  });

  $('#btn-arcade-menu').addEventListener('click', () => {
    sound.click();
    renderArcadeMenu();
  });
  $('#btn-arcade-again').addEventListener('click', () => {
    sound.click();
    if (arcadeSession) startArcade(arcadeSession.mode.id);
  });
}

// ============================================================
// MODO 4: GUIA & CONVERSOR PASSO A PASSO
// ============================================================

function renderGuideExplanation(countUsage = false) {
  const raw = $('#guide-input-val').value;
  const fromBase = $('#guide-from-base').value;
  const toBase = $('#guide-to-base').value;
  const errEl = $('#guide-error');
  const outEl = $('#guide-output');

  const check = validateValue(raw, fromBase);
  if (!check.valid) {
    errEl.textContent = check.error;
    errEl.classList.remove('hidden');
    return;
  }

  errEl.classList.add('hidden');
  const exp = explainConversion(check.decimal, fromBase, toBase);
  outEl.innerHTML = buildExplanationHtml(exp, fromBase, toBase);

  if (countUsage) {
    state.guideExplains++;
    saveProgress(state);
    checkAchievements();
  }
}

function renderGuideReferenceTable() {
  const tbody = $('#guide-ref-table tbody');
  const rows = getNibbleTable();
  tbody.innerHTML = '';

  rows.forEach((r) => {
    const val = Number(r.dec);
    const weights = [8, 4, 2, 1]
      .filter((w, i) => r.bin[i] === '1')
      .join(' + ') || '0';

    const tr = document.createElement('tr');
    tr.title = `Clica para abrir ${r.dec} no Laboratório`;
    tr.innerHTML = `
      <td class="cell-dec">${r.dec}</td>
      <td class="cell-bin">${r.bin}</td>
      <td class="cell-hex">${r.hex}</td>
      <td class="muted">${weights}</td>
    `;
    tr.addEventListener('click', () => {
      sound.click();
      setLabValue(val);
      switchView('lab');
    });
    tbody.appendChild(tr);
  });
}

function bindGuideEvents() {
  $('#guide-form').addEventListener('submit', (e) => {
    e.preventDefault();
    sound.click();
    renderGuideExplanation(true);
  });
}

// ============================================================
// MODO 5: CONQUISTAS & PERFIL
// ============================================================

function renderAchievementsView() {
  const { current, next } = getPlayerRank(state.xp);
  $('#stat-rank-icon').textContent = current.icon;
  $('#stat-rank-name').textContent = current.title;
  $('#stat-next-rank').textContent = next
    ? `Próximo posto (${next.title}): ${next.minXp} XP`
    : 'Posto máximo alcançado!';

  $('#stat-xp').textContent = String(state.xp);
  const acc =
    state.totalAnswered > 0
      ? Math.round((state.totalCorrect / state.totalAnswered) * 100)
      : 0;
  $('#stat-accuracy').textContent = `${acc}%`;
  $('#stat-best-streak').textContent = String(state.bestStreak);

  const grid = $('#badges-grid');
  grid.innerHTML = ACHIEVEMENTS.map((a) => {
    const unlocked = state.badges.includes(a.id);
    return `
      <article class="badge-card ${unlocked ? 'unlocked' : 'locked'}">
        <div class="badge-icon">${a.icon}</div>
        <div class="badge-info">
          <h4>${escapeHtml(a.title)}</h4>
          <p>${escapeHtml(a.description)}</p>
        </div>
      </article>
    `;
  }).join('');
}

function bindAchievementsEvents() {
  $('#btn-reset-progress').addEventListener('click', () => {
    const confirmed = window.confirm(
      'Tens a certeza que queres apagar todo o teu progresso, estrelas, recordes e medalhas?'
    );
    if (!confirmed) return;
    sound.click();
    state = resetProgress();
    applyTheme(state.theme);
    sound.setEnabled(state.soundEnabled);
    updateSoundButton();
    renderHeaderStats();
    renderCampaignMap();
    renderArcadeMenu();
    renderAchievementsView();
  });
}

// Arrancar a aplicação
init();
