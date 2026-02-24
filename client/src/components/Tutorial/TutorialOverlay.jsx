import { useState } from 'react';
import './Tutorial.css';

export function TutorialOverlay({ onClose }) {
    const [step, setStep] = useState(0);

    const steps = [
        {
            title: "WELCOME TO SYNCED",
            content: "You are a system operator. Your goal is to keep the network STABLE while achieving your HIDDEN OBJECTIVE.",
            icon: "🌐"
        },
        {
            title: "THE METRICS",
            content: (
                <div className="tutorial-metrics">
                    <div className="t-metric"><span className="c-orange">POWER</span>: Prevents blackouts.</div>
                    <div className="t-metric"><span className="c-cyan">STABILITY</span>: Stops crashes.</div>
                    <div className="t-metric"><span className="c-purple">DATA</span>: Secures info.</div>
                    <p className="mt-2 text-sm italic">If ANY metric hits 0, everyone applies a 50% score penalty!</p>
                </div>
            ),
            icon: "📊"
        },
        {
            title: "YOUR HIDDEN GOAL",
            content: "You will receive a SECRET multiplier (e.g., 2x Points for Power). You must manipulate the system to favor your goal without crashing it.",
            icon: "🕵️"
        },
        {
            title: "COMMUNICATION IS KEY",
            content: "Use Voice or Text Chat to coordinate... or deceive. Trust no one completely.",
            icon: "🗣️"
        }
    ];

    const handleNext = () => {
        if (step < steps.length - 1) {
            setStep(step + 1);
        } else {
            onClose();
        }
    };

    return (
        <div className="tutorial-overlay">
            <div className="tutorial-card slide-up">
                <div className="tutorial-icon">{steps[step].icon}</div>
                <h2>{steps[step].title}</h2>
                <div className="tutorial-content">{steps[step].content}</div>

                <div className="tutorial-progress">
                    {steps.map((_, i) => (
                        <div key={i} className={`dot ${i === step ? 'active' : ''}`} />
                    ))}
                </div>

                <button className="btn btn-primary btn-lg w-full" onClick={handleNext}>
                    {step === steps.length - 1 ? "INITIALIZE SYSTEM" : "NEXT_LOG"}
                </button>
            </div>
        </div>
    );
}
