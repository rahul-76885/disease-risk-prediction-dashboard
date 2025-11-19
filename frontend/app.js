/* app.js - Modern dashboard JS with Chart.js animations */

/* CONFIG --- change to your backend base */
const API_BASE = window.API_BASE || "http://localhost:8000";
document.getElementById && (document.getElementById("apiBase").textContent = API_BASE);

/* DOM */
const stateSelect = document.getElementById("stateSelect");
const districtSelect = document.getElementById("districtSelect");
const monthInput = document.getElementById("monthInput");
const phInput = document.getElementById("phInput");
const turbInput = document.getElementById("turbidityInput");
const coliInput = document.getElementById("coliformInput");
const form = document.getElementById("queryForm");
const submitBtn = document.getElementById("submitBtn");
const resetBtn = document.getElementById("resetBtn");

const resultsSection = document.getElementById("results");
const riskValue = document.getElementById("riskValue");
const riskBar = document.getElementById("riskBar");
const predictedDisease = document.getElementById("predictedDisease");
const avgCases = document.getElementById("avgCases");
const avgTemp = document.getElementById("avgTemp");
const rowsUsed = document.getElementById("rowsUsed");
const topDisease = document.getElementById("topDisease");
const rawJson = document.getElementById("rawJson");

/* Charts */
let pieChart, lineChart, barChart;

/* helpers */
async function qFetch(url, opts){
  const res = await fetch(url, opts);
  if(!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
  return res.json();
}

function setLoading(state = true){
  if(state){ submitBtn.disabled = true; submitBtn.textContent = "Loading..." }
  else { submitBtn.disabled = false; submitBtn.textContent = "Get Risk" }
}

function nicePercent(x){ return (x*100).toFixed(1) + "%"; }
/* small color helpers for pie chart */
const diseaseColorMap = { "Dengue":"#f97316", "Diarrhoea":"#06b6d4", "Measles":"#ef4444", "Typhoid":"#10b981" };
function getColorPalette(n){ const base=["#6366f1","#ef4444","#f59e0b","#10b981","#06b6d4","#a78bfa","#f97316","#60a5fa","#f472b6","#34d399","#f43f5e","#60a5fa"]; const out=[]; for(let i=0;i<n;i++) out.push(base[i%base.length]); return out; }

/* initialize charts with placeholder data */
function initCharts(){
  const pieCtx = document.getElementById("pieChart").getContext("2d");
  pieChart = new Chart(pieCtx, {
    type: "doughnut",
    data: { labels: ["—"], datasets: [{ data: [1], backgroundColor: ["#5eead4"] }] },
    options: { animation: { animateRotate: true }, plugins:{legend:{position:"bottom"}} }
  });

  const lineCtx = document.getElementById("lineChart").getContext("2d");
  lineChart = new Chart(lineCtx, {
    type: "line",
    data: { labels: ["Jan","Feb","Mar"], datasets: [{ label: "Cases", data: [0,0,0], tension:0.3, fill:true, backgroundColor:"rgba(96,165,250,0.12)", borderColor:"#60a5fa" }] },
    options: { interaction:{mode:'index',intersect:false}, plugins:{legend:{display:false}} }
  });

  const barCtx = document.getElementById("barChart").getContext("2d");
  barChart = new Chart(barCtx, {
    type: "bar",
    data: { labels: ["Jan","Feb","Mar"], datasets: [{ label:"Temp °C", data:[0,0,0], backgroundColor:"#7c3aed" }] },
    options: { plugins:{legend:{display:false}} }
  });
}

/* populate states */
async function loadStates(){
  try {
    const states = await qFetch(`${API_BASE}/states`);
    stateSelect.innerHTML = `<option value="">Select State</option>` + states.map(s=>`<option>${s}</option>`).join("");
  } catch(err) {
    stateSelect.innerHTML = `<option>Error loading</option>`;
    console.error(err);
  }
}

/* load districts when state selected */
stateSelect.addEventListener("change", async (e) => {
  const st = e.target.value;
  if(!st){ districtSelect.innerHTML = `<option value="">All</option>`; return; }
  districtSelect.innerHTML = `<option>Loading...</option>`;
  try{
    const districts = await qFetch(`${API_BASE}/districts?state=${encodeURIComponent(st)}`);
    districtSelect.innerHTML = `<option value="">All</option>` + districts.map(d=>`<option>${d}</option>`).join("");
  }catch(err){
    districtSelect.innerHTML = `<option>Error</option>`;
    console.error(err);
  }
});

/* handle form submit */
form.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  setLoading(true);
  try{
    const payload = {
      state: stateSelect.value,
      district: districtSelect.value || "",
      month: Number(monthInput.value) || (new Date().getMonth()+1)
    };
    if(phInput.value) payload.ph = Number(phInput.value);
    if(turbInput.value) payload.turbidity = Number(turbInput.value);
    if(coliInput.value) payload.coliform = Number(coliInput.value);

    const res = await qFetch(`${API_BASE}/predict`, {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify(payload)
    });

    displayResult(res);
  }catch(err){
    alert("Request failed: " + err.message);
    console.error(err);
  }finally{
    setLoading(false);
  }
});

