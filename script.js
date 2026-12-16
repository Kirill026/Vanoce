const categoryDefinitions = [
  {
    id: "color",
    title: "Barva",
    options: [
      { value: "red", label: "Červená", icon: "", color: "#cf3f4c" },
      { value: "green", label: "Zelená", icon: "", color: "#2f8065" },
      { value: "blue", label: "Modrá", icon: "", color: "#4d79a6" },
      { value: "gold", label: "Zlatá", icon: "", color: "#d7ad45" }
    ]
  },
  {
    id: "shape",
    title: "Tvar",
    options: [
      { value: "square", label: "Čtverec", icon: "■" },
      { value: "tall", label: "Vysoký", icon: "▰" },
      { value: "round", label: "Kulatý", icon: "●" },
      { value: "flat", label: "Plochý", icon: "▬" }
    ]
  },
  {
    id: "ribbon",
    title: "Barva pásky",
    options: [
      { value: "red", label: "Červená", icon: "", color: "#cf3f4c" },
      { value: "green", label: "Zelená", icon: "", color: "#2f8065" },
      { value: "blue", label: "Modrá", icon: "", color: "#4d79a6" },
      { value: "gold", label: "Zlatá", icon: "", color: "#d7ad45" }
    ]
  },
  {
    id: "pattern",
    title: "Vzoreček",
    options: [
      { value: "plain", label: "Bez vzoru", icon: "○" },
      { value: "polka", label: "Puntíky", icon: "⠿" },
      { value: "stripes", label: "Proužky", icon: "≋" },
      { value: "stars", label: "Hvězdy", icon: "✦" }
    ]
  }
];

const rounds = [
  { color: "red", shape: "square", ribbon: "gold", pattern: "stars", name: "Hvězdný dárek" },
  { color: "green", shape: "tall", ribbon: "red", pattern: "plain", name: "Zelený dárek" },
  { color: "blue", shape: "round", ribbon: "gold", pattern: "polka", name: "Puntíkový dárek" },
  { color: "gold", shape: "flat", ribbon: "red", pattern: "stripes", name: "Zlatý proužek" },
  { color: "red", shape: "tall", ribbon: "green", pattern: "polka", name: "Červený trpaslík" },
  { color: "green", shape: "round", ribbon: "gold", pattern: "stars", name: "Lesní koule" },
  { color: "blue", shape: "square", ribbon: "red", pattern: "plain", name: "Modrá krabice" },
  { color: "gold", shape: "flat", ribbon: "blue", pattern: "stripes", name: "Zlatý balíček" }
];

let roundIndex = 0;
let score = 0;
let selections = {};
let startTime = 0;
let elapsedTime = 0;
let timerInterval = null;
let roundTimerInterval = null;
let roundTimeRemaining = 60000;
let timePenalty = 0;
let isPaused = false;
let pauseStartedAt = 0;

const elements = {
  categories: document.getElementById("categories"),
  roundCount: document.getElementById("roundCount"),
  score: document.getElementById("score"),
  timer: document.getElementById("timer"),
  roundTimer: document.getElementById("roundTimer"),
  orderGift: document.getElementById("orderGift"),
  previewGift: document.getElementById("previewGift"),
  feedback: document.getElementById("feedback"),
  checkButton: document.getElementById("checkButton"),
  skipButton: document.getElementById("skipButton"),
  resetButton: document.getElementById("resetButton"),
  modal: document.getElementById("resultModal"),
  resultTitle: document.getElementById("resultTitle"),
  resultText: document.getElementById("resultText"),
  finalStats: document.getElementById("finalStats"),
  resultIcon: document.getElementById("resultIcon"),
  restartButton: document.getElementById("restartButton"),
  themeButton: document.getElementById("themeButton"),
  pauseButton: document.getElementById("pauseButton"),
  pauseModal: document.getElementById("pauseModal"),
  resumeButton: document.getElementById("resumeButton")
};

