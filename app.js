/**
 * 알록달록 신나는 구구단 놀이터 - Application Logic
 */

// --- 1. STATE MANAGEMENT ---
const state = {
  activeTab: 'study-section',
  theme: 'candy',
  soundEnabled: true,
  study: {
    currentStep: 2,
    selectedCardIdx: null,
    speakClickCount: 0 // Track for "단짝 친구 스티커"
  },
  quiz: {
    isPlaying: false,
    selectedSteps: [2, 3, 4, 5, 6, 7, 8, 9],
    type: 'choice', // 'choice' (객관식) or 'input' (주관식)
    useTimer: true,
    totalQuestions: 10,
    currentQuestionIdx: 0,
    questions: [],
    score: 0,
    combo: 0,
    maxCombo: 0,
    correctCount: 0,
    timerValue: 10, // 10 seconds per question
    timerInterval: null,
    canAnswer: false
  },
  stickers: []
};

// Sticker Definitions
const STICKER_DEFS = [
  {
    id: 'first-quiz',
    name: '꼬마 곰 스티커 🐻',
    hint: '구구단 첫 퀴즈 도전 완료하기',
    icon: '🐻',
    check: (session) => true // Any completion
  },
  {
    id: 'score-80',
    name: '멋쟁이 사자 스티커 🦁',
    hint: '퀴즈에서 80점 이상 받기',
    icon: '🦁',
    check: (session) => session.score >= 80
  },
  {
    id: 'score-100',
    name: '꿈꾸는 유니콘 스티커 🦄',
    hint: '퀴즈에서 100점 만점 받기!',
    icon: '🦄',
    check: (session) => session.correctCount === session.totalQuestions
  },
  {
    id: 'theme-space-quiz',
    name: '우주 탐험가 스티커 🚀',
    hint: '우주 탐험 테마로 퀴즈 완료하기',
    icon: '🚀',
    check: (session) => session.theme === 'space'
  },
  {
    id: 'combo-5',
    name: '콤보 대장 스티커 🔥',
    hint: '퀴즈에서 5콤보 달성하기',
    icon: '🔥',
    check: (session) => session.maxCombo >= 5
  },
  {
    id: 'combo-10',
    name: '구구단 마스터 스티커 👑',
    hint: '퀴즈에서 10콤보 달성하기',
    icon: '👑',
    check: (session) => session.maxCombo >= 10
  },
  {
    id: 'timer-perfect',
    name: '번개 거북이 스티커 ⏱️',
    hint: '시간 제한 모드에서 100점 받기',
    icon: '🐢',
    check: (session) => session.useTimer && session.correctCount === session.totalQuestions
  },
  {
    id: 'typing-80',
    name: '필기왕 척척박사 스티커 ✏️',
    hint: '주관식(쓰기) 모드에서 80점 이상 받기',
    icon: '✏️',
    check: (session) => session.type === 'input' && session.score >= 80
  },
  {
    id: 'low-steps-perfect',
    name: '상큼 딸기 스티커 🍒',
    hint: '2단~5단만 켜고 퀴즈 100점 받기',
    icon: '🍒',
    check: (session) => {
      const isLowOnly = session.selectedSteps.every(s => s >= 2 && s <= 5);
      return isLowOnly && session.correctCount === session.totalQuestions;
    }
  },
  {
    id: 'high-steps-perfect',
    name: '시원 수박 스티커 🍉',
    hint: '6단~9단만 켜고 퀴즈 100점 받기',
    icon: '🍉',
    check: (session) => {
      const isHighOnly = session.selectedSteps.every(s => s >= 6 && s <= 9);
      return isHighOnly && session.correctCount === session.totalQuestions;
    }
  },
  {
    id: 'all-steps-perfect',
    name: '마법의 요정 스티커 🔮',
    hint: '모든 구구단(2~9단) 켜고 100점 받기',
    icon: '🔮',
    check: (session) => {
      const hasAll = [2,3,4,5,6,7,8,9].every(s => session.selectedSteps.includes(s));
      return hasAll && session.correctCount === session.totalQuestions;
    }
  },
  {
    id: 'speak-10-times',
    name: '단짝 친구 스티커 💝',
    hint: '공부방에서 카드 소리를 10번 이상 듣기',
    icon: '💝',
    check: (session) => session.speakClickCount >= 10
  }
];

// Step Emojis for Visual Helper
const STEP_EMOJIS = {
  2: '🍒', // Cherries
  3: '🍊', // Tangerine
  4: '🍋', // Lemon
  5: '🍏', // Apple
  6: '🍇', // Grapes
  7: '🍉', // Watermelon
  8: '🍌', // Banana
  9: '🍓'  // Strawberry
};

