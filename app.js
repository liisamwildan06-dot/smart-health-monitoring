
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getDatabase, ref, query, limitToLast, onValue } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-database.js";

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
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

const heartChart = makeChart("heartChart", "#2878d4", "BPM");
const tempChart = makeChart("tempChart", "#18a6a0", "°C");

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
        tension: .35,
        pointRadius: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } }
    }
  });
}

function formatTime(value) {
  if (!value) return "Waktu tidak tersedia";
  const date = new Date(Number(value));
  if (Number.isNaN(date.getTime())) return "Waktu tidak tersedia";
  return date.toLocaleString("id-ID");
}

function setConnection(online, text) {
  el("connectionText").textContent = text;
  el("connectionPill").classList.toggle("online", online);
  el("sideStatus").textContent = online ? "Terhubung ke database" : "Tidak terhubung";
  el("sideDot").classList.toggle("online", online);
  el("deviceIndicator").classList.toggle("online", online);
  el("deviceStatus").textContent = online ? "Terhubung" : "Offline";
  el("deviceDescription").textContent = online
    ? "Database menerima koneksi"
    : "Periksa koneksi Firebase / ESP32";
}

function render(records) {
  const latest = records[records.length - 1];

  if (!latest) {
    el("heartRate").textContent = "--";
    el("temperature").textContent = "--";
    el("heartStatus").textContent = "Menunggu data";
    el("tempStatus").textContent = "Menunggu data";
    el("historyBody").innerHTML =
      '<tr><td colspan="4" class="empty-state">Belum ada data pengukuran.</td></tr>';
    el("recordCount").textContent = "0 data";
    return;
  }

  const hr = Number(latest.heart_rate);
  const temp = Number(latest.temperature);

  el("heartRate").textContent = hr.toFixed(0);
  el("temperature").textContent = temp.toFixed(1);
  el("heartStatus").textContent = "Data diterima";
  el("tempStatus").textContent = "Data diterima";
  el("lastUpdated").textContent = formatTime(latest.timestamp);

  const labels = records.map(r =>
    new Date(Number(r.timestamp)).toLocaleTimeString("id-ID")
  );

  heartChart.data.labels = labels;
  heartChart.data.datasets[0].data = records.map(r => Number(r.heart_rate));
  heartChart.update();

  tempChart.data.labels = labels;
  tempChart.data.datasets[0].data = records.map(r => Number(r.temperature));
  tempChart.update();

  el("historyBody").innerHTML = records.slice().reverse().map(r => `
    <tr>
      <td>${formatTime(r.timestamp)}</td>
      <td class="value-cell">${Number(r.heart_rate).toFixed(0)} BPM</td>
      <td class="value-cell">${Number(r.temperature).toFixed(1)} °C</td>
      <td><span class="table-status">Data diterima</span></td>
    </tr>
  `).join("");

  el("recordCount").textContent = `${records.length} data terbaru`;
}

const readingsQuery = query(ref(db, DATA_PATH), limitToLast(MAX_POINTS));

onValue(readingsQuery, snapshot => {
  setConnection(true, "Firebase terhubung");

  const value = snapshot.val() || {};
  const records = Object.values(value)
    .map(item => item)
    .filter(r =>
      Number.isFinite(Number(r.heart_rate)) &&
      Number.isFinite(Number(r.temperature))
    )
    .sort((a, b) => Number(a.timestamp || 0) - Number(b.timestamp || 0));

  render(records);

}, error => {
  console.error("Firebase error:", error);
  setConnection(false, "Koneksi bermasalah");
});

el("menuButton").addEventListener("click", () =>
  el("sidebar").classList.toggle("open")
);

document.querySelectorAll(".nav-item").forEach(link =>
  link.addEventListener("click", () =>
    el("sidebar").classList.remove("open")
  )
);