function renderCategories() {
  elements.categories.innerHTML = "";

  categoryDefinitions.forEach((category, categoryIndex) => {
    const categoryElement = document.createElement("section");
    categoryElement.className = "category";

    const heading = document.createElement("h3");
    heading.innerHTML = `<span class="category-number">${categoryIndex + 1}</span>${category.title}`;

    const optionsElement = document.createElement("div");
    optionsElement.className = "options";

    category.options.forEach((option) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "option";
      button.dataset.category = category.id;
      button.dataset.value = option.value;
      button.setAttribute("aria-pressed", "false");

      const iconStyle = category.id === "color" || category.id === "ribbon"
        ? `style="background:${option.color}"`
        : "";
      button.innerHTML = `
        <span class="option-icon" ${iconStyle}>${option.icon}</span>
        <span class="option-label">${option.label}</span>
      `;

      button.addEventListener("click", () => selectOption(category.id, option.value, button));
      optionsElement.appendChild(button);
    });

    categoryElement.appendChild(heading);
    categoryElement.appendChild(optionsElement);
    elements.categories.appendChild(categoryElement);
  });
}

function selectOption(categoryId, value, button) {
  selections[categoryId] = value;
  const categoryElement = button.closest(".category");

  categoryElement.querySelectorAll(".option").forEach((option) => {
    const selected = option === button;
    option.classList.toggle("selected", selected);
    option.setAttribute("aria-pressed", String(selected));
  });

  elements.feedback.textContent = "";
  elements.feedback.className = "feedback";
  updatePreview();
}

function labelFor(categoryId, value) {
  const category = categoryDefinitions.find((item) => item.id === categoryId);
  return category.options.find((option) => option.value === value)?.label || "";
}

function setupRound() {
  const round = rounds[roundIndex];
  selections = {};
  elements.roundCount.textContent = `${roundIndex + 1} / ${rounds.length}`;
  elements.score.textContent = score;
  startRoundTimer();
  updateOrderImage(round);
  updateCustomerStyle(roundIndex);
  elements.feedback.textContent = "";
  elements.feedback.className = "feedback";

  const customerArea = document.querySelector(".customer-area");
  customerArea.classList.remove("arriving");
  void customerArea.offsetWidth;
  customerArea.classList.add("arriving");

  document.querySelectorAll(".option").forEach((option) => {
    option.classList.remove("selected");
    option.setAttribute("aria-pressed", "false");
  });

  updatePreview();
}

function updateOrderImage(round) {
  const gift = elements.orderGift;
  gift.className = "preview-gift";

  const colors = giftColors();
  gift.style.backgroundColor = colors[round.color];
  gift.style.setProperty("--ribbon-color", colors[round.ribbon]);

  if (round.shape) gift.classList.add(round.shape);
  if (round.pattern) gift.classList.add(round.pattern);
}

function updatePreview() {
  const gift = elements.previewGift;
  gift.className = "preview-gift";

  const color = selections.color || "red";
  const ribbon = selections.ribbon || "gold";
  const colors = giftColors();
  gift.style.backgroundColor = colors[color];
  gift.style.setProperty("--ribbon-color", colors[ribbon]);

  if (selections.shape) gift.classList.add(selections.shape);
  if (selections.pattern) gift.classList.add(selections.pattern);
}

function getResultMessage(currentScore, maximumScore) {
  const ratio = maximumScore > 0 ? currentScore / maximumScore : 0;

  if (ratio === 1) {
    return "Santa je nadšený – všechny dárečky jsou perfektně zabalené!";
  }
  if (ratio >= 0.75) {
    return "Santa je velmi spokojený. Ještě jen pár drobných vylepšení!";
  }
  if (ratio >= 0.5) {
    return "Santa vidí pokrok, ale příště se musíš lépe soustředit.";
  }
  if (ratio >= 0.25) {
    return "Santa je trochu zklamaný, jak jsou dárečky tříděné.";
  }
  return "Santa je zklamaný – dárečky potřebují mnohem pečlivější třídění!";
}

function giftColors() {
  return {
    red: "#cf3f4c",
    green: "#2f8065",
    blue: "#4d79a6",
    gold: "#d7ad45"
  };
}