// Mascot speech database
const MASCOT_PHRASES = {
  idle: [
    "구구단은 정말 재미있어! 🎶",
    "오늘도 나랑 같이 공부해 볼까? 🐰",
    "틀려도 괜찮아! 다시 하면 되니까! 💪",
    "구구단을 외우면 마법사가 될 수 있어! 🔮",
    "차근차근 하나씩 맞춰보자! 🌟"
  ],
  correct: [
    "대단해! 천재 아니야? 🎉",
    "우와! 정답이야! 🌟",
    "최고야! 완전 잘했어! 👍",
    "딩동댕! 🚀",
    "와아! 대단한 실력이야! 😍"
  ],
  incorrect: [
    "아쉽다! 다음엔 맞출 수 있어! 💪",
    "토닥토닥! 괜찮아, 힘내자! 🐰",
    "조금만 더 생각해보면 알 수 있어! 😊",
    "다음에 정답을 맞추면 돼! 화이팅! 🔥",
    "할 수 있어! 다시 도전해 보자! 🍀"
  ],
  combo: [
    "우와! 콤보 폭발이다! 🔥",
    "대단해! 멈출 수 없어! ⚡",
    "폭풍처럼 맞히고 있어! 🌟",
    "신난다! 최고의 연속 정답! 🎈"
  ]
};

// --- 2. SOUND SYNTHESIZER (Web Audio API) ---
class SoundSynth {
  constructor() {
    this.ctx = null;
  }

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
  }

  playClick() {
    if (!state.soundEnabled) return;
    this.init();
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, t);
    osc.frequency.exponentialRampToValueAtTime(800, t + 0.05);
    
    gain.gain.setValueAtTime(0.1, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.05);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(t);
    osc.stop(t + 0.05);
  }

  playCorrect() {
    if (!state.soundEnabled) return;
    this.init();
    const t = this.ctx.currentTime;
    
    // Play a lovely major third chime (e.g. C5 followed quickly by E5)
    const playTone = (freq, startTime, duration) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);
      
      gain.gain.setValueAtTime(0.15, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start(startTime);
      osc.stop(startTime + duration);
    };

    playTone(523.25, t, 0.3); // C5
    playTone(659.25, t + 0.08, 0.4); // E5
    playTone(783.99, t + 0.16, 0.5); // G5
  }

  playIncorrect() {
    if (!state.soundEnabled) return;
    this.init();
    const t = this.ctx.currentTime;
    
    // Play a wobbly slide down (boing/buzz)
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.linearRampToValueAtTime(110, t + 0.4);
    
    // Filter to make it less harsh
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, t);
    
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(t);
    osc.stop(t + 0.4);
  }

  playFanfare() {
    if (!state.soundEnabled) return;
    this.init();
    const t = this.ctx.currentTime;
    
    const notes = [
      { f: 523.25, d: 0.15, s: 0 },    // C5
      { f: 523.25, d: 0.15, s: 0.15 }, // C5
      { f: 523.25, d: 0.15, s: 0.30 }, // C5
      { f: 523.25, d: 0.30, s: 0.45 }, // C5
      { f: 659.25, d: 0.30, s: 0.75 }, // E5
      { f: 587.33, d: 0.30, s: 1.05 }, // D5
      { f: 659.25, d: 0.30, s: 1.35 }, // E5
      { f: 698.46, d: 0.30, s: 1.65 }, // F5
      { f: 783.99, d: 0.80, s: 1.95 }  // G5 (triumphant)
    ];

    notes.forEach(n => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f, t + n.s);
      
      gain.gain.setValueAtTime(0.12, t + n.s);
      gain.gain.exponentialRampToValueAtTime(0.001, t + n.s + n.d);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start(t + n.s);
      osc.stop(t + n.s + n.d);
    });
  }
}

const sound = new SoundSynth();

// --- 3. SPEECH SYNTHESIS (Korean Times Table Pronunciation) ---
const koreanDigits = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];

function toKoreanNumber(num) {
  if (num === 0) return '영';
  if (num < 10) return koreanDigits[num];
  const tens = Math.floor(num / 10);
  const ones = num % 10;
  let result = '';
  if (tens > 1) {
    result += koreanDigits[tens] + '십';
  } else if (tens === 1) {
    result += '십';
  }
  result += koreanDigits[ones];
  return result;
}

function getKoreanChant(a, b) {
  const aKor = toKoreanNumber(a);
  const bKor = toKoreanNumber(b);
  const resKor = toKoreanNumber(a * b);
  
  if (b === 1) {
    return `${aKor} 일은 ${resKor}`;
  } else if (b === 3 && (a * b) < 10) {
    return `${aKor} 삼은 ${resKor}`;
  } else {
    return `${aKor} ${bKor} ${resKor}`;
  }
}

