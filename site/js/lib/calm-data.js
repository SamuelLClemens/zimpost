// The Calm card's content (slice C2). Plain data, no code. General wellness only: gentle stretches held
// for 20 to 30 seconds and slow breathing patterns. Nothing here is medical advice; the card says so and
// tells the person to stop if anything hurts. The wording is waiting for review by the owner.
export const STRETCHES = {
  desk: { label: "Desk break", items: [
    { name: "Neck tilt", secs: 20, steps: ["Sit tall and relax your shoulders.", "Slowly tip one ear toward the same shoulder. Stop at a gentle pull.", "Switch sides halfway through the time."] },
    { name: "Shoulder rolls", secs: 20, steps: ["Lift both shoulders toward your ears.", "Roll them back and down in slow circles.", "Reverse the direction halfway through."] },
    { name: "Chest opener", secs: 25, steps: ["Clasp your hands behind you, or hold the chair back.", "Lift your chest and draw your shoulder blades together.", "Keep breathing slowly."] },
    { name: "Wrist stretch", secs: 30, steps: ["Reach one arm forward, palm up.", "With the other hand, gently draw the fingers down.", "Switch hands halfway through the time."] },
    { name: "Seated twist", secs: 30, steps: ["Sit tall with both feet on the floor.", "Turn your upper body to one side, holding the chair for support.", "Switch sides halfway through the time."] },
  ] },
  morning: { label: "Morning", items: [
    { name: "Overhead reach", secs: 20, steps: ["Stand with feet hip width apart.", "Reach both arms up and lengthen your whole body.", "Breathe slowly."] },
    { name: "Side bend", secs: 30, steps: ["Reach one arm overhead and lean gently to the other side.", "Keep both feet planted and your hips level.", "Switch sides halfway through the time."] },
    { name: "Soft forward fold", secs: 30, steps: ["Bend your knees a little and hinge forward from the hips.", "Let your head and arms hang.", "Roll up slowly to finish."] },
    { name: "Hip circles", secs: 30, steps: ["Place your hands on your hips.", "Draw slow, wide circles with your hips.", "Reverse the direction halfway through."] },
    { name: "Calf stretch", secs: 30, steps: ["Stand facing a wall, one foot back with the heel down.", "Lean forward until you feel a gentle pull in the back calf.", "Switch legs halfway through the time."] },
  ] },
  evening: { label: "Evening", items: [
    { name: "Child's pose", secs: 30, steps: ["Kneel and sit back toward your heels.", "Fold forward and rest your arms or forehead on the floor.", "Breathe slowly into your back."] },
    { name: "Knee hug", secs: 30, steps: ["Lie on your back.", "Draw one knee gently toward your chest.", "Switch legs halfway through the time."] },
    { name: "Lying twist", secs: 30, steps: ["Lie on your back with both knees bent.", "Let both knees fall slowly to one side, shoulders on the floor.", "Switch sides halfway through the time."] },
    { name: "Figure four", secs: 30, steps: ["Lie on your back with both knees bent.", "Rest one ankle across the opposite knee and draw the legs toward you.", "Switch sides halfway through the time."] },
    { name: "Neck release", secs: 20, steps: ["Lie on your back with a pillow under your head.", "Let your head rest and your jaw soften.", "Breathe slowly."] },
  ] },
};

// Each phase is [name, seconds]. The circle grows on "in" and shrinks on "out".
export const BREATHS = {
  box: { label: "Box 4-4-4-4", note: "Steady and focusing.", phases: [["in", 4], ["hold", 4], ["out", 4], ["hold", 4]] },
  relax: { label: "Relax 4 in, 6 out", note: "A longer out-breath for winding down.", phases: [["in", 4], ["out", 6]] },
  even: { label: "Even 5-5", note: "Calm and regular.", phases: [["in", 5], ["out", 5]] },
  s478: { label: "4-7-8", note: "Go gently. Stop if you feel dizzy.", phases: [["in", 4], ["hold", 7], ["out", 8]] },
};

export const MINUTES = [1, 3, 5, 10];

export const NOTICE = "General wellness information, not medical advice. Go gently and stop if anything hurts or you feel unwell.";
