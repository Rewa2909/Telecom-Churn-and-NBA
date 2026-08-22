---
title: Nexion Customer NBA
colorFrom: blue
colorTo: indigo
sdk: docker
app_port: 8000
---

# Telco Next-Best-Action Decision & Arbitration Engine

An enterprise-oriented **Next-Best-Action (NBA) engine** for telecom customer retention and revenue optimization.

The system combines **XGBoost churn prediction, customer behavioral features, business-rule arbitration, and Expected Net Value (ENV)** to recommend the most appropriate action for each customer.

## Architecture

```text
Telco CSV
   ↓
Preprocessing & Feature Engineering
   ↓
XGBoost Churn Model
   ↓
FastAPI Backend
   ↓
Churn Probability + CLV
   ↓
NBA Arbitration
   ↓
Eligibility → Suppression → ENV Ranking
   ↓
React/Vite Agent UI
   ↓
Feedback
```

## Tech Stack

* **Backend:** Python, FastAPI, Pandas, XGBoost
* **Frontend:** React, Vite
* **ML:** Churn Prediction
* **Decision Engine:** Rule-based Arbitration + ENV
* **Deployment:** Docker
* **Dataset:** IBM Telco Customer Churn Dataset


## Dataset

Place the Telco CSV at:

```text
backend/data/telco_customer_churn.csv
```

Expected target column:

```text
Churn
```

## Backend Setup

```bash
cd backend

python -m venv .venv
```

### Windows

```bash
.venv\Scripts\activate
```

### macOS/Linux

```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Train the model:

```bash
python -m notebooks.train
```

Run EDA:

```bash
python -m notebooks.eda
```

Start the API:

```bash
uvicorn main:app --reload --port 8000
```

API documentation:

```text
http://localhost:8000/docs
```

## API Endpoints

```text
GET  /health
GET  /api/customers/{customer_id}
POST /api/nba/evaluate
POST /api/nba/feedback
```

Example:

```bash
curl -X POST http://localhost:8000/api/nba/evaluate \
  -H "Content-Type: application/json" \
  -d '{"customer_id":"7590-VHVEG"}'
```

## Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open:

```text
http://localhost:5173
```

Configure the backend using:

```env
VITE_API_URL=http://localhost:8000
```

## Docker

```bash
cd backend
docker build -t telco-nba-api .
docker run --rm -p 8000:8000 telco-nba-api
```

## Project Structure

```text
telco-nba-engine/
├── backend/
│   ├── data/
│   ├── models/
│   ├── notebooks/
│   │   ├── train.py
│   │   └── eda.py
│   ├── services/
│   ├── preprocessing.py
│   ├── features.py
│   ├── main.py
│   ├── requirements.txt
│   └── Dockerfile
│
├── frontend/
│   ├── src/
│   ├── package.json
│   └── vite.config.*
│
└── README.md
```

## Important Modeling Note

The standard Telco Customer Churn dataset contains historical churn outcomes but **does not contain randomized treatment/action assignments**


## Goal

Transform a traditional **churn prediction system** into an actionable **decision intelligence platform** that answers:

> **"What is the best action to take for this customer right now?"**
