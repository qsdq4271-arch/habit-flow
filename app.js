const STORAGE_KEY = "habit-flow-data-v1";

const habitForm = document.querySelector("#habitForm");
const habitNameInput = document.querySelector("#habitName");
const habitList = document.querySelector("#habitList");
const historyList = document.querySelector("#historyList");
const todayLabel = document.querySelector("#todayLabel");
const habitTemplate = document.querySelector("#habitCardTemplate");
const historyTemplate = document.querySelector("#historyCardTemplate");
const installButton = document.querySelector("#installButton");
const tabButtons = document.querySelectorAll(".tab-button");
const viewPanels = document.querySelectorAll(".view-panel");

const totalHabitsNode = document.querySelector("#totalHabits");
const completedTodayNode = document.querySelector("#completedToday");
const bestStreakNode = document.querySelector("#bestStreak");
const completionRateNode = document.querySelector("#completionRate");

let deferredInstallPrompt = null;
let state = loadState();

todayLabel.textContent = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  month: "short",
  day: "numeric",
}).format(new Date());

render();

tabButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setActiveTab(button.dataset.tabTarget);
  });
});

habitForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const name = habitNameInput.value.trim();
  if (!name) {
    return;
  }

  state.habits.unshift(createHabit(name));
  habitNameInput.value = "";
  persistAndRender();
});

installButton.addEventListener("click", async () => {
  if (!deferredInstallPrompt) {
    return;
  }

  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  installButton.classList.add("hidden");
});

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  installButton.classList.remove("hidden");
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js");
  });
}

function loadState() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      return seedState();
    }

    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed.habits)) {
      return seedState();
    }

    return parsed;
  } catch {
    return seedState();
  }
}

function seedState() {
  return {
    habits: [
      createHabit("Drink water"),
      createHabit("Read 10 pages"),
      createHabit("Walk for 20 minutes"),
    ],
  };
}

function createHabit(name) {
  return {
    id: createId(),
    name,
    createdAt: new Date().toISOString(),
    completions: [],
  };
}

function persistAndRender() {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  render();
}

function render() {
  renderHabits();
  renderHistory();
  renderStats();
}

function renderHabits() {
  habitList.innerHTML = "";

  if (state.habits.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "Add your first habit to start building momentum.";
    habitList.append(empty);
    return;
  }

  const todayKey = getDateKey(new Date());

  state.habits.forEach((habit) => {
    const fragment = habitTemplate.content.cloneNode(true);
    const card = fragment.querySelector(".habit-card");
    const title = fragment.querySelector(".habit-title");
    const meta = fragment.querySelector(".habit-meta");
    const toggleButton = fragment.querySelector(".toggle-button");
    const deleteButton = fragment.querySelector(".delete-button");
    const streakPill = fragment.querySelector(".streak-pill");
    const totalPill = fragment.querySelector(".total-pill");

    const completedToday = habit.completions.includes(todayKey);
    const streak = calculateCurrentStreak(habit.completions);

    title.textContent = habit.name;
    meta.textContent = completedToday ? "Checked off for today" : "Ready when you are";
    streakPill.textContent = `${streak} day streak`;
    totalPill.textContent = `${habit.completions.length} completions`;
    toggleButton.textContent = completedToday ? "Completed today" : "Mark complete";
    toggleButton.classList.toggle("is-complete", completedToday);

    toggleButton.addEventListener("click", () => {
      toggleCompletion(habit.id, todayKey);
    });

    deleteButton.addEventListener("click", () => {
      state.habits = state.habits.filter((entry) => entry.id !== habit.id);
      persistAndRender();
    });

    if (completedToday) {
      card.dataset.complete = "true";
    }

    habitList.append(fragment);
  });
}

function renderStats() {
  const totalHabits = state.habits.length;
  const todayKey = getDateKey(new Date());
  const completedToday = state.habits.filter((habit) => habit.completions.includes(todayKey)).length;
  const bestStreak = state.habits.reduce((best, habit) => {
    return Math.max(best, calculateBestStreak(habit.completions));
  }, 0);
  const totalPossible = totalHabits * 7;
  const completionsLastWeek = state.habits.reduce((count, habit) => {
    return count + habit.completions.filter((entry) => daysAgo(entry) < 7).length;
  }, 0);
  const completionRate = totalPossible === 0 ? 0 : Math.round((completionsLastWeek / totalPossible) * 100);

  totalHabitsNode.textContent = String(totalHabits);
  completedTodayNode.textContent = String(completedToday);
  bestStreakNode.textContent = `${bestStreak} days`;
  completionRateNode.textContent = `${completionRate}%`;
}

function renderHistory() {
  historyList.innerHTML = "";

  if (state.habits.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "Your weekly history will show up here once you add a habit.";
    historyList.append(empty);
    return;
  }

  const recentDays = getRecentDays(7);

  state.habits.forEach((habit) => {
    const fragment = historyTemplate.content.cloneNode(true);
    const title = fragment.querySelector(".habit-title");
    const meta = fragment.querySelector(".habit-meta");
    const streakPill = fragment.querySelector(".streak-pill");
    const historyGrid = fragment.querySelector(".history-grid");

    title.textContent = habit.name;
    meta.textContent = "Last 7 days";
    streakPill.textContent = `${calculateCurrentStreak(habit.completions)} day streak`;

    recentDays.forEach((entry) => {
      const dayCell = document.createElement("div");
      const isComplete = habit.completions.includes(entry.key);

      dayCell.className = "history-day";
      if (isComplete) {
        dayCell.classList.add("is-complete");
      }

      dayCell.innerHTML = `
        <span class="history-day-label">${entry.label}</span>
        <strong class="history-day-number">${entry.dayNumber}</strong>
        <span class="history-day-status">${isComplete ? "Done" : "Missed"}</span>
      `;

      historyGrid.append(dayCell);
    });

    historyList.append(fragment);
  });
}

function toggleCompletion(habitId, todayKey) {
  state.habits = state.habits.map((habit) => {
    if (habit.id !== habitId) {
      return habit;
    }

    const alreadyDone = habit.completions.includes(todayKey);
    return {
      ...habit,
      completions: alreadyDone
        ? habit.completions.filter((entry) => entry !== todayKey)
        : [...habit.completions, todayKey].sort(),
    };
  });

  persistAndRender();
}

function calculateCurrentStreak(completions) {
  if (completions.length === 0) {
    return 0;
  }

  const completionSet = new Set(completions);
  let streak = 0;
  let cursor = new Date();

  while (completionSet.has(getDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

function calculateBestStreak(completions) {
  if (completions.length === 0) {
    return 0;
  }

  let best = 1;
  let current = 1;

  for (let index = 1; index < completions.length; index += 1) {
    const distance = dayNumber(completions[index]) - dayNumber(completions[index - 1]);

    if (distance === 1) {
      current += 1;
      best = Math.max(best, current);
    } else if (distance > 1) {
      current = 1;
    }
  }

  return best;
}

function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function daysAgo(dateString) {
  return dayNumber(getDateKey(new Date())) - dayNumber(dateString);
}

function dayNumber(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
}

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }

  return `habit-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getRecentDays(count) {
  return Array.from({ length: count }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (count - 1 - index));

    return {
      key: getDateKey(date),
      label: new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(date),
      dayNumber: new Intl.DateTimeFormat(undefined, { day: "numeric" }).format(date),
    };
  });
}

function setActiveTab(targetId) {
  tabButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.tabTarget === targetId);
  });

  viewPanels.forEach((panel) => {
    panel.classList.toggle("is-active", panel.id === targetId);
  });
}
