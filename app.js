"use strict";

/* Simatech — barbershop management / live queue system
   No dependencies. State persists in localStorage. */

const STORAGE_KEY = "simatech-barbershop-v1";

const BARBERS = [
  { id: "ahmed", name: "Ahmed Farah", specialty: "Classic cuts & shaves" },
  { id: "yusuf", name: "Yusuf Ali", specialty: "Skin fades & designs" },
  { id: "omar", name: "Omar Hassan", specialty: "Beard specialist" },
  { id: "khalid", name: "Khalid Mohamed", specialty: "Kids & styling" },
];

const SERVICES = [
  { id: "haircut", name: "Haircut", price: 5, duration: 30 },
  { id: "beard-trim", name: "Beard Trim", price: 3, duration: 15 },
  { id: "haircut-beard", name: "Haircut + Beard", price: 7, duration: 45 },
  { id: "skin-fade", name: "Skin Fade", price: 6, duration: 35 },
  { id: "kids-haircut", name: "Kids Haircut", price: 4, duration: 25 },
  { id: "hot-towel-shave", name: "Hot Towel Shave", price: 4, duration: 20 },
];

const els = {
  form: document.getElementById("registerForm"),
  name: document.getElementById("customerName"),
  phone: document.getElementById("customerPhone"),
  barberOptions: document.getElementById("barberOptions"),
  serviceOptions: document.getElementById("serviceOptions"),
  estimateBox: document.getElementById("estimateBox"),
  formError: document.getElementById("formError"),
  queueBoard: document.getElementById("queueBoard"),
  queueSummary: document.getElementById("queueSummary"),
  servedList: document.getElementById("servedList"),
  statWaiting: document.getElementById("statWaiting"),
  statInService: document.getElementById("statInService"),
  statServed: document.getElementById("statServed"),
  statRevenue: document.getElementById("statRevenue"),
  todayLabel: document.getElementById("todayLabel"),
  resetDayBtn: document.getElementById("resetDayBtn"),
  toast: document.getElementById("toast"),
};

let selectedBarberId = BARBERS[0].id;
let selectedServiceId = SERVICES[0].id;
let toastTimer = null;

/* ---------- State ---------- */

function seedState() {
  const now = Date.now();
  return {
    nextId: 5,
    queue: [
      makeEntry(1, "Mohamed Ali", "", "ahmed", "haircut", "in-service", now - 12 * 60000),
      makeEntry(2, "Faadumo Warsame", "", "ahmed", "haircut-beard", "waiting", now - 8 * 60000),
      makeEntry(3, "Ibrahim Noor", "", "yusuf", "skin-fade", "waiting", now - 5 * 60000),
      makeEntry(4, "Sahal Abdi", "", "omar", "beard-trim", "waiting", now - 2 * 60000),
    ],
    served: [],
  };
}

function makeEntry(id, name, phone, barberId, serviceId, status, joinedAt) {
  const service = SERVICES.find((s) => s.id === serviceId);
  return {
    id,
    name,
    phone,
    barberId,
    serviceId,
    serviceName: service.name,
    price: service.price,
    duration: service.duration,
    status, // "waiting" | "in-service"
    joinedAt,
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.queue) || !Array.isArray(parsed.served)) {
      return seedState();
    }
    if (typeof parsed.nextId !== "number") parsed.nextId = 1;
    return parsed;
  } catch (err) {
    return seedState();
  }
}

let state = loadState();

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    showToast("Could not save — browser storage is unavailable.");
  }
}

/* ---------- Helpers ---------- */

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function barberById(id) {
  return BARBERS.find((b) => b.id === id) || BARBERS[0];
}

function serviceById(id) {
  return SERVICES.find((s) => s.id === id) || SERVICES[0];
}

function initials(name) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function formatMoney(amount) {
  return "$" + (Number.isInteger(amount) ? amount : amount.toFixed(2));
}

function formatWait(minutes) {
  if (minutes <= 0) return "no wait";
  if (minutes < 60) return "~" + minutes + " min";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? "~" + hours + " h " + rest + " min" : "~" + hours + " h";
}

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function isToday(timestamp) {
  const d = new Date(timestamp);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

function queueForBarber(barberId) {
  // In-service first, then waiting in join order.
  return state.queue
    .filter((entry) => entry.barberId === barberId)
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === "in-service" ? -1 : 1;
      return a.joinedAt - b.joinedAt;
    });
}