function speakTimesTable(a, b) {
  if (!('speechSynthesis' in window)) return;
  
  // Cancel any ongoing speech
  window.speechSynthesis.cancel();
  
  const chantText = getKoreanChant(a, b);
  const utterance = new SpeechSynthesisUtterance(chantText);
  utterance.lang = 'ko-KR';
  utterance.rate = 0.95; // Slightly slower for clear children learning
  utterance.pitch = 1.2; // Slightly higher pitch for playful tone

  // Attempt to select a high quality Korean voice if available
  const voices = window.speechSynthesis.getVoices();
  const koVoice = voices.find(voice => voice.lang.includes('ko-KR'));
  if (koVoice) {
    utterance.voice = koVoice;
  }
  
  window.speechSynthesis.speak(utterance);
}

// --- 4. CONFETTI PARTICLE SYSTEM (Canvas based) ---
const canvas = document.getElementById('confetti-canvas');
const ctx = canvas.getContext('2d');
let confettiParticles = [];
let confettiAnimationId = null;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

class ConfettiParticle {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.size = Math.random() * 8 + 6;
    this.color = `hsl(${Math.random() * 360}, 90%, 65%)`;
    this.speedX = Math.random() * 8 - 4;
    this.speedY = Math.random() * -10 - 5;
    this.gravity = 0.3;
    this.rotation = Math.random() * 360;
    this.rotationSpeed = Math.random() * 10 - 5;
    this.opacity = 1;
    this.shape = Math.random() > 0.5 ? 'circle' : 'rect';
  }

  update() {
    this.x += this.speedX;
    this.y += this.speedY;
    this.speedY += this.gravity;
    this.rotation += this.rotationSpeed;
    this.opacity -= 0.015;
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate((this.rotation * Math.PI) / 180);
    ctx.globalAlpha = this.opacity;
    ctx.fillStyle = this.color;

    if (this.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
    }
    ctx.restore();
  }
}

function triggerConfetti(x, y, count = 50) {
  for (let i = 0; i < count; i++) {
    confettiParticles.push(new ConfettiParticle(x, y));
  }
  
  if (!confettiAnimationId) {
    animateConfetti();
  }
}

function animateConfetti() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  // Update and draw particles
  confettiParticles = confettiParticles.filter(p => p.opacity > 0);
  confettiParticles.forEach(p => {
    p.update();
    p.draw();
  });

  if (confettiParticles.length > 0) {
    confettiAnimationId = requestAnimationFrame(animateConfetti);
  } else {
    confettiAnimationId = null;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
}

// --- 5. LOCAL STORAGE & STICKERS ---
function loadStickers() {
  const data = localStorage.getItem('gugudan_stickers');
  if (data) {
    try {
      state.stickers = JSON.parse(data);
    } catch (e) {
      initializeStickers();
    }
  } else {
    initializeStickers();
  }
}

function initializeStickers() {
  state.stickers = STICKER_DEFS.map(def => ({
    id: def.id,
    unlocked: false,
    unlockedAt: null
  }));
  saveStickers();
}

function saveStickers() {
  localStorage.setItem('gugudan_stickers', JSON.stringify(state.stickers));
}

/**
 * Checks and unlocks stickers based on the current quiz results / state
 * Returns any newly unlocked stickers
 */
function evaluateStickers(quizSession) {
  const newlyUnlocked = [];
  
  state.stickers.forEach(stickerState => {
    if (!stickerState.unlocked) {
      const def = STICKER_DEFS.find(d => d.id === stickerState.id);
      if (def && def.check(quizSession)) {
        stickerState.unlocked = true;
        stickerState.unlockedAt = new Date().toISOString();
        newlyUnlocked.push(def);
      }
    }
  });

  if (newlyUnlocked.length > 0) {
    saveStickers();
    renderStickerGrid();
  }

  return newlyUnlocked;
}

// --- 6. APP RENDER & INTERACTIVE LOGIC ---

// Tab Switching
document.querySelectorAll('.nav-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    sound.playClick();
    const target = tab.getAttribute('data-target');
    
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    
    tab.classList.add('active');
    document.getElementById(target).classList.add('active');
    
    state.activeTab = target;
    
    // Special layout triggers on tab focus
    if (target === 'sticker-section') {
      renderStickerGrid();
    }
  });
});

// Theme Toggle
const themeToggleBtn = document.getElementById('theme-toggle');
themeToggleBtn.addEventListener('click', () => {
  sound.playClick();
  const html = document.documentElement;
  const currentTheme = html.getAttribute('data-theme');
  const nextTheme = currentTheme === 'candy' ? 'space' : 'candy';
  
  html.setAttribute('data-theme', nextTheme);
  state.theme = nextTheme;
  
  if (nextTheme === 'candy') {
    themeToggleBtn.querySelector('.icon').innerText = '🍬';
    themeToggleBtn.querySelector('.text').innerText = '캔디 테마';
  } else {
    themeToggleBtn.querySelector('.icon').innerText = '🚀';
    themeToggleBtn.querySelector('.text').innerText = '우주 테마';
  }
});

