# The Interview Room — AI Interview Practice Platform

Practice for your next job interview with an AI interviewer that asks realistic, role-specific questions based on the exact job description you provide — then gives you honest, structured feedback afterward, including a rewritten version of your weakest answer.

## Features

- **AI-Powered Interviews** — Realistic interview questions generated from the job title and job description you paste in.
- **Adaptive Follow-ups** — Each new question builds on your previous answer instead of asking from a fixed script.
- **Instant Feedback** — The moment you finish, get specific feedback broken into strengths, areas to improve, and an overall score.
- **Rewritten Answers** — Your weakest answer is rewritten as a strong example, not just flagged as "needs work."

## Tech Stack

- **Backend:** FastAPI (Python) + [Groq](https://groq.com/) API (`openai/gpt-oss-120b`)
- **Frontend:** Vanilla HTML, CSS, and JavaScript (served as static files by the FastAPI backend — no separate frontend server needed)

## Project Structure

```
AI-Interview-Practice-Platform/
├── backend/
│   ├── main.py             # FastAPI app, routes, and Groq prompt logic
│   └── requirements.txt    # Python dependencies
└── frontend/
    ├── Index.html          # Landing page + interview + feedback screens
    ├── script.js           # Handles interview flow and API calls
    └── style.css           # Styling
```

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/Ifrah-waseem/AI-Interview-Practice-Platform.git
cd AI-Interview-Practice-Platform
```

### 2. Set up the backend

```bash
cd backend
python -m venv venv
```

Activate the virtual environment:

- **Windows (PowerShell):**
  ```bash
  venv\Scripts\Activate.ps1
  ```
- **macOS / Linux:**
  ```bash
  source venv/bin/activate
  ```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 3. Add your Groq API key

Create a `.env` file inside the `backend/` folder:

```
GROQ_API_KEY=your_groq_api_key_here
```

You can get a free API key from [console.groq.com](https://console.groq.com/).

### 4. Run the app

From inside the `backend/` folder:

```bash
uvicorn main:app --reload
```

The app will be available at:

```
http://127.0.0.1:8000
```

The FastAPI backend also serves the frontend directly, so opening that URL in your browser loads the full app — no separate frontend server is needed.

## How It Works

1. **Start** — Enter your name, target role, and job description.
2. **Interview** — The AI asks one question at a time, adapting each follow-up to your previous answer.
3. **Finish & Get Feedback** — End the interview whenever you're ready. The AI reviews the full transcript and returns:
   - **Strengths** — what you did well
   - **Areas to Improve** — specific, actionable feedback
   - **Sample Improved Answer** — your weakest answer, rewritten as a strong example
   - **Overall Score** — out of 10

## API Endpoints

| Method | Endpoint         | Description                                      |
|--------|------------------|---------------------------------------------------|
| POST   | `/api/start`     | Generates the first interview question            |
| POST   | `/api/chat`      | Generates the next question based on your answer   |
| POST   | `/api/feedback`  | Generates full structured feedback on the interview |

## Environment Variables

| Variable        | Description                          |
|-----------------|---------------------------------------|
| `GROQ_API_KEY`  | Your API key from Groq (required)     |

## License

No license file is currently included in this repository. Add one (e.g. MIT) if you plan to share or accept contributions.

## Contributing

Issues and pull requests are welcome. If you spot a bug or have a feature idea, feel free to open an issue.