/** Minutes a new customer would wait before their service starts. */
function waitForNewCustomer(barberId) {
  return queueForBarber(barberId).reduce((sum, entry) => sum + entry.duration, 0);
}

/** Minutes until this queued entry's service starts (0 if in service). */
function waitForEntry(entry, barberQueue) {
  let wait = 0;
  for (const other of barberQueue) {
    if (other.id === entry.id) break;
    wait += other.duration;
  }
  return entry.status === "in-service" ? 0 : wait;
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 3200);
}

/* ---------- Rendering ---------- */

function renderOptions() {
  els.barberOptions.innerHTML = BARBERS.map(
    (barber) => `
      <button type="button" class="option" role="radio"
        aria-checked="${barber.id === selectedBarberId}"
        data-barber="${barber.id}">
        <strong>${escapeHtml(barber.name)}</strong>
        <span>${escapeHtml(barber.specialty)}</span>
        <span>${queueForBarber(barber.id).length} in queue · wait ${formatWait(waitForNewCustomer(barber.id))}</span>
      </button>`
  ).join("");

  els.serviceOptions.innerHTML = SERVICES.map(
    (service) => `
      <button type="button" class="option" role="radio"
        aria-checked="${service.id === selectedServiceId}"
        data-service="${service.id}">
        <strong>${escapeHtml(service.name)}</strong>
        <span><span class="price">${formatMoney(service.price)}</span> · ${service.duration} min</span>
      </button>`
  ).join("");
}

function renderEstimate() {
  const barber = barberById(selectedBarberId);
  const service = serviceById(selectedServiceId);
  const position = queueForBarber(barber.id).length + 1;
  const wait = waitForNewCustomer(barber.id);
  els.estimateBox.innerHTML =
    "Joining <strong>" + escapeHtml(barber.name) + "</strong> as <strong>#" + position +
    "</strong> · estimated wait <strong>" + formatWait(wait) + "</strong> · " +
    escapeHtml(service.name) + " <strong>" + formatMoney(service.price) +
    "</strong> (" + service.duration + " min)";
}

function renderQueue() {
  els.queueBoard.innerHTML = BARBERS.map((barber) => {
    const queue = queueForBarber(barber.id);
    const hasActive = queue.some((entry) => entry.status === "in-service");
    const firstWaiting = queue.find((entry) => entry.status === "waiting");

    const items = queue.length
      ? queue
          .map((entry, index) => {
            const active = entry.status === "in-service";
            const wait = waitForEntry(entry, queue);
            const canStart = !active && !hasActive && firstWaiting && entry.id === firstWaiting.id;
            return `
              <li class="queue-item ${active ? "queue-item--active" : ""}">
                <div class="queue-row">
                  <span class="position">${index + 1}</span>
                  <div class="queue-main">
                    <strong>${escapeHtml(entry.name)}</strong>
                    <span class="queue-meta">
                      ${escapeHtml(entry.serviceName)} · ${formatMoney(entry.price)} · ${entry.duration} min<br>
                      Joined ${formatTime(entry.joinedAt)}${entry.phone ? " · " + escapeHtml(entry.phone) : ""}<br>
                      ${active ? "In the chair now" : "Estimated wait: " + formatWait(wait)}
                    </span>
                  </div>
                  <span class="badge ${active ? "badge--active" : "badge--waiting"}">
                    ${active ? "In service" : "Waiting"}
                  </span>
                </div>
                <div class="queue-actions">
                  ${canStart ? `<button type="button" class="btn btn-sm btn-start" data-action="start" data-id="${entry.id}">▶ Start service</button>` : ""}
                  ${active ? `<button type="button" class="btn btn-sm btn-done" data-action="done" data-id="${entry.id}">✓ Mark done</button>` : ""}
                  <button type="button" class="btn btn-sm btn-remove" data-action="remove" data-id="${entry.id}">${active ? "Cancel" : "Remove"}</button>
                </div>
              </li>`;
          })
          .join("")
      : `<li class="empty">No customers yet.<br>Register one to start this queue.</li>`;

    return `
      <article class="barber-col">
        <div class="barber-head">
          <span class="avatar" aria-hidden="true">${escapeHtml(initials(barber.name))}</span>
          <div>
            <strong>${escapeHtml(barber.name)}</strong>
            <span>${escapeHtml(barber.specialty)}</span>
          </div>
          <span class="count">${queue.length}</span>
        </div>
        <ol class="queue-list">${items}</ol>
      </article>`;
  }).join("");

  const waiting = state.queue.filter((e) => e.status === "waiting").length;
  const active = state.queue.filter((e) => e.status === "in-service").length;
  els.queueSummary.textContent = waiting + " waiting · " + active + " in service";
}

