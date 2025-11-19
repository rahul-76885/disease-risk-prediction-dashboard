# 🧠 Disease Risk Prediction Dashboard  
### An AI-powered health analytics system using FastAPI + ML + Interactive Charts

This project predicts **disease outbreak risk** using environmental conditions, water-quality parameters, and epidemiological patterns.  
It includes:

- ⚡ **FastAPI backend**  
- 🌲 **Random Forest ML model**  
- 📊 **Interactive visualization dashboard (HTML + CSS + JS + Chart.js)**  
- 🗺️ **State–district lookup**  
- 💧 **User inputs for pH, turbidity, coliform levels**  
- 🔮 **Risk score + predicted outbreak disease**  
- 📈 **Charts for disease distribution, case trends, and temperature trends**

---

## 📌 Features

### 🧪 Machine Learning  
- Uses **Random Forest Regressor**  
- Trained on district-level environmental & disease datasets  
- Predicts risk score in **0–1 scale**  
- Identifies **top likely outbreak disease**

### ⚙️ Backend (FastAPI)
- `/states` → list of states  
- `/districts?state=...` → districts lookup  
- `/predict` → returns:
  - risk score  
  - predicted outbreak disease  
  - avg cases  
  - avg temperature  
  - disease distribution (for pie chart)  
  - optional trend data  

### 🎨 Frontend Dashboard
- Modern UI built with pure HTML + CSS + JS  
- Chart.js visualizations:
  - Doughnut chart (disease distribution)
  - Line chart (cases trend)
  - Bar chart (temperature)
- Dynamic animations  
- API auto-load for states/districts  
- Clean UX: loading states, error handling, result card, responsive design  

---


