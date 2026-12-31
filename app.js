// Firebase Realtime Database connection for Smart Health Monitoring.
// 1) Replace the firebaseConfig values with your Firebase Web App configuration.
// 2) Keep your Realtime Database rules restrictive. Do not publish private credentials.
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getDatabase, ref, query, limitToLast, onValue, onDisconnect, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-database.js";

const firebaseConfig = {
  apiKey: "ISI_API_KEY_FIREBASE_WEB_APP",
  authDomain: "smarthealth-36c0c.firebaseapp.com",
  databaseURL: "https://smarthealth-36c0c-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "smarthealth-36c0c",
  storageBucket: "smarthealth-36c0c.firebasestorage.app",
  messagingSenderId: "ISI_MESSAGING_SENDER_ID",
  appId: "ISI_APP_ID"
};

// Expected data structure:
// pengukuran: {
//   "-pushKey1": { heart_rate: 78, temperature: 36.5, timestamp: 1760000000000 }
// }
const DATA_PATH = "pengukuran";
const MAX_POINTS = 20;

const el = id => document.getElementById(id);
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

const heartChart = makeChart("heartChart", "#2878d4", "BPM");
const tempChart = makeChart("tempChart", "#18a6a0", "°C");

function makeChart(canvasId, color, label) {
  const ctx = el(canvasId);
  return new Chart(ctx, {
    type: "line",
    data: { labels: [], datasets: [{
      label, data: [], borderColor: color, backgroundColor: color + "18",
      borderWidth: 2, fill: true, tension: .35, pointRadius: 2,
      pointHoverRadius: 4
    }]},
    options: {
      responsive: true, maintainAspectRatio: false, animation: { duration: 250 },
      plugins: { legend: { display: false }, tooltip: { backgroundColor: "#183653", padding: 10 } },
      scales: {
        x: { grid: { display: false }, ticks: { color: "#9aa8b8", maxTicksLimit: 6, font: { size: 9 } } },
        y: { grid: { color: "#edf1f6" }, ticks: { color: "#9aa8b8", font: { size: 9 } } }
      }
    }
  });
}

function formatTime(value) {
  if (!value) return "Waktu tidak tersedia";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Waktu tidak tersedia";
  return date.toLocaleString("id-ID", { day:"2-digit", month:"short", year:"numeric", hour:"2-digit", minute:"2-digit", second:"2-digit" });
}
function setConnection(online, text) {
  el("connectionText").textContent = text;
  el("connectionPill").classList.toggle("online", online);
  el("sideStatus").textContent = online ? "Terhubung ke database" : "Tidak terhubung";
  el("sideDot").classList.toggle("online", online);
  el("deviceIndicator").classList.toggle("online", online);
  el("deviceStatus").textContent = online ? "Terhubung" : "Offline";
  el("deviceDescription").textContent = online ? "Database menerima koneksi" : "Periksa koneksi Firebase / ESP32";
}
function heartCondition(v) {
  if (v == null || !Number.isFinite(v)) return "Menunggu data";
  if (v < 60) return "Di bawah rentang umum";
  if (v <= 100) return "Rentang istirahat umum";
  return "Di atas rentang umum";
}
function tempCondition(v) {
  if (v == null || !Number.isFinite(v)) return "Menunggu data";
  if (v < 36.1) return "Di bawah rentang umum";
  if (v <= 37.2) return "Rentang umum";
  return "Di atas rentang umum";
}
function render(records) {
  const latest = records[records.length - 1];
  if (!latest) {
    el("historyBody").innerHTML = '<tr><td colspan="4" class="empty-state">Belum ada data pengukuran.</td></tr>';
    el("recordCount").textContent = "0 data";
    return;
  }
  const hr = Number(latest.heart_rate);
  const temp = Number(latest.temperature);
  el("heartRate").textContent = Number.isFinite(hr) ? hr.toFixed(0) : "--";
  el("temperature").textContent = Number.isFinite(temp) ? temp.toFixed(1) : "--";
  el("heartStatus").textContent = heartCondition(hr);
  el("tempStatus").textContent = tempCondition(temp);
  el("lastUpdated").textContent = formatTime(latest.timestamp);

  const labels = records.map(r => new Date(Number(r.timestamp)).toLocaleTimeString("id-ID", {hour:"2-digit",minute:"2-digit",second:"2-digit"}));
  heartChart.data.labels = labels;
  heartChart.data.datasets[0].data = records.map(r => Number(r.heart_rate));
  heartChart.update();
  tempChart.data.labels = labels;
  tempChart.data.datasets[0].data = records.map(r => Number(r.temperature));
  tempChart.update();

  el("historyBody").innerHTML = records.slice().reverse().map(r => {
    const h = Number(r.heart_rate), t = Number(r.temperature);
    return `<tr><td>${formatTime(r.timestamp)}</td><td class="value-cell">${Number.isFinite(h) ? h.toFixed(0) + " BPM" : "--"}</td><td class="value-cell">${Number.isFinite(t) ? t.toFixed(1) + " °C" : "--"}</td><td><span class="table-status">Data diterima</span></td></tr>`;
  }).join("");
  el("recordCount").textContent = `${records.length} data terbaru`;
}

const readingsQuery = query(ref(db, DATA_PATH), limitToLast(MAX_POINTS));
onValue(readingsQuery, snapshot => {
  setConnection(true, "Firebase terhubung");
  const value = snapshot.val() || {};
  const records = Object.entries(value).map(([key, item]) => ({ key, ...item }))
    .filter(r => Number.isFinite(Number(r.heart_rate)) && Number.isFinite(Number(r.temperature)))
    .sort((a,b) => Number(a.timestamp || 0) - Number(b.timestamp || 0));
  render(records);
}, error => {
  console.error("Firebase listener error:", error);
  setConnection(false, "Koneksi bermasalah");
  el("toast").textContent = "Tidak dapat membaca data Firebase. Periksa konfigurasi dan aturan database.";
  el("toast").classList.add("show");
});

el("menuButton").addEventListener("click", () => el("sidebar").classList.toggle("open"));
document.querySelectorAll(".nav-item").forEach(link => link.addEventListener("click", () => el("sidebar").classList.remove("open")));