// Sound Toggle
const soundToggleBtn = document.getElementById('sound-toggle');
soundToggleBtn.addEventListener('click', () => {
  state.soundEnabled = !state.soundEnabled;
  if (state.soundEnabled) {
    soundToggleBtn.querySelector('.icon').innerText = '🔊';
    soundToggleBtn.querySelector('.text').innerText = '소리 켬';
    sound.playClick();
  } else {
    soundToggleBtn.querySelector('.icon').innerText = '🔇';
    soundToggleBtn.querySelector('.text').innerText = '소리 끔';
  }
});

// --- STUDY MODE LOGIC ---
const stepButtons = document.querySelectorAll('.step-btn');
const studyGrid = document.getElementById('study-grid');
const stepNumberDisplay = document.getElementById('step-number-display');
const visualExpression = document.getElementById('visual-expression');
const visualDotsArea = document.getElementById('visual-dots-area');

// Step Selection Click
stepButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    sound.playClick();
    stepButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    
    const step = parseInt(btn.getAttribute('data-step'));
    state.study.currentStep = step;
    state.study.selectedCardIdx = null;
    
    stepNumberDisplay.innerText = step;
    renderStudyCards(step);
    resetVisualPanel();
  });
});

function renderStudyCards(step) {
  studyGrid.innerHTML = '';
  const emoji = STEP_EMOJIS[step] || '⭐️';
  
  for (let i = 1; i <= 9; i++) {
    const formula = `${step} × ${i}`;
    const result = step * i;
    
    const card = document.createElement('div');
    card.className = 'card-outer';
    card.setAttribute('data-idx', i);
    
    card.innerHTML = `
      <div class="card-inner">
        <div class="card-front">
          <span class="sound-indicator">🔊 누르기</span>
          <span class="formula">${formula}</span>
          <span class="hint-text">과연 정답은?</span>
        </div>
        <div class="card-back">
          <span class="result">${result}</span>
          <span class="hint-text">${emoji.repeat(Math.min(i, 3))}</span>
        </div>
      </div>
    `;
    
    card.addEventListener('click', () => {
      // Toggle card reveal
      const isAlreadyClicked = card.classList.contains('clicked');
      
      // Close other cards first
      document.querySelectorAll('.card-outer').forEach(c => c.classList.remove('clicked'));
      
      if (!isAlreadyClicked) {
        card.classList.add('clicked');
        state.study.selectedCardIdx = i;
        
        // Speak times table chant
        speakTimesTable(step, i);
        state.study.speakClickCount++;
        
        // Check for specific audio listener sticker
        if (state.study.speakClickCount === 10) {
          evaluateStickers({ ...state.quiz, speakClickCount: state.study.speakClickCount, theme: state.theme });
        }
        
        // Trigger small confetti burst on card position
        const rect = card.getBoundingClientRect();
        triggerConfetti(rect.left + rect.width / 2, rect.top + rect.height / 2, 10);
        
        // Render visual helper representations
        updateVisualHelper(step, i);
      } else {
        resetVisualPanel();
      }
    });
    
    studyGrid.appendChild(card);
  }
}

function resetVisualPanel() {
  visualExpression.innerText = '카드를 선택하면 그림이 나타나요!';
  visualDotsArea.innerHTML = `
    <div class="visual-placeholder">
      <span class="placeholder-emoji">🐰</span>
      <p>구구단 카드 중 하나를 콕! 눌러보세요.</p>
    </div>
  `;
}

function updateVisualHelper(step, multiplier) {
  const emoji = STEP_EMOJIS[step] || '🍎';
  const result = step * multiplier;
  
  visualExpression.innerHTML = `
    <strong>${step}</strong>개씩 <strong>${multiplier}</strong> 묶음은 모두 <strong>${result}</strong>개!
  `;
  
  visualDotsArea.innerHTML = '';
  
  const groupRow = document.createElement('div');
  groupRow.className = 'visual-group-row';
  
  for (let g = 0; g < multiplier; g++) {
    const groupDiv = document.createElement('div');
    groupDiv.className = 'visual-group';
    
    // Add items inside the group
    for (let item = 0; item < step; item++) {
      const itemSpan = document.createElement('span');
      itemSpan.className = 'visual-item';
      itemSpan.innerText = emoji;
      // Stagger animations slightly
      itemSpan.style.animationDelay = `${(g * 0.1) + (item * 0.05)}s`;
      groupDiv.appendChild(itemSpan);
    }
    
    groupRow.appendChild(groupDiv);
  }
  
  visualDotsArea.appendChild(groupRow);
}

