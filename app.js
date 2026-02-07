const activityGrid = document.getElementById("activity-grid");
const activityList = document.getElementById("activity-list");
const todayList = document.getElementById("today-list");
const todayInsight = document.getElementById("today-insight");
const currentActivity = document.getElementById("current-activity");
const currentTimer = document.getElementById("current-timer");
const toggleTimer = document.getElementById("toggle-timer");
const exportButton = document.getElementById("export-data");
const activityForm = document.getElementById("activity-form");

const STORAGE_KEYS = {
  activities: "daily-tracker-activities",
  entries: "daily-tracker-entries",
};

const defaultActivities = [
  { id: "sleep", name: "Sleep", emoji: "😴", color: "#2563eb" },
  { id: "work", name: "Work", emoji: "💻", color: "#16a34a" },
  { id: "meeting", name: "Meeting", emoji: "🗣️", color: "#f97316" },
  { id: "gym", name: "Gym", emoji: "🏃", color: "#0ea5e9" },
  { id: "travel", name: "Travel", emoji: "🚗", color: "#facc15" },
  { id: "family", name: "Family", emoji: "❤️", color: "#ec4899" },
  { id: "phone", name: "Phone", emoji: "📱", color: "#8b5cf6" },
];

const loadData = (key, fallback) => {
  const stored = localStorage.getItem(key);
  if (!stored) {
    localStorage.setItem(key, JSON.stringify(fallback));
    return [...fallback];
  }
  return JSON.parse(stored);
};

const saveData = (key, value) => {
  localStorage.setItem(key, JSON.stringify(value));
};

const formatDuration = (ms) => {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
};

const formatMinutes = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (hours === 0) return `${remainder}m`;
  return `${hours}h ${remainder}m`;
};

const todayDate = () => new Date().toISOString().slice(0, 10);

const getActivities = () => loadData(STORAGE_KEYS.activities, defaultActivities);
const getEntries = () => loadData(STORAGE_KEYS.entries, []);

const getRunningEntry = (entries) => entries.find((entry) => entry.endTime === null) || null;

const stopEntry = (entry, entries) => {
  const updated = entries.map((item) =>
    item.id === entry.id ? { ...item, endTime: new Date().toISOString() } : item
  );
  saveData(STORAGE_KEYS.entries, updated);
  return updated;
};

const startEntry = (activityId, entries) => {
  const newEntry = {
    id: crypto.randomUUID(),
    date: todayDate(),
    startTime: new Date().toISOString(),
    endTime: null,
    activityId,
  };
  const updated = [...entries, newEntry];
  saveData(STORAGE_KEYS.entries, updated);
  return updated;
};

const switchActivity = (activityId) => {
  let entries = getEntries();
  const running = getRunningEntry(entries);
  if (running) {
    entries = stopEntry(running, entries);
  }
  entries = startEntry(activityId, entries);
  return entries;
};

const toggleRunning = () => {
  const entries = getEntries();
  const running = getRunningEntry(entries);
  if (!running) return entries;
  return stopEntry(running, entries);
};

const getActivityById = (activities, id) =>
  activities.find((activity) => activity.id === id);

const renderActivityGrid = () => {
  const activities = getActivities();
  const running = getRunningEntry(getEntries());
  activityGrid.innerHTML = "";

  activities.forEach((activity) => {
    const button = document.createElement("button");
    button.className = "activity-button";
    button.type = "button";
    button.dataset.activityId = activity.id;
    button.innerHTML = `
      <span class="emoji">${activity.emoji || ""}</span>
      <span>${activity.name}</span>
    `;
    if (running?.activityId === activity.id) {
      button.classList.add("active");
      button.style.background = activity.color;
    }
    activityGrid.appendChild(button);
  });
};

const renderStatusBar = () => {
  const activities = getActivities();
  const entries = getEntries();
  const running = getRunningEntry(entries);
  if (!running) {
    currentActivity.textContent = "None";
    currentTimer.textContent = "00:00:00";
    toggleTimer.textContent = "Start";
    return;
  }
  const activity = getActivityById(activities, running.activityId);
  currentActivity.textContent = activity ? activity.name : "Unknown";
  const start = new Date(running.startTime).getTime();
  currentTimer.textContent = formatDuration(Date.now() - start);
  toggleTimer.textContent = "Stop";
};

