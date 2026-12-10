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
React/Vite Customer Intelligence Workspace
   ↓
Feedback
```

The workspace provides separate **Overview**, **Customers / Customer 360**,
**Analytics**, **Analysis Projects**, **Decision History**, and **Rules & Policies**
pages. Customer predictions and analytics are served from the imported dataset and
the active model; recommendations continue to use the existing arbitration and ENV
logic.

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

Install dependencies from the repository root requirements file:

```bash
pip install -r ../requirements.txt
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
GET  /api/overview
GET  /api/customers
GET  /api/customers/{customer_id}
GET  /api/analytics
GET  /api/decision-history
GET  /api/model-metrics
GET  /api/rules
POST /api/nba/evaluate
POST /api/nba/feedback
```

Analysis project details and policy change proposals are saved in the current
browser. They do not modify customer data, model artifacts, or active backend rules.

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
docker build -f Dockerfile -t telco-nba-api .
docker run --rm -p 8000:8000 telco-nba-api
```

The root Dockerfile builds the React workspace and serves it from the FastAPI
application, so the complete app runs on one port. To deploy on Hugging Face,
create a Docker Space and push this repository to its Git URL. The container
trains the model at startup if needed. Hugging Face's default storage is
ephemeral, so recorded feedback may not persist across Space restarts.

### Free Hugging Face + Render deployment

For a free deployment, host the API on Render and the built frontend in a
Hugging Face Static Space:

1. Create a Render Web Service from this repository. Select Docker, set the
   Dockerfile path to `backend/Dockerfile`, and set the health-check path to
   `/health`. The API image trains the model during its build.
2. Set `ALLOWED_ORIGINS` on Render to the Hugging Face Space origin.
3. After Render provides the API URL, build the frontend from `frontend`:

   ```powershell
   $env:VITE_API_URL = "https://<your-api>.onrender.com"
   npm run build
   ```

4. Upload the contents of `frontend/dist` to the Space. Its README metadata
   sets the Space SDK to `static`.

Render's free API service can sleep when idle, and local feedback history is
ephemeral.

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