// --- QUIZ GAMEPLAY LOGIC ---
const quizSetupCard = document.getElementById('quiz-setup');
const quizGameplayCard = document.getElementById('quiz-gameplay');
const quizResultCard = document.getElementById('quiz-result');
const startQuizBtn = document.getElementById('start-quiz-btn');
const quitQuizBtn = document.getElementById('quit-quiz-btn');
const retryQuizBtn = document.getElementById('retry-quiz-btn');
const goToStickersBtn = document.getElementById('go-to-stickers-btn');
const checkAllSteps = document.getElementById('check-all-steps');
const quizStepCheckboxes = document.getElementsByName('quiz-step');

// Select All / Deselect All Checkboxes
checkAllSteps.addEventListener('change', (e) => {
  sound.playClick();
  const checked = e.target.checked;
  quizStepCheckboxes.forEach(cb => {
    cb.checked = checked;
  });
});

quizStepCheckboxes.forEach(cb => {
  cb.addEventListener('change', () => {
    sound.playClick();
    const allChecked = Array.from(quizStepCheckboxes).every(c => c.checked);
    checkAllSteps.checked = allChecked;
  });
});

startQuizBtn.addEventListener('click', () => {
  // Get settings
  const selectedSteps = Array.from(quizStepCheckboxes)
    .filter(cb => cb.checked)
    .map(cb => parseInt(cb.value));
    
  if (selectedSteps.length === 0) {
    alert('도전할 구구단을 적어도 하나 이상 골라주세요! 🍎');
    return;
  }

  sound.playClick();

  const quizType = document.querySelector('input[name="quiz-type"]:checked').value;
  const useTimer = document.querySelector('input[name="quiz-timer"]:checked').value === 'on';
  const totalQuestions = parseInt(document.querySelector('input[name="quiz-count"]:checked').value);

  // Initialize Quiz Session
  state.quiz.isPlaying = true;
  state.quiz.selectedSteps = selectedSteps;
  state.quiz.type = quizType;
  state.quiz.useTimer = useTimer;
  state.quiz.questions = generateQuizQuestions(selectedSteps, totalQuestions);
  state.quiz.totalQuestions = state.quiz.questions.length;
  state.quiz.currentQuestionIdx = 0;
  state.quiz.score = 0;
  state.quiz.combo = 0;
  state.quiz.maxCombo = 0;
  state.quiz.correctCount = 0;

  // Show Gameplay Panel
  quizSetupCard.classList.add('hidden');
  quizGameplayCard.classList.remove('hidden');
  quizResultCard.classList.add('hidden');

  setMascotPhrase('idle', "준비됐지? 신나게 출발해보자! 🚀");
  presentQuestion();
});

// Generate Quiz Questions
function generateQuizQuestions(steps, count) {
  const pool = [];
  
  // Multiply steps (e.g. 2 to 9) by multipliers (1 to 9)
  steps.forEach(a => {
    for (let b = 1; b <= 9; b++) {
      pool.push({ a, b, answer: a * b });
    }
  });

  // Shuffle pool using Fisher-Yates
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  // If pool size is less than count, we can repeat questions
  const result = [];
  while (result.length < count) {
    // Shuffle pool again if we need to repeat to avoid sequential repeats
    const shuffleClone = [...pool].sort(() => 0.5 - Math.random());
    result.push(...shuffleClone);
  }

  return result.slice(0, count);
}

// Present active question
function presentQuestion() {
  if (state.quiz.currentQuestionIdx >= state.quiz.totalQuestions) {
    finishQuiz();
    return;
  }

  state.quiz.canAnswer = true;
  const qIdx = state.quiz.currentQuestionIdx;
  const q = state.quiz.questions[qIdx];
  
  // Update header tracker
  document.getElementById('current-question-idx').innerText = qIdx + 1;
  document.getElementById('total-questions-count').innerText = state.quiz.totalQuestions;
  document.getElementById('current-score').innerText = state.quiz.score;

  // Display question
  const questionText = document.getElementById('question-text');
  questionText.innerText = `${q.a} × ${q.b} = ?`;
  questionText.className = "question-text"; // Reset animation classes

  // Render Answers (Choice grid or typing wrapper)
  const answersContainer = document.getElementById('answers-container');
  answersContainer.innerHTML = '';

  if (state.quiz.type === 'choice') {
    // Generate choice buttons (1 correct + 3 incorrect)
    const choices = generateChoices(q.answer);
    
    const choiceGrid = document.createElement('div');
    choiceGrid.className = 'choices-grid';
    
    choices.forEach(val => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn';
      btn.innerText = val;
      btn.addEventListener('click', () => submitAnswer(val, btn));
      choiceGrid.appendChild(btn);
    });
    
    answersContainer.appendChild(choiceGrid);
  } else {
    // Generate text input
    const typingWrapper = document.createElement('div');
    typingWrapper.className = 'typing-input-wrapper';
    
    const input = document.createElement('input');
    input.type = 'number';
    input.className = 'answer-input';
    input.placeholder = '?';
    input.autofocus = true;
    
    const submitBtn = document.createElement('button');
    submitBtn.className = 'answer-submit-btn';
    submitBtn.innerText = '입력! ✏️';

    // Submit triggers
    const triggerSubmit = () => {
      if (input.value.trim() === '') return;
      submitAnswer(parseInt(input.value), input);
    };

    submitBtn.addEventListener('click', triggerSubmit);
    input.addEventListener('keyup', (e) => {
      if (e.key === 'Enter') triggerSubmit();
    });

    typingWrapper.appendChild(input);
    typingWrapper.appendChild(submitBtn);
    answersContainer.appendChild(typingWrapper);

    // Focus input field
    setTimeout(() => input.focus(), 50);
  }

  // Timer configuration
  resetTimer();
  if (state.quiz.useTimer) {
    startTimer();
  } else {
    document.getElementById('timer-bar').style.width = '100%';
  }
}