const renderToday = () => {
  const activities = getActivities();
  const entries = getEntries();
  const today = todayDate();
  const totals = new Map();

  entries
    .filter((entry) => entry.date === today)
    .forEach((entry) => {
      const end = entry.endTime ? new Date(entry.endTime) : new Date();
      const minutes = Math.max(
        0,
        Math.round((end.getTime() - new Date(entry.startTime).getTime()) / 60000)
      );
      totals.set(entry.activityId, (totals.get(entry.activityId) || 0) + minutes);
    });

  todayList.innerHTML = "";
  const sortedTotals = Array.from(totals.entries()).sort((a, b) => b[1] - a[1]);
  sortedTotals.forEach(([activityId, minutes]) => {
    const activity = getActivityById(activities, activityId);
    const item = document.createElement("li");
    item.innerHTML = `
      <span>${activity ? activity.name : "Unknown"}</span>
      <span>${formatMinutes(minutes)}</span>
    `;
    todayList.appendChild(item);
  });

  if (sortedTotals.length === 0) {
    todayInsight.textContent = "No time logged yet today.";
    return;
  }

  const [topActivityId] = sortedTotals[0];
  const topActivity = getActivityById(activities, topActivityId);
  todayInsight.textContent = `Most time spent on: ${topActivity?.name || "Unknown"}`;
};

const renderSettings = () => {
  const activities = getActivities();
  activityList.innerHTML = "";

  activities.forEach((activity) => {
    const item = document.createElement("li");
    item.className = "settings-item";
    item.innerHTML = `
      <input type="text" value="${activity.name}" data-field="name" data-id="${activity.id}" />
      <input type="text" value="${activity.emoji || ""}" maxlength="2" data-field="emoji" data-id="${activity.id}" />
      <input type="color" value="${activity.color || "#2563eb"}" data-field="color" data-id="${activity.id}" />
      <button class="danger" data-action="delete" data-id="${activity.id}">Delete</button>
    `;
    activityList.appendChild(item);
  });
};

const renderAll = () => {
  renderActivityGrid();
  renderStatusBar();
  renderToday();
  renderSettings();
};

const updateTimer = () => {
  renderStatusBar();
};

activityGrid.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const { activityId } = button.dataset;
  if (!activityId) return;
  switchActivity(activityId);
  renderAll();
});

toggleTimer.addEventListener("click", () => {
  toggleRunning();
  renderAll();
});

activityForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(activityForm);
  const newActivity = {
    id: crypto.randomUUID(),
    name: formData.get("name").trim(),
    emoji: formData.get("emoji").trim(),
    color: formData.get("color"),
  };
  const activities = [...getActivities(), newActivity];
  saveData(STORAGE_KEYS.activities, activities);
  activityForm.reset();
  renderAll();
});

activityList.addEventListener("input", (event) => {
  const field = event.target.dataset.field;
  const id = event.target.dataset.id;
  if (!field || !id) return;
  const activities = getActivities().map((activity) =>
    activity.id === id ? { ...activity, [field]: event.target.value } : activity
  );
  saveData(STORAGE_KEYS.activities, activities);
  renderActivityGrid();
});

activityList.addEventListener("click", (event) => {
  if (event.target.dataset.action !== "delete") return;
  const id = event.target.dataset.id;
  const activities = getActivities().filter((activity) => activity.id !== id);
  saveData(STORAGE_KEYS.activities, activities);
  renderAll();
});

exportButton.addEventListener("click", () => {
  const entries = getEntries();
  const header = "id,date,startTime,endTime,activityId";
  const rows = entries.map((entry) =>
    [entry.id, entry.date, entry.startTime, entry.endTime, entry.activityId]
      .map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`)
      .join(",")
  );
  const csv = [header, ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "daily-tracker.csv";
  link.click();
  URL.revokeObjectURL(url);
});

const tabs = document.querySelectorAll(".tab");
const panels = document.querySelectorAll(".tab-panel");

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((item) => item.classList.remove("active"));
    panels.forEach((panel) => panel.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add("active");
  });
});

renderAll();
setInterval(updateTimer, 1000);
