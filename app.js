
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import {
  getDatabase,
  ref,
  query,
  limitToLast,
  onValue
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-database.js";

// Konfigurasi Firebase
const firebaseConfig = {
  // For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyA2Hi6JerLlsIP7u6jaOb1f6YExD8pGYao",
  authDomain: "smarthealth-36c0c.firebaseapp.com",
  databaseURL: "https://smarthealth-36c0c-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "smarthealth-36c0c",
  storageBucket: "smarthealth-36c0c.firebasestorage.app",
  messagingSenderId: "298725952583",
  appId: "1:298725952583:web:5c9e38386227b53d2db562",
  measurementId: "G-ZK0SDS0NVX"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

const DATA_PATH = "pengukuran";
const MAX_POINTS = 30;

const el = (id) => document.getElementById(id);

// Membuat grafik
function makeChart(canvasId, color, label) {
  return new Chart(el(canvasId), {
    type: "line",
    data: {
      labels: [],
      datasets: [{
        label,
        data: [],
        borderColor: color,
        backgroundColor: color + "18",
        borderWidth: 2,
        fill: true,
        tension: 0.35,
        pointRadius: 2,
        pointHoverRadius: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 250 },
      plugins: {
        legend: { display: false }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: "#9aa8b8", maxTicksLimit: 6 }
        },
        y: {
          grid: { color: "#edf1f6" },
          ticks: { color: "#9aa8b8" }
        }
      }
    }
  });
}

const heartChart = makeChart("heartChart", "#2878d4", "BPM");
const tempChart = makeChart("tempChart", "#18a6a0", "°C");

// Format waktu
function formatTime(value) {
  if (value == null) return "Waktu tidak tersedia";

  const date = new Date(Number(value));

  if (Number.isNaN(date.getTime())) {
    return "Waktu tidak tersedia";
  }

  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
}

// Memeriksa status koneksi
function setConnection(online, message) {
  el("connectionText").textContent = message;
  el("connectionPill").classList.toggle("online", online);
  el("sideStatus").textContent = online
    ? "Terhubung ke database"
    : "Tidak terhubung";

  el("sideDot").classList.toggle("online", online);
  el("deviceIndicator").classList.toggle("online", online);

  el("deviceStatus").textContent = online
    ? "Terhubung"
    : "Offline";

  el("deviceDescription").textContent = online
    ? "Koneksi database aktif"
    : "Periksa koneksi Firebase / ESP32";
}

// Status detak jantung orang dewasa saat istirahat
function heartCondition(value) {
  if (!Number.isFinite(value) || value <= 0) {
    return "Menunggu data";
  }

  if (value < 60) {
    return "Di bawah rentang umum";
  }

  if (value <= 100) {
    return "Rentang istirahat umum";
  }

  return "Di atas rentang umum";
}

// Status suhu: hanya menunjukkan sensor terbaca,
// bukan menentukan normal atau demam.
function tempCondition(value) {
  if (!Number.isFinite(value) || value <= 0) {
    return "Menunggu data";
  }

  return "Sensor suhu terbaca";
}

// Menampilkan data ke dashboard
function render(records) {
  const latest = records[records.length - 1];

  if (!latest) {
    el("heartRate").textContent = "--";
    el("temperature").textContent = "--";
    el("heartStatus").textContent = "Menunggu data";
    el("tempStatus").textContent = "Menunggu data";
    el("lastUpdated").textContent = "Belum ada data";
    el("recordCount").textContent = "0 data";

    el("historyBody").innerHTML =
      '<tr><td colspan="4" class="empty-state">Belum ada data pengukuran.</td></tr>';

    heartChart.data.labels = [];
    heartChart.data.datasets[0].data = [];
    heartChart.update();

    tempChart.data.labels = [];
    tempChart.data.datasets[0].data = [];
    tempChart.update();

    return;
  }

  const hr = Number(latest.heart_rate);
  const temp = Number(latest.temperature);

  el("heartRate").textContent =
    Number.isFinite(hr) && hr > 0 ? hr.toFixed(0) : "--";

  el("temperature").textContent =
    Number.isFinite(temp) && temp > 0 ? temp.toFixed(1) : "--";

  el("heartStatus").textContent = heartCondition(hr);
  el("tempStatus").textContent = tempCondition(temp);
  el("lastUpdated").textContent = formatTime(latest.timestamp);

  // Data grafik
  const labels = records.map(record => {
    const date = new Date(Number(record.timestamp));

    return Number.isNaN(date.getTime())
      ? "-"
      : date.toLocaleTimeString("id-ID");
  });

  heartChart.data.labels = labels;
  heartChart.data.datasets[0].data = records.map(record =>
    Number(record.heart_rate)
  );
  heartChart.update();

  tempChart.data.labels = labels;
  tempChart.data.datasets[0].data = records.map(record =>
    Number(record.temperature)
  );
  tempChart.update();

  // Riwayat pengukuran
  el("historyBody").innerHTML = records
    .slice()
    .reverse()
    .map(record => {
      const h = Number(record.heart_rate);
      const t = Number(record.temperature);

      return `
        <tr>
          <td>${formatTime(record.timestamp)}</td>
          <td class="value-cell">
            ${Number.isFinite(h) && h > 0 ? h.toFixed(0) + " BPM" : "--"}
          </td>
          <td class="value-cell">
            ${Number.isFinite(t) && t > 0 ? t.toFixed(1) + " °C" : "--"}
          </td>
          <td><span class="table-status">Data diterima</span></td>
        </tr>
      `;
    })
    .join("");

  el("recordCount").textContent =
    `${records.length} data terbaru`;
}

// Mengambil data realtime dari Firebase
const readingsQuery = query(
  ref(db, DATA_PATH),
  limitToLast(MAX_POINTS)
);

onValue(
  readingsQuery,
  snapshot => {
    setConnection(true, "Firebase terhubung");

    const value = snapshot.val() || {};

    const records = Object.entries(value)
      .map(([key, item]) => ({ key, ...item }))
      .filter(record =>
        Number.isFinite(Number(record.heart_rate)) &&
        Number.isFinite(Number(record.temperature))
      )
      .sort((a, b) =>
        Number(a.timestamp || 0) - Number(b.timestamp || 0)
      );

    render(records);
  },
  error => {
    console.error("Firebase error:", error);

    setConnection(false, "Koneksi bermasalah");

    el("toast").textContent =
      "Tidak dapat membaca data Firebase. Periksa konfigurasi dan aturan database.";

    el("toast").classList.add("show");
  }
);

// Menu untuk tampilan HP
el("menuButton").addEventListener("click", () => {
  el("sidebar").classList.toggle("open");
});

document.querySelectorAll(".nav-item").forEach(link => {
  link.addEventListener("click", () => {
    el("sidebar").classList.remove("open");
  });
});