// Generate Choices
function generateChoices(correctAnswer) {
  const choices = new Set();
  choices.add(correctAnswer);
  
  // Build a pool of logical dummy answers
  const potentialDummies = [
    correctAnswer + 2,
    correctAnswer - 2,
    correctAnswer + 5,
    correctAnswer - 5,
    correctAnswer + 10,
    correctAnswer - 10,
    correctAnswer + 1 // nearby
  ];
  
  // Include some random table values too
  while (potentialDummies.length < 15) {
    const randomVal = Math.floor(Math.random() * 8 + 2) * Math.floor(Math.random() * 9 + 1);
    potentialDummies.push(randomVal);
  }

  // Shuffle dummies and extract values until we have 4 options
  const shuffledDummies = potentialDummies
    .filter(val => val > 0 && val !== correctAnswer)
    .sort(() => 0.5 - Math.random());
    
  for (const dummy of shuffledDummies) {
    choices.add(dummy);
    if (choices.size === 4) break;
  }

  // Convert Set back to Array and shuffle
  return Array.from(choices).sort(() => 0.5 - Math.random());
}

// Timer management
function resetTimer() {
  clearInterval(state.quiz.timerInterval);
  const bar = document.getElementById('timer-bar');
  bar.style.width = '100%';
  bar.style.backgroundColor = 'var(--timer-color)';
}

function startTimer() {
  const duration = 10; // 10 seconds
  let timeLeft = duration;
  const bar = document.getElementById('timer-bar');
  
  state.quiz.timerInterval = setInterval(() => {
    timeLeft -= 0.1;
    const percent = Math.max(0, (timeLeft / duration) * 100);
    bar.style.width = `${percent}%`;
    
    // Change timer color as warning
    if (percent < 30) {
      bar.style.backgroundColor = '#FF4757'; // warning red
    }
    
    if (timeLeft <= 0) {
      clearInterval(state.quiz.timerInterval);
      handleTimeout();
    }
  }, 100);
}

// Handle timer expiration
function handleTimeout() {
  if (!state.quiz.canAnswer) return;
  state.quiz.canAnswer = false;

  sound.playIncorrect();
  setMascotPhrase('incorrect', "앗! 시간이 다 지나갔어! ⏱️ 다음 번엔 더 빠르게 해보자!");
  animateMascot('incorrect');
  
  // Highlight question incorrect animation
  document.getElementById('question-text').classList.add('incorrect-shake');

  state.quiz.combo = 0;
  hideComboBanner();

  // If choice mode, highlight correct answer if possible
  revealCorrectAnswer(null);

  setTimeout(nextQuestion, 1800);
}

// Submit Answer
function submitAnswer(userVal, element) {
  if (!state.quiz.canAnswer) return;
  state.quiz.canAnswer = false;
  clearInterval(state.quiz.timerInterval);

  const q = state.quiz.questions[state.quiz.currentQuestionIdx];
  const isCorrect = userVal === q.answer;

  if (isCorrect) {
    sound.playCorrect();
    state.quiz.correctCount++;
    state.quiz.combo++;
    if (state.quiz.combo > state.quiz.maxCombo) {
      state.quiz.maxCombo = state.quiz.combo;
    }
    
    // Calculate Score: base 10 + combo bonus
    const comboBonus = Math.floor(state.quiz.combo / 2) * 2;
    state.quiz.score += (10 + comboBonus);

    // mascot phrase
    const correctPhrase = getMascotReaction('correct');
    setMascotPhrase('correct', correctPhrase);
    animateMascot('correct');
    
    // Confetti burst on element (or screen center)
    const rect = element.getBoundingClientRect();
    triggerConfetti(rect.left + rect.width / 2, rect.top + rect.height / 2, 25);

    // Apply visual feedback
    if (state.quiz.type === 'choice') {
      element.style.backgroundColor = 'var(--accent)';
      element.style.color = 'white';
      element.style.borderColor = '#04B184';
    }

    // Show combo banner
    if (state.quiz.combo >= 2) {
      showComboBanner();
    }
    
  } else {
    sound.playIncorrect();
    state.quiz.combo = 0;
    hideComboBanner();
    
    const incorrectPhrase = getMascotReaction('incorrect');
    setMascotPhrase('incorrect', incorrectPhrase);
    animateMascot('incorrect');

    document.getElementById('question-text').classList.add('incorrect-shake');

    // Visual feedback
    if (state.quiz.type === 'choice') {
      element.style.backgroundColor = '#FF4757';
      element.style.color = 'white';
      element.style.borderColor = '#E84118';
      element.classList.add('incorrect-shake');
    }
    
    revealCorrectAnswer(element);
  }

  // Wait before showing next question
  setTimeout(nextQuestion, 1600);
}