resetBtn.addEventListener("click", () => {
  stateSelect.selectedIndex = 0;
  districtSelect.innerHTML = `<option value="">All</option>`;
  monthInput.value = "";
  phInput.value = turbInput.value = coliInput.value = "";
  resultsSection.setAttribute("aria-hidden", "true");
});

/* display results and update charts */
function displayResult(data){
  resultsSection.removeAttribute("aria-hidden");
  const risk = Number(data.risk_score || 0);
  riskValue.textContent = nicePercent(risk);
  riskBar.style.width = `${Math.round(risk*100)}%`;

  predictedDisease.textContent = `Predicted outbreak: ${data.predicted_outbreak_disease || "N/A"}`;
  avgCases.textContent = data.avg_cases !== undefined ? Number(data.avg_cases).toFixed(1) : "N/A";
  avgTemp.textContent = data.avg_temp_c !== undefined ? Number(data.avg_temp_c).toFixed(1) + " °C" : "N/A";
  rowsUsed.textContent = data.rows_used || "—";
  topDisease.textContent = data.predicted_outbreak_disease || "—";

  // Pie chart - disease_counts expected {disease: count, ...}
  const dist = data.disease_counts || {};
  const labels = Object.keys(dist);
  const values = Object.values(dist);
  if(labels.length === 0){
    pieChart.data.labels = ["No data"];
    pieChart.data.datasets[0].data = [1];
    pieChart.update();
  } else {
    pieChart.data.labels = labels;
    pieChart.data.datasets[0].data = values;
      // assign colors: prefer explicit mapping for known diseases, fallback to palette
      try{
        const palette = getColorPalette(labels.length);
        const mapped = labels.map((lab,i) => diseaseColorMap[lab] || palette[i % palette.length]);
        pieChart.data.datasets[0].backgroundColor = mapped;
      }catch(e){ console.warn('Could not map pie colors', e); }
    pieChart.update();
  }

  // For trends: if API returned timeseries fields (optional), use them, else create synthetic rolling data
  const trendCases = data.trend_cases || generateSyntheticTrend(data.avg_cases || 0);
  const trendTemp = data.trend_temp || generateSyntheticTrend(data.avg_temp_c || 0, 6, 2);

  const months = monthLabels(trendCases.length);
  lineChart.data.labels = months;
  lineChart.data.datasets[0].data = trendCases;
  lineChart.update();

  barChart.data.labels = months;
  barChart.data.datasets[0].data = trendTemp;
  barChart.update();

  rawJson.textContent = JSON.stringify(data, null, 2);
}

/* fallback synthetic trend generator (smooth) */
function generateSyntheticTrend(center=10, length=6, noise=1){
  const arr = [];
  for(let i=0;i<length;i++){
    const r = center + Math.sin(i/2)* (center*0.15) + (Math.random()-0.5)*noise;
    arr.push(Math.round(r*10)/10);
  }
  return arr;
}
function monthLabels(n){
  const base = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return base.slice(0,n);
}

/* init */
(async function(){
  initCharts();
  await loadStates();
  // default month
  monthInput.value = new Date().getMonth()+1;
})();
