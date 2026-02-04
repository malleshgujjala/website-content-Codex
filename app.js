const activityForm = document.getElementById("activity-form");
const activityTable = document.getElementById("activity-table");
const activityTotals = document.getElementById("activity-totals");
const todaySummary = document.getElementById("today-summary");
const barChart = document.getElementById("bar-chart");
const timeline = document.getElementById("timeline");
const exportButton = document.getElementById("export-data");

const STORAGE_KEY = "daily-tracker-entries";

const seedEntries = [
  {
    date: "2026-01-02",
    activity: "Sleeping",
    hours: 8,
    color: "#2563eb",
  },
  {
    date: "2026-01-02",
    activity: "Working",
    hours: 8,
    color: "#16a34a",
  },
  {
    date: "2026-01-02",
    activity: "Networking / Meetings",
    hours: 2,
    color: "#f97316",
  },
  {
    date: "2026-01-02",
    activity: "Gym / Fitness",
    hours: 1.5,
    color: "#0ea5e9",
  },
  {
    date: "2026-01-02",
    activity: "Internet Browsing",
    hours: 1,
    color: "#facc15",
  },
  {
    date: "2026-01-03",
    activity: "Sleeping",
    hours: 7.5,
    color: "#2563eb",
  },
  {
    date: "2026-01-03",
    activity: "Family time",
    hours: 3,
    color: "#a855f7",
  },
  {
    date: "2026-01-03",
    activity: "Creative Work",
    hours: 4,
    color: "#22c55e",
  },
];

const getEntries = () => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seedEntries));
    return [...seedEntries];
  }
  return JSON.parse(stored);
};

const setEntries = (entries) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
};

const formatHours = (value) => `${value.toFixed(1)}h`;

const summarizeByActivity = (entries) => {
  const summary = new Map();
  entries.forEach(({ activity, hours, color }) => {
    const existing = summary.get(activity) || { hours: 0, color };
    summary.set(activity, {
      hours: existing.hours + Number(hours),
      color: existing.color || color,
    });
  });
  return Array.from(summary.entries())
    .map(([activity, data]) => ({ activity, ...data }))
    .sort((a, b) => b.hours - a.hours);
};

const renderTable = (entries) => {
  activityTable.innerHTML = "";
  entries
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .forEach((entry, index) => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${entry.date}</td>
        <td>${entry.activity}</td>
        <td>${formatHours(entry.hours)}</td>
        <td><span class="color-chip" style="background:${entry.color}"></span></td>
        <td><button class="icon-button" data-index="${index}">Delete</button></td>
      `;
      activityTable.appendChild(row);
    });
};

const renderTotals = (entries) => {
  activityTotals.innerHTML = "";
  const totals = summarizeByActivity(entries);
  totals.forEach(({ activity, hours, color }) => {
    const item = document.createElement("li");
    item.innerHTML = `
      <span>${activity}</span>
      <span style="color:${color}">${formatHours(hours)}</span>
    `;
    activityTotals.appendChild(item);
  });
};

const renderTodaySummary = (entries) => {
  const today = new Date().toISOString().slice(0, 10);
  const todayEntries = entries.filter((entry) => entry.date === today);
  const totalHours = todayEntries.reduce((sum, entry) => sum + Number(entry.hours), 0);
  const uniqueActivities = new Set(todayEntries.map((entry) => entry.activity));

  todaySummary.innerHTML = "";
  const summaryItems = [
    { label: "Total hours logged", value: formatHours(totalHours) },
    { label: "Activities today", value: uniqueActivities.size },
    { label: "Latest entry", value: todayEntries.at(-1)?.activity || "—" },
  ];

  summaryItems.forEach((item) => {
    const li = document.createElement("li");
    li.innerHTML = `<span>${item.label}</span><span>${item.value}</span>`;
    todaySummary.appendChild(li);
  });
};

const renderChart = (entries) => {
  const context = barChart.getContext("2d");
  const totals = summarizeByActivity(entries).slice(0, 8);
  const max = Math.max(...totals.map((item) => item.hours), 1);

  context.clearRect(0, 0, barChart.width, barChart.height);
  context.fillStyle = "#f8fafc";
  context.fillRect(0, 0, barChart.width, barChart.height);

  const chartPadding = 40;
  const barWidth = 30;
  const gap = 20;

  totals.forEach((item, index) => {
    const barHeight = (item.hours / max) * (barChart.height - chartPadding * 1.5);
    const x = chartPadding + index * (barWidth + gap);
    const y = barChart.height - chartPadding - barHeight;

    context.fillStyle = item.color;
    context.fillRect(x, y, barWidth, barHeight);

    context.fillStyle = "#1f2937";
    context.font = "12px sans-serif";
    context.fillText(item.activity.slice(0, 6), x - 4, barChart.height - 15);
    context.fillText(item.hours.toFixed(1), x, y - 6);
  });
};

const renderTimeline = (entries) => {
  const grouped = entries.reduce((acc, entry) => {
    acc[entry.date] = acc[entry.date] || [];
    acc[entry.date].push(entry);
    return acc;
  }, {});

  const dates = Object.keys(grouped).sort().slice(-7);
  timeline.innerHTML = "";

  dates.forEach((date) => {
    const row = document.createElement("div");
    row.className = "timeline-row";
    const label = document.createElement("span");
    label.textContent = date;
    row.appendChild(label);

    const totalBlocks = 24;
    const blocks = Array.from({ length: totalBlocks }, () => ({
      label: "",
      color: "#e2e8f0",
    }));

    let cursor = 0;
    grouped[date].forEach((entry) => {
      const hours = Math.round(Number(entry.hours));
      for (let i = 0; i < hours && cursor < totalBlocks; i += 1) {
        blocks[cursor] = {
          label: entry.activity.slice(0, 2).toUpperCase(),
          color: entry.color,
        };
        cursor += 1;
      }
    });

    blocks.forEach((block) => {
      const cell = document.createElement("div");
      cell.className = "timeline-cell";
      cell.style.background = block.color;
      cell.textContent = block.label;
      row.appendChild(cell);
    });

    timeline.appendChild(row);
  });
};

const render = () => {
  const entries = getEntries();
  renderTable(entries);
  renderTotals(entries);
  renderChart(entries);
  renderTodaySummary(entries);
  renderTimeline(entries);
};

activityForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(activityForm);
  const newEntry = {
    date: formData.get("date"),
    activity: formData.get("activity").trim(),
    hours: Number(formData.get("hours")),
    color: formData.get("color"),
  };

  const entries = getEntries();
  entries.push(newEntry);
  setEntries(entries);
  activityForm.reset();
  activityForm.elements.color.value = newEntry.color;
  render();
});

activityTable.addEventListener("click", (event) => {
  if (!event.target.matches("button")) return;
  const index = Number(event.target.dataset.index);
  const entries = getEntries();
  entries.splice(index, 1);
  setEntries(entries);
  render();
});

exportButton.addEventListener("click", () => {
  const entries = getEntries();
  const header = "date,activity,hours,color";
  const rows = entries.map((entry) =>
    [entry.date, entry.activity, entry.hours, entry.color]
      .map((value) => `"${String(value).replaceAll('"', '""')}"`)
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

const todayInput = activityForm.querySelector("input[name='date']");
if (todayInput) {
  todayInput.value = new Date().toISOString().slice(0, 10);
}

render();
