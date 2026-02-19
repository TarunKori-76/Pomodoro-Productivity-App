const timeEl = document.getElementById("time");
const statusEl = document.getElementById("status");
const sessionText = document.getElementById("sessionText");

const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resetBtn = document.getElementById("resetBtn");

const focusInput = document.getElementById("focusInput");
const breakInput = document.getElementById("breakInput");
const longInput = document.getElementById("longInput");
const saveBtn = document.getElementById("saveBtn");

const modeBtns = document.querySelectorAll(".mode-btn");

const autoNext = document.getElementById("autoNext");
const soundToggle = document.getElementById("soundToggle");
const notifyBtn = document.getElementById("notifyBtn");

const progressCircle = document.querySelector(".progress");
const radius = progressCircle.r.baseVal.value;
const circumference = 2 * Math.PI * radius;

progressCircle.style.strokeDasharray = circumference;
progressCircle.style.strokeDashoffset = circumference;

// -----------------------------
// LocalStorage
// -----------------------------
let settings = JSON.parse(localStorage.getItem("pomodoroSettings")) || {
  focus: 25,
  break: 5,
  long: 15,
  autoNext: true,
  sound: true
};

autoNext.checked = settings.autoNext;
soundToggle.checked = settings.sound;

// -----------------------------
// Timer state
// -----------------------------
let timer = null;
let isRunning = false;

let mode = "focus"; // focus | break | long
let totalSeconds = settings.focus * 60;
let remainingSeconds = totalSeconds;

// Pomodoro sessions
let pomodoroCount = Number(localStorage.getItem("pomodoroCount")) || 0;

// -----------------------------
// Helpers
// -----------------------------
function saveSettings() {
  localStorage.setItem("pomodoroSettings", JSON.stringify(settings));
}

function savePomodoroCount() {
  localStorage.setItem("pomodoroCount", String(pomodoroCount));
}

function formatTime(seconds) {
  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;
  return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function updateSessionText() {
  const display = Math.min(pomodoroCount + 1, 4);
  sessionText.textContent = `Pomodoro ${display} / 4`;
}

function updateProgress() {
  const progress = remainingSeconds / totalSeconds;
  progressCircle.style.strokeDashoffset = circumference * (1 - progress);

  if (mode === "focus") progressCircle.style.stroke = "#ff2cdf";
  if (mode === "break") progressCircle.style.stroke = "#00f7ff";
  if (mode === "long") progressCircle.style.stroke = "#00ff87";
}

function updateUI() {
  timeEl.textContent = formatTime(remainingSeconds);
  updateProgress();
  updateSessionText();
}

function stopTimer() {
  clearInterval(timer);
  isRunning = false;
}

function showStatus(text) {
  statusEl.textContent = text;
}

// -----------------------------
// Notifications
// -----------------------------
async function enableNotifications() {
  if (!("Notification" in window)) {
    alert("Your browser does not support notifications.");
    return;
  }

  const permission = await Notification.requestPermission();

  if (permission === "granted") {
    notifyBtn.textContent = "Notifications Enabled ✅";
    notifyBtn.disabled = true;
  } else {
    alert("Notification permission denied.");
  }
}

function sendNotification(title, body) {
  if (!("Notification" in window)) return;
  if (Notification.permission !== "granted") return;

  new Notification(title, { body });
}

// -----------------------------
// Sound
// -----------------------------
function playSound() {
  if (!settings.sound) return;

  const audio = new Audio(
    "https://www.soundjay.com/buttons/sounds/button-09.mp3"
  );
  audio.play();
}

// -----------------------------
// Mode logic
// -----------------------------
function setMode(newMode) {
  mode = newMode;
  stopTimer();

  if (mode === "focus") {
    totalSeconds = settings.focus * 60;
    showStatus("Focus Mode 💪");
  } else if (mode === "break") {
    totalSeconds = settings.break * 60;
    showStatus("Break Mode 😌");
  } else {
    totalSeconds = settings.long * 60;
    showStatus("Long Break 🧘");
  }

  remainingSeconds = totalSeconds;

  modeBtns.forEach((btn) => btn.classList.remove("active"));
  document.querySelector(`[data-mode="${mode}"]`).classList.add("active");

  updateUI();
}

function getNextModeAfterFinish() {
  // If focus finished, increase pomodoro count
  if (mode === "focus") {
    pomodoroCount++;
    savePomodoroCount();

    // After 4 focus sessions -> long break
    if (pomodoroCount % 4 === 0) return "long";
    return "break";
  }

  // If break finished -> focus
  return "focus";
}

// -----------------------------
// Timer controls
// -----------------------------
function startTimer() {
  if (isRunning) return;

  isRunning = true;

  timer = setInterval(() => {
    remainingSeconds--;

    if (remainingSeconds <= 0) {
      remainingSeconds = 0;
      updateUI();
      stopTimer();
      playSound();

      // Notifications
      if (mode === "focus") {
        sendNotification("Focus Done ✅", "Time for a break!");
      } else {
        sendNotification("Break Done 🔥", "Back to focus mode!");
      }

      const nextMode = getNextModeAfterFinish();
      setMode(nextMode);

      // Auto start next
      if (settings.autoNext) {
        setTimeout(() => startTimer(), 800);
      }

      return;
    }

    updateUI();
  }, 1000);
}

function resetTimer() {
  stopTimer();
  remainingSeconds = totalSeconds;
  updateUI();
}

// -----------------------------
// Save custom time
// -----------------------------
function applyCustomTime() {
  const focusVal = Number(focusInput.value);
  const breakVal = Number(breakInput.value);
  const longVal = Number(longInput.value);

  if (focusVal < 1 || breakVal < 1 || longVal < 1) {
    alert("Please enter valid minutes (min 1)");
    return;
  }

  settings.focus = focusVal;
  settings.break = breakVal;
  settings.long = longVal;

  saveSettings();

  focusInput.value = "";
  breakInput.value = "";
  longInput.value = "";

  setMode(mode);
  alert("Settings saved ✅");
}

// -----------------------------
// Events
// -----------------------------
startBtn.addEventListener("click", startTimer);
pauseBtn.addEventListener("click", stopTimer);
resetBtn.addEventListener("click", resetTimer);

saveBtn.addEventListener("click", applyCustomTime);

modeBtns.forEach((btn) => {
  btn.addEventListener("click", () => setMode(btn.dataset.mode));
});

autoNext.addEventListener("change", () => {
  settings.autoNext = autoNext.checked;
  saveSettings();
});

soundToggle.addEventListener("change", () => {
  settings.sound = soundToggle.checked;
  saveSettings();
});

notifyBtn.addEventListener("click", enableNotifications);

// -----------------------------
// Start
// -----------------------------
setMode("focus");
updateUI();
