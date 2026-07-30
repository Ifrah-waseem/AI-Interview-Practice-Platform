
let state = {
  candidateName: "",
  role: "",
  jobDescription: "",
  history: [],      
};

const homeScreen = document.getElementById("home-screen");
const chatScreen = document.getElementById("chat-screen");
const feedbackScreen = document.getElementById("feedback-screen");

const startForm = document.getElementById("start-form");
const nameInput = document.getElementById("name-input");
const roleInput = document.getElementById("role-input");
const jdInput = document.getElementById("jd-input");
const startBtn = document.getElementById("start-btn");

const chatRoleName = document.getElementById("chat-role-name");
const chatLog = document.getElementById("chat-log");
const chatForm = document.getElementById("chat-form");
const answerInput = document.getElementById("answer-input");
const sendBtn = document.getElementById("send-btn");
const questionCounter = document.getElementById("question-counter");
const feedbackBtn = document.getElementById("feedback-btn");

const feedbackLoading = document.getElementById("feedback-loading");
const feedbackText = document.getElementById("feedback-text");
const restartBtn = document.getElementById("restart-btn");

// Landing page hero buttons
const heroCtaBtn = document.getElementById("hero-cta-btn");
const howItWorksBtn = document.getElementById("how-it-works-btn");
const pricingCtaBtn = document.getElementById("pricing-cta-btn");

function scrollToStart() {
  document.getElementById("start").scrollIntoView({ behavior: "smooth" });
}
heroCtaBtn.addEventListener("click", scrollToStart);
pricingCtaBtn.addEventListener("click", scrollToStart);

howItWorksBtn.addEventListener("click", () => {
  document.getElementById("how-it-works").scrollIntoView({ behavior: "smooth" });
});

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target); // only animate once
      }
    });
  },
  { threshold: 0.15 }
);
document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

const particleField = document.getElementById("particle-field");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (particleField && !prefersReducedMotion) {
  const PARTICLE_COUNT = 36;
  const colors = ["var(--accent)", "var(--accent-2)", "var(--accent-3)"];

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const dot = document.createElement("span");
    dot.className = "particle";

    const size = (Math.random() * 3 + 1.5).toFixed(1);         // 1.5px - 4.5px
    const left = (Math.random() * 100).toFixed(1);              // 0% - 100% across the screen
    const duration = (Math.random() * 18 + 14).toFixed(1);      // 14s - 32s to float up
    const delay = (Math.random() * -32).toFixed(1);             // negative delay = starts mid-flight
    const drift = Math.round(Math.random() * 80 - 40) + "px";   // -40px to 40px sideways drift
    const color = colors[i % colors.length];

    dot.style.left = `${left}%`;
    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    dot.style.background = color;
    dot.style.color = color; 
    dot.style.animationDuration = `${duration}s`;
    dot.style.animationDelay = `${delay}s`;
    dot.style.setProperty("--drift", drift);

    particleField.appendChild(dot);
  }
}

function showScreen(screen) {
  [homeScreen, chatScreen, feedbackScreen].forEach((s) => s.classList.add("hidden"));
  screen.classList.remove("hidden");
}

function addBubble(text, who) {
  const div = document.createElement("div");
  div.className = `bubble ${who}`;
  div.textContent = text;
  chatLog.appendChild(div);
  chatLog.scrollTop = chatLog.scrollHeight; // auto-scroll to newest message
  return div;
}

function updateQuestionCounter() {
  const asked = state.history.filter((m) => m.role === "interviewer").length;
  questionCounter.textContent = `Question ${asked}`;
}

/* =====================================================================
   SCREEN 1 -> 2: Start the interview
===================================================================== */
startForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  state.candidateName = nameInput.value.trim();
  state.role = roleInput.value.trim();
  state.jobDescription = jdInput.value.trim();
  state.history = [];

  startBtn.disabled = true;
  startBtn.textContent = "Starting...";

  try {
    const res = await fetch("/api/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        candidate_name: state.candidateName,
        role: state.role,
        job_description: state.jobDescription,
      }),
    });

    if (!res.ok) throw new Error("Server error");
    const data = await res.json();

    chatRoleName.textContent = state.role;
    chatLog.innerHTML = "";
    feedbackBtn.classList.add("hidden");
    showScreen(chatScreen);

    state.history.push({ role: "interviewer", content: data.question });
    addBubble(data.question, "interviewer");
    updateQuestionCounter();
  } catch (err) {
    alert("Something went wrong starting the interview. Check that the backend server is running and your API key is set.");
    console.error(err);
  } finally {
    startBtn.disabled = false;
    startBtn.textContent = "Start Interview";
  }
});

/* =====================================================================
   SCREEN 2: Send an answer, get the next question
===================================================================== */
chatForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const answer = answerInput.value.trim();
  if (!answer) return;

  addBubble(answer, "candidate");
  answerInput.value = "";
  sendBtn.disabled = true;

  const thinkingBubble = addBubble("Interviewer is typing...", "thinking");

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        candidate_name: state.candidateName,
        role: state.role,
        job_description: state.jobDescription,
        history: state.history,
        answer: answer,
      }),
    });

    if (!res.ok) throw new Error("Server error");
    const data = await res.json();

    thinkingBubble.remove();

    state.history.push({ role: "candidate", content: answer });
    state.history.push({ role: "interviewer", content: data.reply });

    addBubble(data.reply, "interviewer");
    updateQuestionCounter();

    feedbackBtn.classList.remove("hidden");
  } catch (err) {
    thinkingBubble.remove();
    alert("Something went wrong sending your answer. Please try again.");
    console.error(err);
  } finally {
    sendBtn.disabled = false;
  }
});

/* =====================================================================
   SCREEN 2 -> 3: Get feedback
===================================================================== */
feedbackBtn.addEventListener("click", async () => {
  showScreen(feedbackScreen);
  feedbackLoading.classList.remove("hidden");
  feedbackText.classList.add("hidden");

  try {
    const res = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        candidate_name: state.candidateName,
        role: state.role,
        job_description: state.jobDescription,
        history: state.history,
      }),
    });

    if (!res.ok) throw new Error("Server error");
    const data = await res.json();

    feedbackLoading.classList.add("hidden");
    feedbackText.textContent = data.feedback;
    feedbackText.classList.remove("hidden");
  } catch (err) {
    feedbackLoading.textContent = "Something went wrong generating feedback. Please try again.";
    console.error(err);
  }
});

/* =====================================================================
   SCREEN 3 -> 1: Start over
===================================================================== */
restartBtn.addEventListener("click", () => {
  state = { candidateName: "", role: "", jobDescription: "", history: [] };
  nameInput.value = "";
  roleInput.value = "";
  jdInput.value = "";
  feedbackBtn.classList.add("hidden");
  showScreen(homeScreen);
  window.scrollTo(0, 0);
});