function updateCustomerStyle(index) {
  const customer = document.querySelector(".customer");
  const hat = customer.querySelector(".customer-hat");
  const head = customer.querySelector(".customer-head");
  const body = customer.querySelector(".customer-body");
  const styles = [
    { hat: "#cf3f4c", body: "#2f8065", skin: "#dba87e", hatShape: "80% 20% 20% 20%" },
    { hat: "#4d79a6", body: "#cf3f4c", skin: "#c98f69", hatShape: "50% 50% 20% 20%" },
    { hat: "#d7ad45", body: "#4d79a6", skin: "#e6b98f", hatShape: "20% 80% 20% 20%" },
    { hat: "#2f8065", body: "#d7ad45", skin: "#b97855", hatShape: "50% 50% 50% 15%" },
    { hat: "#744d83", body: "#b84b58", skin: "#f0c39f", hatShape: "35% 35% 15% 15%" },
    { hat: "#cb7047", body: "#557a55", skin: "#cf9a72", hatShape: "50% 15% 20% 20%" },
    { hat: "#7e98b8", body: "#8a5a43", skin: "#d6a27b", hatShape: "15% 15% 50% 50%" },
    { hat: "#b65f78", body: "#4f7f79", skin: "#edbc92", hatShape: "70% 30% 30% 30%" }
  ];
  const style = styles[index % styles.length];

  hat.style.backgroundColor = style.hat;
  hat.style.borderRadius = style.hatShape;
  head.style.backgroundColor = style.skin;
  body.style.backgroundColor = style.body;
}

function resetSelections() {
  selections = {};
  document.querySelectorAll(".option").forEach((option) => {
    option.classList.remove("selected");
    option.setAttribute("aria-pressed", "false");
  });
  elements.feedback.textContent = "";
  elements.feedback.className = "feedback";
  updatePreview();
}

function checkGift() {
  const missing = categoryDefinitions.filter((category) => !selections[category.id]);

  const round = rounds[roundIndex];
  const correctCategories = categoryDefinitions.filter((category) =>
    selections[category.id] === round[category.id]
  );
  const earnedPoints = correctCategories.length * 25;

  score += earnedPoints;
  elements.score.textContent = score;

  if (missing.length === 0 && correctCategories.length === categoryDefinitions.length) {
    elements.feedback.textContent = `Vše správně! +${earnedPoints} bodů`;
    elements.feedback.className = "feedback success";
  } else if (earnedPoints > 0) {
    elements.feedback.textContent = `Správně: ${correctCategories.length}/4 kategorií, +${earnedPoints} bodů`;
    elements.feedback.className = "feedback";
  } else {
    elements.feedback.textContent = "Žádná správná kategorie. +0 bodů";
    elements.feedback.className = "feedback";
  }

  advanceRound(500);
}

function skipRound() {
  addTimePenalty(roundTimeRemaining);
  advanceRound(0);
}

function advanceRound(delay) {
  stopRoundTimer();
  elements.checkButton.disabled = true;
  elements.skipButton.disabled = true;

  window.setTimeout(() => {
  roundIndex++;
    elements.checkButton.disabled = false;
    elements.skipButton.disabled = false;

    if (roundIndex < rounds.length) {
      setupRound();
    } else {
      showFinalResult();
    }
  }, delay);
}

function showFinalResult() {
  stopTimer();
  const maximumScore = rounds.length * categoryDefinitions.length * 25;
  const perfect = score === maximumScore;
  const bestScore = updateBestScore(score);
  const bestTime = updateBestTime(elapsedTime);

  elements.resultIcon.textContent = perfect ? "🏆" : "🎄";
  elements.resultTitle.textContent = perfect ? "Dokonalá dílna!" : "Dílna je hotová!";
  elements.resultText.textContent = getResultMessage(score, maximumScore);
  elements.finalStats.innerHTML = `
    <div><span>Skóre</span><strong>${score} b.</strong></div>
    <div><span>Čas</span><strong>${formatTime(elapsedTime)}</strong></div>
    <div><span>Nejlepší skóre</span><strong>${bestScore} b.</strong></div>
    <div><span>Nejlepší čas</span><strong>${formatTime(bestTime)}</strong></div>
  `;
  elements.modal.hidden = false;
  elements.restartButton.focus();
}

function restartGame() {
  isPaused = false;
  elements.pauseModal.hidden = true;
  roundIndex = 0;
  score = 0;
  elements.modal.hidden = true;
  elements.checkButton.disabled = false;
  elements.skipButton.disabled = false;
  startTimer();
  setupRound();
}

elements.checkButton.addEventListener("click", checkGift);
elements.skipButton.addEventListener("click", skipRound);
elements.resetButton.addEventListener("click", resetSelections);
elements.restartButton.addEventListener("click", restartGame);
elements.pauseButton.addEventListener("click", pauseGame);
elements.resumeButton.addEventListener("click", resumeGame);

