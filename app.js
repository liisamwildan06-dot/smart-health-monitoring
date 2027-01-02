
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";

import {
  getDatabase,
  ref,
  query,
  limitToLast,
  onValue
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-database.js";

// ======================================
// 1. FIREBASE CONFIGURATION
// ======================================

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

const DATA_PATH = "pengukuran";
const MAX_POINTS = 20;

const el = id => document.getElementById(id);

// ======================================
// 2. INITIALIZE FIREBASE
// ======================================

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// ======================================
// 3. CHART
// ======================================

function makeChart(canvasId, color, label) {
  const canvas = el(canvasId);

  if (!canvas || typeof Chart === "undefined") {
    return null;
  }

  return new Chart(canvas, {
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
        pointRadius: 3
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
          ticks: {
            color: "#9aa8b8",
            maxTicksLimit: 6
          }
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
const tempChart = makeChart("tempChart", "#18a6a0", "Suhu");

// ======================================
// 4. FORMAT DATA
// ======================================

function numberValue(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) return null;

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}

function formatTime(value) {
  if (!value) return "Waktu tidak tersedia";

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

// ======================================
// 5. FIREBASE CONNECTION STATUS
// ======================================

function setConnection(online, text) {

  if (el("connectionText")) {
    el("connectionText").textContent = text;
  }

  if (el("connectionPill")) {
    el("connectionPill").classList.toggle("online", online);
  }

  if (el("sideStatus")) {
    el("sideStatus").textContent =
      online ? "Terhubung ke Firebase" : "Tidak terhubung";
  }

  if (el("sideDot")) {
    el("sideDot").classList.toggle("online", online);
  }

  if (el("deviceIndicator")) {
    el("deviceIndicator").classList.toggle("online", online);
  }

  if (el("deviceStatus")) {
    el("deviceStatus").textContent =
      online ? "Database terhubung" : "Offline";
  }

  if (el("deviceDescription")) {
    el("deviceDescription").textContent =
      online
        ? "Koneksi ke Firebase berhasil"
        : "Memeriksa koneksi database...";
  }
}

// ======================================
// 6. PARAMETER STATUS
// ======================================

function heartCondition(v) {
  if (v === null) return "Menunggu data";
  if (v < 60) return "Di bawah rentang umum";
  if (v <= 100) return "Rentang istirahat umum";
  return "Di atas rentang umum";
}

function tempCondition(v) {
  if (v === null) return "Menunggu data";
  if (v < 36.1) return "Di bawah rentang umum";
  if (v <= 37.2) return "Rentang umum";
  return "Di atas rentang umum";
}

function spo2Condition(v) {
  if (v === null) return "Menunggu data sensor";
  if (v < 90) return "Perlu pemeriksaan";
  if (v < 95) return "Di bawah rentang umum";
  return "Rentang umum";
}

// ======================================
// 7. RENDER DASHBOARD
// ======================================

function render(records) {

  if (!records.length) {

    if (el("historyBody")) {
      el("historyBody").innerHTML =
        '<tr><td colspan="5" class="empty-state">Belum ada data pengukuran.</td></tr>';
    }

    if (el("recordCount")) {
      el("recordCount").textContent = "0 data";
    }

    return;
  }

  const latest = records[records.length - 1];

  const hr = numberValue(latest.heart_rate);
  const temp = numberValue(latest.temperature);

  // Cari SpO2 valid terakhir
  const oxygenRecord = [...records].reverse().find(r => {
    const value = numberValue(r.spo2);

    return value !== null &&
      value >= 0 &&
      value <= 100;
  });

  const oxygen = oxygenRecord
    ? numberValue(oxygenRecord.spo2)
    : null;

  // BPM
  if (el("heartRate")) {
    el("heartRate").textContent =
      hr !== null ? hr.toFixed(0) : "--";
  }

  if (el("heartStatus")) {
    el("heartStatus").textContent = heartCondition(hr);
  }

  // SpO2
  if (el("spo2")) {
    el("spo2").textContent =
      oxygen !== null ? oxygen.toFixed(0) : "--";
  }

  if (el("spo2Status")) {
    el("spo2Status").textContent = spo2Condition(oxygen);
  }

  // Suhu
  if (el("temperature")) {
    el("temperature").textContent =
      temp !== null ? temp.toFixed(1) : "--";
  }

  if (el("tempStatus")) {
    el("tempStatus").textContent = tempCondition(temp);
  }

  // Waktu update
  if (el("lastUpdated")) {
    el("lastUpdated").textContent =
      formatTime(latest.timestamp);
  }

  // Grafik
  const labels = records.map(r => {
    const date = new Date(Number(r.timestamp));

    return Number.isNaN(date.getTime())
      ? "-"
      : date.toLocaleTimeString("id-ID");
  });

  if (heartChart) {
    heartChart.data.labels = labels;
    heartChart.data.datasets[0].data =
      records.map(r => numberValue(r.heart_rate));
    heartChart.update();
  }

  if (tempChart) {
    tempChart.data.labels = labels;
    tempChart.data.datasets[0].data =
      records.map(r => numberValue(r.temperature));
    tempChart.update();
  }

  // Riwayat
  if (el("historyBody")) {

    el("historyBody").innerHTML =
      records.slice().reverse().map(r => {

        const h = numberValue(r.heart_rate);
        const t = numberValue(r.temperature);
        const s = numberValue(r.spo2);

        return `
          <tr>
            <td>${formatTime(r.timestamp)}</td>
            <td class="value-cell">
              ${h !== null ? h.toFixed(0) + " BPM" : "--"}
            </td>
            <td class="value-cell">
              ${s !== null ? s.toFixed(0) + " %" : "--"}
            </td>
            <td class="value-cell">
              ${t !== null ? t.toFixed(1) + " °C" : "--"}
            </td>
            <td>
              <span class="table-status">Data diterima</span>
            </td>
          </tr>
        `;
      }).join("");
  }

  if (el("recordCount")) {
    el("recordCount").textContent =
      `${records.length} data terbaru`;
  }
}

// ======================================
// 8. FIREBASE CONNECTION MONITOR
// ======================================

console.log("Memulai koneksi Firebase...");

setConnection(false, "Menghubungkan...");

const connectedRef = ref(db, ".info/connected");

onValue(connectedRef, snapshot => {

  const connected = snapshot.val() === true;

  if (connected) {
    console.log("Firebase berhasil terhubung.");
    setConnection(true, "Firebase terhubung");
  } else {
    console.log("Firebase terputus.");
    setConnection(false, "Firebase terputus");
  }

}, error => {

  console.error("Firebase connection error:", error);
  setConnection(false, "Koneksi bermasalah");

});

// ======================================
// 9. FIREBASE DATA LISTENER
// ======================================

const readingsQuery = query(
  ref(db, DATA_PATH),
  limitToLast(MAX_POINTS)
);

onValue(readingsQuery, snapshot => {

  console.log("Data Firebase berhasil dibaca.");

  const value = snapshot.val() || {};

  const records = Object.entries(value)
    .filter(([key, item]) =>
      item && typeof item === "object"
    )
    .map(([key, item]) => ({
      key,
      ...item
    }))
    .sort((a, b) =>
      Number(a.timestamp || 0) -
      Number(b.timestamp || 0)
    );

  console.log("Jumlah data:", records.length);

  render(records);

}, error => {

  console.error("Firebase read error:", error);

  setConnection(false, "Gagal membaca database");

  if (el("toast")) {
    el("toast").textContent =
      "Gagal membaca data Firebase.";

    el("toast").classList.add("show");
  }

});

// ======================================
// 10. MENU NAVIGATION
// ======================================

if (el("menuButton")) {
  el("menuButton").addEventListener("click", () => {
    el("sidebar")?.classList.toggle("open");
  });
}

document.querySelectorAll(".nav-item").forEach(link => {
  link.addEventListener("click", () => {
    el("sidebar")?.classList.remove("open");
  });
});