// Reveal correct answer on choices
function revealCorrectAnswer(selectedElement) {
  if (state.quiz.type === 'choice') {
    const q = state.quiz.questions[state.quiz.currentQuestionIdx];
    const buttons = document.querySelectorAll('.choice-btn');
    buttons.forEach(btn => {
      if (parseInt(btn.innerText) === q.answer) {
        btn.style.backgroundColor = '#06D6A0';
        btn.style.color = 'white';
        btn.style.borderColor = '#04B184';
        btn.style.transform = 'scale(1.05)';
      }
    });
  }
}

function showComboBanner() {
  const banner = document.getElementById('combo-banner');
  const count = document.getElementById('combo-count');
  count.innerText = state.quiz.combo;
  banner.classList.remove('hidden');
  
  if (state.quiz.combo % 5 === 0) {
    setMascotPhrase('combo', getMascotReaction('combo'));
  }
}

function hideComboBanner() {
  document.getElementById('combo-banner').classList.add('hidden');
}

// Mascot Expressions Helper
function getMascotReaction(type) {
  const phrases = MASCOT_PHRASES[type];
  const idx = Math.floor(Math.random() * phrases.length);
  return phrases[idx];
}

function setMascotPhrase(type, phrase) {
  const bubble = document.getElementById('mascot-speech');
  bubble.innerText = phrase;
}

function animateMascot(animation) {
  const mascot = document.getElementById('mascot-emoji');
  mascot.className = 'mascot-emoji'; // Clear class
  
  // Force reflow
  void mascot.offsetWidth;
  
  if (animation === 'correct') {
    mascot.classList.add('animate-correct');
    mascot.innerText = '🐰';
  } else if (animation === 'incorrect') {
    mascot.classList.add('animate-incorrect');
    mascot.innerText = '😭';
  }
  
  // Set back to idle float after some time
  setTimeout(() => {
    mascot.className = 'mascot-emoji animate-idle';
    mascot.innerText = '🐰';
  }, 1000);
}

// Next question
function nextQuestion() {
  state.quiz.currentQuestionIdx++;
  presentQuestion();
}

// Terminate/Quit Quiz
quitQuizBtn.addEventListener('click', () => {
  sound.playClick();
  if (confirm('정말로 도전을 그만둘 건가요? 😢 기록이 사라져요!')) {
    clearInterval(state.quiz.timerInterval);
    state.quiz.isPlaying = false;
    
    quizSetupCard.classList.remove('hidden');
    quizGameplayCard.classList.add('hidden');
    quizResultCard.classList.add('hidden');
  }
});