function renderServedAndStats() {
  const servedToday = state.served
    .filter((entry) => isToday(entry.completedAt))
    .sort((a, b) => b.completedAt - a.completedAt);
  const revenue = servedToday.reduce((sum, entry) => sum + entry.price, 0);

  els.statWaiting.textContent = state.queue.filter((e) => e.status === "waiting").length;
  els.statInService.textContent = state.queue.filter((e) => e.status === "in-service").length;
  els.statServed.textContent = servedToday.length;
  els.statRevenue.textContent = formatMoney(revenue);

  els.servedList.innerHTML = servedToday.length
    ? servedToday
        .map(
          (entry) => `
            <div class="served-item">
              <div><strong>${escapeHtml(entry.name)}</strong>
                <span>· ${escapeHtml(entry.serviceName)} with ${escapeHtml(barberById(entry.barberId).name)}</span>
              </div>
              <div><span>${formatTime(entry.completedAt)}</span>
                <span class="amount"> ${formatMoney(entry.price)}</span>
              </div>
            </div>`
        )
        .join("")
    : `<div class="empty">No completed services yet today. Finish a customer from the queue and they will appear here.</div>`;
}

function render() {
  renderOptions();
  renderEstimate();
  renderQueue();
  renderServedAndStats();
}

/* ---------- Actions ---------- */

function joinQueue(event) {
  event.preventDefault();
  const name = els.name.value.trim();
  const phone = els.phone.value.trim();

  if (!name) {
    els.formError.textContent = "Please enter the customer's name.";
    els.formError.hidden = false;
    els.name.focus();
    return;
  }
  els.formError.hidden = true;

  const barber = barberById(selectedBarberId);
  const wait = waitForNewCustomer(barber.id);
  const position = queueForBarber(barber.id).length + 1;

  state.queue.push(
    makeEntry(state.nextId++, name, phone, selectedBarberId, selectedServiceId, "waiting", Date.now())
  );
  saveState();
  render();

  els.name.value = "";
  els.phone.value = "";
  els.name.focus();
  showToast(name + " joined " + barber.name + "'s queue at #" + position + " · wait " + formatWait(wait));
}

function handleQueueAction(event) {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const id = Number(button.dataset.id);
  const entry = state.queue.find((e) => e.id === id);
  if (!entry) return;

  if (button.dataset.action === "start") {
    const chairBusy = state.queue.some(
      (e) => e.barberId === entry.barberId && e.status === "in-service"
    );
    if (chairBusy) {
      showToast(barberById(entry.barberId).name + " is busy — mark the current customer done first.");
      return;
    }
    entry.status = "in-service";
    showToast(entry.name + " is now in service with " + barberById(entry.barberId).name + ".");
  } else if (button.dataset.action === "done") {
    state.queue = state.queue.filter((e) => e.id !== id);
    state.served.push({ ...entry, status: "done", completedAt: Date.now() });
    showToast(entry.name + " done · " + formatMoney(entry.price) + " added to today's revenue.");
  } else if (button.dataset.action === "remove") {
    state.queue = state.queue.filter((e) => e.id !== id);
    showToast(entry.name + " removed from the queue.");
  }

  saveState();
  render();
}

function resetDay() {
  if (!state.queue.length && !state.served.length) {
    showToast("Already clear — nothing to reset.");
    return;
  }
  const confirmed = window.confirm(
    "Reset the day? This clears the live queue and today's served list on this browser."
  );
  if (!confirmed) return;
  state = { nextId: state.nextId, queue: [], served: [] };
  saveState();
  render();
  showToast("Day reset. Queues are clear.");
}

/* ---------- Wire up ---------- */

els.form.addEventListener("submit", joinQueue);
els.queueBoard.addEventListener("click", handleQueueAction);
els.resetDayBtn.addEventListener("click", resetDay);

els.barberOptions.addEventListener("click", (event) => {
  const option = event.target.closest("[data-barber]");
  if (!option) return;
  selectedBarberId = option.dataset.barber;
  renderOptions();
  renderEstimate();
});

els.serviceOptions.addEventListener("click", (event) => {
  const option = event.target.closest("[data-service]");
  if (!option) return;
  selectedServiceId = option.dataset.service;
  renderOptions();
  renderEstimate();
});

els.todayLabel.textContent = new Date().toLocaleDateString([], {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});

saveState(); // persist the demo seed on first visit
render();
