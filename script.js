const WISHES = [
  "Wishing you a season wrapped in red ribbons, warm cocoa, and endless love!",
  "Merry Christmas & Happy New Year — sending you a sky full of red hearts & warm hugs!",
  "May your days be cozy, your heart be full, and the year ahead be extra sweet!",
  "Every falling heart brings a little wish for your happiness, peace, and smiles!",
  "Bundle up in warmth & love — magical holiday moments are just around the corner!",
  "Here's to twinkling lights, sweet treats, and a bright new year filled with joy!"
];

const HEART_MODES = [
  { label: "Hearts: Lots", count: 75, speedScale: 1, wind: 0.28 },
  { label: "Hearts: Shower", count: 145, speedScale: 1.45, wind: 0.65 },
  { label: "Hearts: Gentle", count: 36, speedScale: 0.72, wind: 0.14 }
];

const HEART_COLORS = [
  "#e62e50",
  "#ff476c",
  "#d91b42",
  "#ff6b88",
  "#c91438"
];

function pad2(value) {
  return String(Math.max(0, Math.floor(value))).padStart(2, "0");
}

function getHolidayStatus(now = new Date()) {
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();

  const isChristmasDay = month === 11 && day === 25;
  const isNewYearDay = month === 0 && day === 1;

  let xmasYear = year;
  if (month === 11 && day > 25) {
    xmasYear = year + 1;
  }
  const nextXmas = new Date(xmasYear, 11, 25, 0, 0, 0, 0);

  const nyYear = isNewYearDay ? year : year + 1;
  const nextNewYear = new Date(nyYear, 0, 1, 0, 0, 0, 0);

  const todayMidnight = new Date(year, month, day, 0, 0, 0, 0);
  const msPerDay = 24 * 60 * 60 * 1000;

  const computeCountdown = (targetDate, isToday) => {
    if (isToday) {
      return {
        isToday: true,
        calendarDays: 0,
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0,
        targetYear: targetDate.getFullYear()
      };
    }

    const targetMidnight = new Date(
      targetDate.getFullYear(),
      targetDate.getMonth(),
      targetDate.getDate(),
      0,
      0,
      0,
      0
    );
    const calendarDays = Math.round((targetMidnight - todayMidnight) / msPerDay);
    const diffMs = Math.max(0, targetDate - now);
    const totalSeconds = Math.floor(diffMs / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return {
      isToday: false,
      calendarDays,
      days,
      hours,
      minutes,
      seconds,
      targetYear: targetDate.getFullYear()
    };
  };

  return {
    isChristmasDay,
    isNewYearDay,
    christmas: computeCountdown(nextXmas, isChristmasDay),
    newYear: computeCountdown(nextNewYear, isNewYearDay)
  };
}

function formatDaysWord(days) {
  return days === 1 ? "day to go!" : "days to go!";
}

function drawHeart(ctx, x, y, size, rotation, color, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;

  const s = size;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(-s * 0.05, -s * 0.15, -s * 0.7, -s * 0.15, -s * 0.7, s * 0.28);
  ctx.bezierCurveTo(-s * 0.7, s * 0.65, -s * 0.15, s * 0.92, 0, s * 1.12);
  ctx.bezierCurveTo(s * 0.15, s * 0.92, s * 0.7, s * 0.65, s * 0.7, s * 0.28);
  ctx.bezierCurveTo(s * 0.7, -s * 0.15, s * 0.05, -s * 0.15, 0, s * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function initDomApp() {
  const canvas = document.getElementById("hearts-canvas");
  const ctx = canvas.getContext("2d");

  // Faint decorative background hearts
  const bgHearts = document.getElementById("bg-hearts");
  for (let i = 0; i < 28; i += 1) {
    const h = document.createElement("span");
    h.className = "bg-heart";
    h.textContent = "♥";
    h.style.fontSize = `${Math.round(14 + Math.random() * 26)}px`;
    h.style.left = `${(Math.random() * 96).toFixed(2)}%`;
    h.style.top = `${(Math.random() * 82).toFixed(2)}%`;
    h.style.setProperty("--dur", `${(4 + Math.random() * 4).toFixed(2)}s`);
    h.style.setProperty("--delay", `${(Math.random() * 4).toFixed(2)}s`);
    bgHearts.appendChild(h);
  }

  // Red heart garland along top
  const garland = document.getElementById("heart-garland");
  const garlandCount = Math.max(14, Math.floor(window.innerWidth / 52));
  for (let i = 0; i < garlandCount; i += 1) {
    const item = document.createElement("span");
    item.className = "garland-heart";
    item.textContent = "❤";
    item.style.setProperty("--g-color", HEART_COLORS[i % HEART_COLORS.length]);
    item.style.setProperty("--g-dur", `${(2.2 + (i % 4) * 0.4).toFixed(2)}s`);
    item.style.setProperty("--g-delay", `${((i % 5) * 0.3).toFixed(2)}s`);
    garland.appendChild(item);
  }

  // Falling hearts + burst hearts particle engine
  let modeIndex = 0;
  let width = 0;
  let height = 0;
  let pointerWind = 0;
  const fallingHearts = [];
  const burstHearts = [];

  function createHeart(startRandomY = true) {
    const depth = Math.random();
    return {
      x: Math.random() * (width || window.innerWidth),
      y: startRandomY ? Math.random() * (height || window.innerHeight) : -24,
      size: 6 + depth * 11,
      speedY: 0.55 + depth * 1.45,
      swayAmp: 0.35 + depth * 0.85,
      swayFreq: 0.01 + Math.random() * 0.016,
      phase: Math.random() * Math.PI * 2,
      rotation: (Math.random() - 0.5) * 0.5,
      rotSpeed: (Math.random() - 0.5) * 0.014,
      color: HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)],
      opacity: 0.38 + depth * 0.54
    };
  }

  function syncHeartCount() {
    const targetCount = HEART_MODES[modeIndex].count;
    while (fallingHearts.length < targetCount) {
      fallingHearts.push(createHeart(true));
    }
    if (fallingHearts.length > targetCount) {
      fallingHearts.length = targetCount;
    }
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    syncHeartCount();
  }

  function spawnHeartBurst(x, y, count = 20) {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const speed = 1.6 + Math.random() * 3.4;
      burstHearts.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        size: 6 + Math.random() * 8,
        rotation: (Math.random() - 0.5) * 0.8,
        life: 1,
        decay: 0.016 + Math.random() * 0.012,
        color: HEART_COLORS[i % HEART_COLORS.length]
      });
    }
  }

  function animateHearts() {
    ctx.clearRect(0, 0, width, height);
    const mode = HEART_MODES[modeIndex];

    for (let i = 0; i < fallingHearts.length; i += 1) {
      const h = fallingHearts[i];
      h.phase += h.swayFreq;
      h.y += h.speedY * mode.speedScale;
      h.x += Math.sin(h.phase) * h.swayAmp + mode.wind + pointerWind;
      h.rotation += h.rotSpeed;

      if (h.y > height + 24) {
        h.y = -24;
        h.x = Math.random() * width;
      }
      if (h.x > width + 24) {
        h.x = -24;
      } else if (h.x < -24) {
        h.x = width + 24;
      }

      drawHeart(ctx, h.x, h.y, h.size, h.rotation, h.color, h.opacity);
    }

    for (let i = burstHearts.length - 1; i >= 0; i -= 1) {
      const b = burstHearts[i];
      b.x += b.vx;
      b.y += b.vy;
      b.vy += 0.045;
      b.life -= b.decay;

      if (b.life <= 0) {
        burstHearts.splice(i, 1);
        continue;
      }

      drawHeart(ctx, b.x, b.y, b.size, b.rotation, b.color, b.life);
    }

    pointerWind *= 0.96;
    requestAnimationFrame(animateHearts);
  }

  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("mousemove", (event) => {
    const centerOffset = (event.clientX / Math.max(1, width) - 0.5) * 1.2;
    pointerWind = centerOffset;
  });

  // Gentle heart burst if user clicks anywhere on background
  document.addEventListener("click", (event) => {
    if (event.target.closest("button") || event.target.closest("#mascot-wrap")) {
      return;
    }
    spawnHeartBurst(event.clientX, event.clientY, 10);
  });

  resizeCanvas();
  animateHearts();

  // Countdown UI updates
  const el = {
    seasonPill: document.getElementById("season-pill"),
    greetingTitle: document.getElementById("greeting-title"),
    greetingSubtitle: document.getElementById("greeting-subtitle"),
    xmasDateLabel: document.getElementById("xmas-date-label"),
    xmasDaysOnly: document.getElementById("xmas-days-only"),
    xmasDaysWord: document.getElementById("xmas-days-word"),
    xmasDays: document.getElementById("xmas-days"),
    xmasHours: document.getElementById("xmas-hours"),
    xmasMins: document.getElementById("xmas-mins"),
    xmasSecs: document.getElementById("xmas-secs"),
    xmasNote: document.getElementById("xmas-note"),
    nyDateLabel: document.getElementById("ny-date-label"),
    nyDaysOnly: document.getElementById("ny-days-only"),
    nyDaysWord: document.getElementById("ny-days-word"),
    nyDays: document.getElementById("ny-days"),
    nyHours: document.getElementById("ny-hours"),
    nyMins: document.getElementById("ny-mins"),
    nySecs: document.getElementById("ny-secs"),
    nyNote: document.getElementById("ny-note")
  };

  function updateCountdowns() {
    const now = new Date();
    const status = getHolidayStatus(now);
    const { christmas, newYear, isChristmasDay, isNewYearDay } = status;

    el.xmasDateLabel.textContent = `Dec 25, ${christmas.targetYear}`;
    el.nyDateLabel.textContent = `Jan 1, ${newYear.targetYear}`;

    if (isChristmasDay) {
      el.seasonPill.textContent = "❤️ Merry Christmas Day! ❤️";
      el.greetingTitle.textContent = "Merry Christmas & Happy New Year!";
      el.greetingSubtitle.textContent =
        "Sending you a million red hearts, cozy hugs, and sweet holiday joy today!";
      el.xmasDaysOnly.textContent = "Today!";
      el.xmasDaysWord.textContent = "Merry Christmas!";
      el.xmasNote.textContent = "So much love & holiday magic today!";
    } else if (isNewYearDay) {
      el.seasonPill.textContent = `❤️ Happy ${newYear.targetYear}! ❤️`;
      el.greetingTitle.textContent = `Happy New Year ${newYear.targetYear}!`;
      el.greetingSubtitle.textContent =
        "Wishing you a bright new year overflowing with love, laughter, and red hearts!";
    } else if (christmas.calendarDays === 1) {
      el.seasonPill.textContent = "❤️ Christmas Eve Magic ❤️";
      el.greetingTitle.textContent = "Merry Christmas & Happy New Year!";
      el.greetingSubtitle.textContent =
        "Just one more sleep until Christmas! Sending extra cozy hugs tonight.";
    } else {
      el.seasonPill.textContent = "❤️ Cozy Holiday Love ❤️";
      el.greetingTitle.textContent = "Merry Christmas & Happy New Year!";
      el.greetingSubtitle.textContent =
        "Sending lots of red hearts, warm hugs, and sweet holiday cheer as we count down the days together.";
    }

    if (!isChristmasDay) {
      el.xmasDaysOnly.textContent = String(christmas.calendarDays);
      el.xmasDaysWord.textContent = formatDaysWord(christmas.calendarDays);
      el.xmasNote.textContent =
        christmas.calendarDays <= 14
          ? "Warm hugs & twinkling trees are almost here!"
          : "Counting down the sleeps until Christmas love!";
    }

    el.xmasDays.textContent = pad2(christmas.days);
    el.xmasHours.textContent = pad2(christmas.hours);
    el.xmasMins.textContent = pad2(christmas.minutes);
    el.xmasSecs.textContent = pad2(christmas.seconds);

    if (isNewYearDay) {
      el.nyDaysOnly.textContent = "Today!";
      el.nyDaysWord.textContent = "Happy New Year!";
      el.nyNote.textContent = "Cheers to a lovely brand-new year!";
    } else {
      el.nyDaysOnly.textContent = String(newYear.calendarDays);
      el.nyDaysWord.textContent = formatDaysWord(newYear.calendarDays);
      el.nyNote.textContent =
        newYear.calendarDays === 1
          ? "New Year's Eve! Ready for midnight hugs?"
          : "Fresh starts & a whole year of love ahead!";
    }

    el.nyDays.textContent = pad2(newYear.days);
    el.nyHours.textContent = pad2(newYear.hours);
    el.nyMins.textContent = pad2(newYear.minutes);
    el.nySecs.textContent = pad2(newYear.seconds);
  }

  updateCountdowns();
  setInterval(updateCountdowns, 1000);

  // Heart intensity toggle
  const heartsToggle = document.getElementById("hearts-toggle");
  const heartsLabel = document.getElementById("hearts-label");
  heartsToggle.addEventListener("click", () => {
    modeIndex = (modeIndex + 1) % HEART_MODES.length;
    heartsLabel.textContent = HEART_MODES[modeIndex].label;
    syncHeartCount();
  });

  // Mascot boop & wish cycler
  const mascotWrap = document.getElementById("mascot-wrap");
  const wishBtn = document.getElementById("wish-btn");
  const wishQuote = document.getElementById("wish-quote");
  let wishIndex = 0;

  function cycleWish(originEl) {
    wishIndex = (wishIndex + 1) % WISHES.length;
    wishQuote.style.opacity = "0";
    setTimeout(() => {
      wishQuote.textContent = `“${WISHES[wishIndex]}”`;
      wishQuote.style.opacity = "1";
    }, 150);

    if (originEl) {
      const rect = originEl.getBoundingClientRect();
      spawnHeartBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 24);
    }
  }

  mascotWrap.addEventListener("click", () => {
    mascotWrap.classList.remove("boop");
    void mascotWrap.offsetWidth;
    mascotWrap.classList.add("boop");
    cycleWish(mascotWrap);
  });

  wishBtn.addEventListener("click", () => {
    cycleWish(wishBtn);
  });

  // Gentle synthesized music-box chime using Web Audio API
  const musicToggle = document.getElementById("music-toggle");
  const musicLabel = document.getElementById("music-label");
  let audioCtx = null;
  let chimeTimer = null;
  let isMusicPlaying = false;
  let noteStep = 0;

  const melody = [
    392.0, 523.25, 523.25, 587.33, 523.25, 493.88, 440.0, 440.0,
    440.0, 587.33, 587.33, 659.25, 587.33, 523.25, 493.88, 392.0,
    392.0, 659.25, 659.25, 698.46, 659.25, 587.33, 523.25, 440.0,
    392.0, 392.0, 440.0, 587.33, 493.88, 523.25, 0, 0
  ];

  function playMusicBoxNote(freq) {
    if (!audioCtx || freq <= 0) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.58);
  }

  function stopMusic() {
    isMusicPlaying = false;
    if (chimeTimer) {
      clearInterval(chimeTimer);
      chimeTimer = null;
    }
    musicLabel.textContent = "Chime: Off";
  }

  function startMusic() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      musicLabel.textContent = "Chime: N/A";
      return;
    }
    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    isMusicPlaying = true;
    musicLabel.textContent = "Chime: On";
    playMusicBoxNote(melody[noteStep % melody.length]);
    noteStep += 1;

    chimeTimer = setInterval(() => {
      playMusicBoxNote(melody[noteStep % melody.length]);
      noteStep += 1;
    }, 360);
  }

  musicToggle.addEventListener("click", () => {
    if (isMusicPlaying) {
      stopMusic();
    } else {
      startMusic();
    }
  });
}

if (typeof document !== "undefined") {
  initDomApp();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { getHolidayStatus, formatDaysWord, pad2 };
}