function formatTime(milliseconds) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function startTimer() {
  window.clearInterval(timerInterval);
  elapsedTime = 0;
  timePenalty = 0;
  startTime = Date.now();
  elements.timer.textContent = "00:00";
  timerInterval = window.setInterval(() => {
    elapsedTime = Date.now() - startTime + timePenalty;
    elements.timer.textContent = formatTime(elapsedTime);
  }, 250);
}

function stopTimer() {
  window.clearInterval(timerInterval);
  timerInterval = null;
  elapsedTime = Date.now() - startTime + timePenalty;
  elements.timer.textContent = formatTime(elapsedTime);
}

function startRoundTimer(startingRemaining = 60000) {
  window.clearInterval(roundTimerInterval);
  roundTimeRemaining = Math.max(0, startingRemaining);
  elements.roundTimer.textContent = formatTime(roundTimeRemaining);

  const roundStart = Date.now() - (60000 - roundTimeRemaining);
  roundTimerInterval = window.setInterval(() => {
    roundTimeRemaining = 60000 - (Date.now() - roundStart);

    if (roundTimeRemaining <= 0) {
      roundTimeRemaining = 0;
      elements.roundTimer.textContent = "00:00";
      window.clearInterval(roundTimerInterval);
      roundTimerInterval = null;
      addTimePenalty(0);
      advanceRound(0);
      return;
    }

    elements.roundTimer.textContent = formatTime(roundTimeRemaining);
  }, 250);
}

function stopRoundTimer() {
  window.clearInterval(roundTimerInterval);
  roundTimerInterval = null;
  elements.roundTimer.textContent = "01:00";
}

function addTimePenalty(remainingTime) {
  timePenalty += Math.max(0, remainingTime);
  elapsedTime = Date.now() - startTime + timePenalty;
  elements.timer.textContent = formatTime(elapsedTime);
}

function pauseGame() {
  if (isPaused) return;

  isPaused = true;
  pauseStartedAt = Date.now();
  elapsedTime = Date.now() - startTime + timePenalty;
  window.clearInterval(timerInterval);
  window.clearInterval(roundTimerInterval);
  timerInterval = null;
  roundTimerInterval = null;

  elements.pauseModal.hidden = false;
  elements.checkButton.disabled = true;
  elements.skipButton.disabled = true;
  elements.resetButton.disabled = true;
  elements.resumeButton.focus();
}

function resumeGame() {
  if (!isPaused) return;

  const pausedDuration = Date.now() - pauseStartedAt;
  startTime += pausedDuration;
  isPaused = false;
  elements.pauseModal.hidden = true;
  elements.checkButton.disabled = false;
  elements.skipButton.disabled = false;
  elements.resetButton.disabled = false;

  timerInterval = window.setInterval(() => {
    elapsedTime = Date.now() - startTime + timePenalty;
    elements.timer.textContent = formatTime(elapsedTime);
  }, 250);

  startRoundTimer(roundTimeRemaining);
  elements.checkButton.focus();
}

function updateBestScore(currentScore) {
  const stored = Number(localStorage.getItem("vanoceBestScore") || 0);
  const best = Math.max(stored, currentScore);
  localStorage.setItem("vanoceBestScore", String(best));
  return best;
}

function updateBestTime(currentTime) {
  const stored = Number(localStorage.getItem("vanoceBestTime") || 0);
  const best = stored === 0 ? currentTime : Math.min(stored, currentTime);
  localStorage.setItem("vanoceBestTime", String(best));
  return best;
}

function applyTheme(theme) {
  const dark = theme === "dark";
  document.body.classList.toggle("dark-theme", dark);
  elements.themeButton.textContent = dark ? "☀️" : "🌙";
  elements.themeButton.setAttribute("aria-label", dark ? "Přepnout světlý motiv" : "Přepnout tmavý motiv");
  localStorage.setItem("vanoceTheme", theme);
}

elements.themeButton.addEventListener("click", () => {
  const nextTheme = document.body.classList.contains("dark-theme") ? "light" : "dark";
  applyTheme(nextTheme);
});

renderCategories();
setupRound();
startTimer();
applyTheme(localStorage.getItem("vanoceTheme") || "light");
