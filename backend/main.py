
import os
from pathlib import Path
from typing import List, Literal

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from groq import Groq
from pydantic import BaseModel

load_dotenv() 

client = Groq()

MODEL = "openai/gpt-oss-120b"

app = FastAPI(title="AI Interview Practice Platform")


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class Message(BaseModel):
    role: Literal["interviewer", "candidate"]
    content: str


class StartRequest(BaseModel):
    candidate_name: str   
    role: str             
    job_description: str   


class ChatRequest(BaseModel):
    candidate_name: str
    role: str
    job_description: str
    history: List[Message]   
    answer: str               


class FeedbackRequest(BaseModel):
    candidate_name: str
    role: str
    job_description: str
    history: List[Message]


def build_transcript(history: List[Message]) -> str:
    """Turn our list of messages into plain readable text,
    e.g. 'Interviewer: ...' / 'Candidate: ...' — this is what we
    hand to the AI so it has full context of the conversation."""
    lines = []
    for m in history:
        speaker = "Interviewer" if m.role == "interviewer" else "Candidate"
        lines.append(f"{speaker}: {m.content}")
    return "\n".join(lines)


# ---------------------------------------------------------------
# Routes
# ---------------------------------------------------------------

@app.post("/api/start")
def start_interview(req: StartRequest):
    """Generate the very first interview question for this role."""

    system_prompt = f"""You are a friendly but professional job interviewer.
You are interviewing {req.candidate_name} for this role: {req.role}

Job description:
{req.job_description}

Greet them by name in one short warm sentence, then ask ONE clear,
realistic first interview question (behavioral or role-related, your
choice). Keep the whole thing under 60 words. Do not number it."""

    response = client.chat.completions.create(
        model=MODEL,
        max_tokens=500,
        reasoning_effort="low",   # this model "thinks" before answering; low = less of
        include_reasoning=False,  # its token budget wasted on that, more left for the actual reply
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": "Begin the interview."},
        ],
    )
    question = response.choices[0].message.content
    return {"question": question}


@app.post("/api/chat")
def continue_interview(req: ChatRequest):
    """Given the conversation so far + the candidate's new answer,
    ask the next question.

    NOTE: there's no question limit here. The interview keeps going
    for as long as the candidate keeps answering — it's the frontend
    that decides when to stop (the "Finish & Get My Feedback" button),
    not this endpoint. That's why this function never returns a
    "you're done" signal."""

    transcript = build_transcript(req.history)
    questions_asked = sum(1 for m in req.history if m.role == "interviewer")

    system_prompt = f"""You are a professional interviewer for this role: {req.role}
You are interviewing a candidate named {req.candidate_name}.

Job description:
{req.job_description}
Interview transcript so far:
{transcript}
Candidate: {req.answer}

You have asked {questions_asked} question(s) so far. Ask ONE natural
follow-up or new interview question based on their answer — don't
repeat a question you've already asked. You can use their name
occasionally to keep it conversational, but don't overdo it. Keep it
under 60 words."""

    response = client.chat.completions.create(
        model=MODEL,
        max_tokens=500,
        reasoning_effort="low",
        include_reasoning=False,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": req.answer},
        ],
    )
    reply = response.choices[0].message.content
    return {"reply": reply}


@app.post("/api/feedback")
def get_feedback(req: FeedbackRequest):
    """Generate structured feedback + corrections for the whole interview,
    however many questions it ended up covering."""

    transcript = build_transcript(req.history)

    system_prompt = f"""You are an expert, encouraging interview coach
reviewing a mock interview for {req.candidate_name}, for this role: {req.role}

Job description:
{req.job_description}

Full transcript:
{transcript}

Write feedback as plain text using EXACTLY these section headers:

STRENGTHS:
- (2-3 bullet points, specific to what they actually said)

AREAS TO IMPROVE:
- (2-3 bullet points, specific and actionable)

SAMPLE IMPROVED ANSWER:
Pick their weakest answer and rewrite it as a strong example
answer (3-5 sentences).

OVERALL SCORE: x/10

Address {req.candidate_name} by name at the start. Be specific and
honest, but kind. Reference their actual answers, don't give generic
advice."""

    response = client.chat.completions.create(
        model=MODEL,
        max_tokens=1200,
        reasoning_effort="low",
        include_reasoning=False,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": "Give me my feedback now."},
        ],
    )
    feedback = response.choices[0].message.content
    return {"feedback": feedback}


FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"
app.mount("/", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")