// Finish Quiz session
function finishQuiz() {
  clearInterval(state.quiz.timerInterval);
  state.quiz.isPlaying = false;

  quizGameplayCard.classList.add('hidden');
  quizResultCard.classList.remove('hidden');

  // Trigger grand confetti
  sound.playFanfare();
  triggerConfetti(window.innerWidth / 2, window.innerHeight * 0.4, 150);
  
  // Stats Display
  const finalScore = state.quiz.score;
  const correctCount = state.quiz.correctCount;
  const totalQ = state.quiz.totalQuestions;
  const maxCombo = state.quiz.maxCombo;

  document.getElementById('result-score').innerText = `${finalScore}점`;
  document.getElementById('result-correct-count').innerText = `${correctCount} / ${totalQ}`;
  document.getElementById('result-max-combo').innerText = `${maxCombo} Combo`;

  // Dynamic feedback titles
  const resultTitle = document.getElementById('result-title');
  const resultSubtitle = document.getElementById('result-subtitle');
  const resultEmoji = document.getElementById('result-emoji');

  const accuracy = correctCount / totalQ;
  if (accuracy === 1) {
    resultEmoji.innerText = '👑';
    resultTitle.innerText = '완벽해! 만점이다! 🎉';
    resultSubtitle.innerText = '너는 진짜 우주 최고의 구구단 신이야! 최고최고!';
  } else if (accuracy >= 0.8) {
    resultEmoji.innerText = '🌟';
    resultTitle.innerText = '우와! 훌륭해요! 🦁';
    resultSubtitle.innerText = '거의 다 맞췄어! 엄청난 실력인걸?';
  } else if (accuracy >= 0.5) {
    resultEmoji.innerText = '👍';
    resultTitle.innerText = '대단해요! 참 잘했어요! 😊';
    resultSubtitle.innerText = '조금만 더 복습하면 백점도 문제없겠어!';
  } else {
    resultEmoji.innerText = '💪';
    resultTitle.innerText = '수고했어! 힘내자! 🔥';
    resultSubtitle.innerText = '공부방에서 더 연습하고 다시 도전해보자!';
  }

  // Evaluate Sticker achievements
  const sessionData = {
    score: finalScore,
    correctCount: correctCount,
    totalQuestions: totalQ,
    maxCombo: maxCombo,
    theme: state.theme,
    type: state.quiz.type,
    useTimer: state.quiz.useTimer,
    selectedSteps: state.quiz.selectedSteps
  };
  
  const unlocked = evaluateStickers(sessionData);
  const awardArea = document.getElementById('sticker-award-area');
  
  if (unlocked.length > 0) {
    awardArea.classList.remove('hidden');
    // Display the first newly unlocked sticker in popup
    const firstNew = unlocked[0];
    document.getElementById('awarded-sticker-icon').innerText = firstNew.icon;
    document.getElementById('awarded-sticker-name').innerText = firstNew.name;
    
    // If multiple, alert gently
    if (unlocked.length > 1) {
      document.querySelector('.award-guide').innerText = `총 ${unlocked.length}개의 새로운 스티커를 획득했어요!`;
    } else {
      document.querySelector('.award-guide').innerText = `스티커가 칭찬 스티커판에 추가되었어요!`;
    }
  } else {
    awardArea.classList.add('hidden');
  }
}

// Reset/Retry Actions on Result View
retryQuizBtn.addEventListener('click', () => {
  sound.playClick();
  quizSetupCard.classList.remove('hidden');
  quizResultCard.classList.add('hidden');
});

goToStickersBtn.addEventListener('click', () => {
  sound.playClick();
  // Trigger Tab switch programmatically to Sticker Board
  const stickersTab = document.querySelector('[data-target="sticker-section"]');
  stickersTab.click();
  
  quizSetupCard.classList.remove('hidden');
  quizResultCard.classList.add('hidden');
});

// --- STICKER BOARD LOGIC ---
const stickerGrid = document.getElementById('sticker-grid');
const collectedCountEl = document.getElementById('collected-stickers-count');
const totalCountEl = document.getElementById('total-stickers-count');
const resetStickersBtn = document.getElementById('reset-stickers-btn');

function renderStickerGrid() {
  stickerGrid.innerHTML = '';
  let unlockedCount = 0;
  
  STICKER_DEFS.forEach(def => {
    const stickerState = state.stickers.find(s => s.id === def.id);
    const isUnlocked = stickerState ? stickerState.unlocked : false;
    
    const slot = document.createElement('div');
    slot.className = `sticker-slot ${isUnlocked ? 'unlocked' : 'locked'}`;
    
    if (isUnlocked) {
      unlockedCount++;
      slot.innerHTML = `
        <div class="sticker-icon">${def.icon}</div>
        <div class="sticker-name">${def.name}</div>
        <div class="sticker-hint">획득 완료! 🎉</div>
      `;
      // Click sticker triggers simple confetti!
      slot.addEventListener('click', () => {
        sound.playClick();
        const rect = slot.getBoundingClientRect();
        triggerConfetti(rect.left + rect.width / 2, rect.top + rect.height / 2, 20);
      });
    } else {
      slot.innerHTML = `
        <div class="sticker-icon">❓</div>
        <div class="sticker-name">???</div>
        <div class="sticker-hint">${def.hint}</div>
      `;
    }
    
    stickerGrid.appendChild(slot);
  });

  collectedCountEl.innerText = unlockedCount;
  totalCountEl.innerText = STICKER_DEFS.length;
}

resetStickersBtn.addEventListener('click', () => {
  sound.playClick();
  if (confirm('정말로 모은 스티커를 모두 지우고 초기화할 건가요? 😢')) {
    initializeStickers();
    renderStickerGrid();
    alert('스티커판이 다시 빈칸으로 초기화되었습니다! 처음부터 다시 모아보아요! 💪');
  }
});

// --- 7. APP INITIALIZATION ---
window.addEventListener('DOMContentLoaded', () => {
  loadStickers();
  renderStudyCards(2); // Render 2dan by default
  renderStickerGrid(); // Prepare sticker list
  
  // Set theme class correctly initially
  document.documentElement.setAttribute('data-theme', state.theme);
});
