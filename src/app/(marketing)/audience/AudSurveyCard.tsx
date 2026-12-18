"use client";

import { useState } from "react";

const OPTIONS = ["The atmosphere", "A new discovery", "Sharing it together"];

/** The hero's playful one-question survey preview (pick an answer, nothing is sent). */
export function AudSurveyCard() {
  const [answer, setAnswer] = useState(OPTIONS[0]);

  return (
    <div className="aud-survey-card">
      <div className="aud-card-meta">
        <span>Live Pulse</span>
        <span>01 / 03</span>
      </div>
      <p className="aud-survey-q" id="aud-survey-q">
        What Makes A Live Experience Unforgettable?
      </p>
      <div className="aud-survey-options" role="radiogroup" aria-labelledby="aud-survey-q">
        {OPTIONS.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={answer === option}
            className="aud-survey-option"
            onClick={() => setAnswer(option)}
          >
            <span className="aud-radio-dot" aria-hidden />
            {option}
          </button>
        ))}
      </div>
      <p className="aud-survey-status" aria-live="polite">
        Your choice: {answer}
      </p>
    </div>
  );
}
