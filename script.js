const themeToggle = document.querySelector("#theme-toggle");
const storedTheme = localStorage.getItem("theme");
const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.body.classList.toggle("dark-theme", isDark);
  themeToggle.setAttribute("aria-pressed", String(isDark));
  themeToggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
}

applyTheme(storedTheme || (prefersDark ? "dark" : "light"));

themeToggle.addEventListener("click", () => {
  const isDark = !document.body.classList.contains("dark-theme");
  const theme = isDark ? "dark" : "light";
  applyTheme(theme);
  localStorage.setItem("theme", theme);
});

const form = document.querySelector("#predict-form");
const submitButton = document.querySelector("#submit-btn");
const stressGroup = document.querySelector("#stress_level_group");
const stressInput = document.querySelector("#stress_level");

const states = {
  idle: document.querySelector("#state-idle"),
  loading: document.querySelector("#state-loading"),
  result: document.querySelector("#state-result"),
  error: document.querySelector("#state-error")
};

const API_URL = "https://mental-health-score-henna.vercel.app/predict";

function showState(name) {
  Object.entries(states).forEach(([key, element]) => {
    element.hidden = key !== name;
  });
}

stressGroup.querySelectorAll(".seg-btn").forEach((button) => {
  button.addEventListener("click", () => {
    stressGroup.querySelectorAll(".seg-btn").forEach((item) => {
      item.classList.remove("active");
      item.setAttribute("aria-pressed", "false");
    });
    button.classList.add("active");
    button.setAttribute("aria-pressed", "true");
    stressInput.value = button.dataset.value;
    stressGroup.classList.remove("invalid");
    document.querySelector('[data-for="stress_level"]').textContent = "";
  });
});

function validateForm() {
  let valid = true;
  const fields = form.querySelectorAll("input[required]:not([type='hidden']), select[required]");

  fields.forEach((field) => {
    const error = document.querySelector(`[data-for="${field.name}"]`);
    field.classList.remove("invalid");
    if (error) error.textContent = "";

    if (!field.checkValidity() || field.value.trim() === "") {
      valid = false;
      field.classList.add("invalid");
      if (error) {
        error.textContent = field.validity.rangeOverflow || field.validity.rangeUnderflow
          ? "Outside the allowed range"
          : "This field is required";
      }
    }
  });

  if (!stressInput.value) {
    valid = false;
    stressGroup.classList.add("invalid");
    document.querySelector('[data-for="stress_level"]').textContent = "Choose a stress level";
  }

  return valid;
}

form.querySelectorAll("input, select").forEach((field) => {
  field.addEventListener("input", () => {
    field.classList.remove("invalid");
    const error = document.querySelector(`[data-for="${field.name}"]`);
    if (error) error.textContent = "";
  });
});

function getBand(score) {
  if (score >= 8) {
    return { label: "Strong signal", context: "The model predicts a more positive mental health score. Keep the habits that support this result in view." };
  }
  if (score >= 6) {
    return { label: "Moderate signal", context: "The model sees a balanced but mixed pattern. Consistent sleep, movement, and downtime may help." };
  }
  if (score >= 4) {
    return { label: "Elevated concern", context: "The model indicates a lower score. Review your routine and consider support from someone you trust." };
  }
  return { label: "Lower signal", context: "The score is on the lower end. This is not a diagnosis; consider reaching out to a trusted person or professional." };
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!validateForm()) {
    showState("idle");
    const firstInvalid = form.querySelector(".invalid");
    if (firstInvalid) firstInvalid.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  const formData = new FormData(form);
  const payload = Object.fromEntries(formData.entries());
  payload.age = Number(payload.age);
  payload.avg_daily_usage_hours = Number(payload.avg_daily_usage_hours);
  payload.daily_unlocks = Number(payload.daily_unlocks);
  payload.study_hours = Number(payload.study_hours);
  payload.physical_activity_hours = Number(payload.physical_activity_hours);
  payload.sleep_hours_per_night = Number(payload.sleep_hours_per_night);

  submitButton.disabled = true;
  submitButton.classList.add("loading");
  showState("loading");

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      let detail = "The model could not process this request.";
      try {
        const body = await response.json();
        detail = body.detail ? JSON.stringify(body.detail) : detail;
      } catch (_) {}
      throw new Error(detail);
    }

    const data = await response.json();
    const score = Math.max(0, Math.min(10, Number(data.predicted_mental_health_score)));
    const band = getBand(score);

    document.querySelector("#score-number").textContent = score.toFixed(1);
    document.querySelector("#score-band").textContent = band.label;
    document.querySelector("#score-context").textContent = band.context;

    const gaugeFill = document.querySelector("#gauge-fill");
    gaugeFill.style.strokeDashoffset = String(314 * (1 - score / 10));
    showState("result");
  } catch (error) {
    document.querySelector("#error-copy").textContent =
      `Could not reach the prediction service. Make sure the API is running at 127.0.0.1:8000. ${error.message}`;
    showState("error");
  } finally {
    submitButton.disabled = false;
    submitButton.classList.remove("loading");
  }
});

function resetView() {
  showState("idle");
  document.querySelector("#gauge-fill").style.strokeDashoffset = "314";
}

document.querySelector("#reset-btn").addEventListener("click", resetView);
document.querySelector("#error-retry-btn").addEventListener("click", resetView);

function drawGaugeTicks() {
  document.querySelectorAll(".gauge-ticks").forEach((group) => {
    for (let i = 0; i <= 10; i += 1) {
      const angle = Math.PI - (i / 10) * Math.PI;
      const inner = i % 5 === 0 ? 94 : 97;
      const outer = 103;
      const x1 = 120 + inner * Math.cos(angle);
      const y1 = 140 - inner * Math.sin(angle);
      const x2 = 120 + outer * Math.cos(angle);
      const y2 = 140 - outer * Math.sin(angle);
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", x1.toFixed(2));
      line.setAttribute("y1", y1.toFixed(2));
      line.setAttribute("x2", x2.toFixed(2));
      line.setAttribute("y2", y2.toFixed(2));
      line.setAttribute("stroke", "currentColor");
      line.setAttribute("stroke-width", i % 5 === 0 ? "1.5" : "1");
      group.appendChild(line);
    }
  });
}

drawGaugeTicks();
