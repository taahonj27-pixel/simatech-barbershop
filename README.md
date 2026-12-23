# Simatech — Barbershop Management & Live Queue System

Simatech is a small, fast web application for running a barbershop's daily
walk-in queue. Register a customer, assign them to a barber and a service,
and watch each barber's queue update live — with position numbers, estimated
wait times, and today's served count and revenue at a glance.

It runs entirely in the browser: no server, no account, no build step, and no
external dependencies.

**Author:** Abdifatax Omer Aden — Hargeisa

## Features

- **Customer registration** — name (required) and phone number (optional).
- **Barber selection** — four sample barbers, each with a specialty
  (classic cuts, skin fades, beard work, kids & styling). Each barber card
  shows how many customers are already queued and the current wait.
- **Service selection** — haircut, beard trim, haircut + beard, skin fade,
  kids haircut, and hot towel shave, each with a price and duration.
- **Live queue per barber** — customers are listed in order with position
  numbers (#1, #2, #3 …) and a status badge: *Waiting* or *In service*.
- **Service flow** — start the next customer (one chair per barber), then
  mark them done. Customers can also be removed (no-show / cancel).
- **Estimated wait time** — calculated from the durations of the services
  ahead in that barber's queue, shown before joining and for every customer
  already waiting.
- **Daily statistics** — customers waiting, chairs occupied, customers
  served today, and revenue earned today.
- **Served-today list** — completed visits with barber, service, time, and
  amount, most recent first.
- **Persistence** — queue and history are saved in `localStorage`, so a page
  refresh (or closing and reopening the browser) keeps the day intact.
- **Responsive, dependency-free UI** — dark charcoal theme with lime-green
  accents; works on phone, tablet, and desktop. Plain HTML, CSS, and
  JavaScript — no frameworks and no CDN links.

## Getting Started

No installation is required.

1. Clone or download this project.
2. Open `index.html` in any modern browser.

   For a local server instead (optional):

   ```bash
   npx serve .
   # or
   python3 -m http.server 8000
   ```

   Then visit the address printed in the terminal.

On first visit, a few demo customers are seeded so the live queue is visible
immediately. Use **Reset day** in the header to clear the queue and today's
history and start fresh.

## How It Works

1. Enter the customer's name (phone is optional).
2. Choose a barber and a service — the estimate box shows the position they
   will take, the expected wait, and the price.
3. Click **Join queue**. The customer appears in that barber's column.
4. When the chair is free, click **Start service** on the next customer.
5. Click **Mark done** when finished — the visit moves to *Served today* and
   the price is added to today's revenue.

Estimated wait is the sum of the service durations ahead of a customer in
their barber's queue, including the customer currently in the chair.

## Project Structure

```text
simatech-barbershop/
├── index.html   # Page structure: stats, registration form, live queue
├── style.css    # Dark charcoal + lime theme, responsive layout
├── app.js       # Queue logic, wait estimates, stats, localStorage
└── README.md    # This file
```

## Customising

Barbers and services are plain data at the top of `app.js` — edit the
`BARBERS` and `SERVICES` arrays to match a real shop (names, specialties,
prices, and durations):

```js
const BARBERS = [
  { id: "ahmed", name: "Ahmed Farah", specialty: "Classic cuts & shaves" },
  // ...
];

const SERVICES = [
  { id: "haircut", name: "Haircut", price: 5, duration: 30 },
  // ...
];
```

## Data & Privacy

All data stays on the device: it is stored under the `simatech-barbershop-v1`
key in the browser's `localStorage` and is never sent anywhere. Clearing the
browser's site data, or using **Reset day**, removes it.

## Possible Future Improvements

- SMS/WhatsApp notification when a customer's turn is near
- Appointments alongside the walk-in queue
- Multi-device sync (shared queue between reception and barbers)
- Daily/weekly revenue reports and per-barber earnings
- Customer history and loyalty tracking

## License

Free to use and adapt for personal and commercial barbershop use.

---

Built by **Abdifatax Omer Aden**, Hargeisa.
