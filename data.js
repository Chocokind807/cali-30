/* =========================================================================
   CALI—30 DATA: Curriculum, Drill Library & Skilltree Topology
   ========================================================================= */

    /* =========================================================================
       2. CURRICULUM — 30-Day Progressive Calisthenics Plan
       Phase 1 (Days 1–7): STRICTLY ONLY Push-ups, Squats & Squat Variations,
       Leg Raises, and Russian Twists.
       ========================================================================= */
    const PALETTE = ["#9d6eff", "#38bdf8", "#f472b6", "#34d399", "#fbbf24", "#fb7185"];
    const VIBE_RANK = { "": 0, Breeze: 1, Solid: 2, Tough: 3, Brutal: 4 };
    const dayKey = (n) => `d${n}`;
    const ex = (id, name, reps) => ({ id, name, reps });

    const CURRICULUM = [
      // Phase 1 — Foundation (Days 1–7): STRICTLY ONLY the 4 chosen exercises
      { day: 1, week: 1, phase: "Phase 1 · Foundation", title: "Core Quartet Baseline", subtitle: "Clean mechanics across your four foundation movements.", tasks: [
        ex("d1_1", "Push-ups", "3 × 10 · 2-0-1 tempo"),
        ex("d1_2", "Bodyweight Squats", "3 × 15 · full depth"),
        ex("d1_3", "Leg Raises", "3 × 10 · controlled lower"),
        ex("d1_4", "Russian Twists", "3 × 20 · total reps")
      ]},
      { day: 2, week: 1, phase: "Phase 1 · Foundation", title: "Sumo Stance & Pauses", subtitle: "Wider squat angle paired with crisp paused reps.", tasks: [
        ex("d2_1", "Push-ups", "3 × 11 · 1s bottom pause"),
        ex("d2_2", "Sumo Squats", "3 × 16 · toes turned out"),
        ex("d2_3", "Leg Raises", "3 × 12 · slow descent"),
        ex("d2_4", "Russian Twists", "3 × 24 · total reps")
      ]},
      { day: 3, week: 1, phase: "Phase 1 · Foundation", title: "Time Under Tension", subtitle: "Slow eccentrics and pulsing squat tension.", tasks: [
        ex("d3_1", "Push-ups", "3 × 9 · 3s negative"),
        ex("d3_2", "Pulse Squats", "3 × 14 · 2 pulses / rep"),
        ex("d3_3", "Leg Raises", "3 × 12 · 3s negative"),
        ex("d3_4", "Russian Twists", "3 × 24 · 1s hold / side")
      ]},
      { day: 4, week: 1, phase: "Phase 1 · Foundation", title: "Light Technical Flow", subtitle: "Lower fatigue volume to reinforce alignment.", tasks: [
        ex("d4_1", "Push-ups", "2 × 12 · smooth rhythm"),
        ex("d4_2", "Narrow Squats", "2 × 16 · quad bias"),
        ex("d4_3", "Leg Raises", "2 × 12 · brace lower back"),
        ex("d4_4", "Russian Twists", "2 × 22 · upright chest")
      ]},
      { day: 5, week: 1, phase: "Phase 1 · Foundation", title: "Explosive Squat Drive", subtitle: "Add crisp vertical jump power to the quartet.", tasks: [
        ex("d5_1", "Push-ups", "4 × 10 · 60s rest"),
        ex("d5_2", "Jump Squats", "3 × 12 · soft landings"),
        ex("d5_3", "Leg Raises", "3 × 14 · steady cadence"),
        ex("d5_4", "Russian Twists", "3 × 28 · total reps")
      ]},
      { day: 6, week: 1, phase: "Phase 1 · Foundation", title: "Unilateral Split Focus", subtitle: "Single-leg squat balance with elevated upper volume.", tasks: [
        ex("d6_1", "Push-ups", "4 × 12 · full lockout"),
        ex("d6_2", "Split Squats", "3 × 10 / leg · vertical torso"),
        ex("d6_3", "Leg Raises", "3 × 15 · controlled lower"),
        ex("d6_4", "Russian Twists", "3 × 30 · total reps")
      ]},
      { day: 7, week: 1, phase: "Phase 1 · Foundation", title: "Week 1 Checkpoint Flow", subtitle: "Conclude Phase 1 cleanly with your four movements.", tasks: [
        ex("d7_1", "Push-ups", "3 × 12 · crisp form"),
        ex("d7_2", "Bulgarian Split Squats", "3 × 10 / leg · smooth tempo"),
        ex("d7_3", "Leg Raises", "3 × 12 · pause at top"),
        ex("d7_4", "Russian Twists", "3 × 24 · total reps")
      ]},

      // Phase 2 — Volume (Days 8–14): Core 4 + Plank, Reverse Lunges, Mountain Climbers, Glute Bridges, Pike/Incline Push-ups
      { day: 8, week: 2, phase: "Phase 2 · Volume", title: "Plank Integration", subtitle: "Introducing isometric midline bracing.", tasks: [
        ex("d8_1", "Push-ups", "4 × 12"),
        ex("d8_2", "Bodyweight Squats", "4 × 16"),
        ex("d8_3", "Leg Raises", "3 × 14"),
        ex("d8_4", "Russian Twists", "3 × 30"),
        ex("d8_5", "Plank", "3 × 40s · hollow brace")
      ]},
      { day: 9, week: 2, phase: "Phase 2 · Volume", title: "Reverse Lunge Volume", subtitle: "Expanding lower-body work with hip stability.", tasks: [
        ex("d9_1", "Incline Push-ups", "3 × 15 · controlled"),
        ex("d9_2", "Reverse Lunges", "3 × 12 / leg"),
        ex("d9_3", "Glute Bridges", "3 × 18 · 2s squeeze"),
        ex("d9_4", "Leg Raises", "3 × 15"),
        ex("d9_5", "Plank", "3 × 45s")
      ]},
      { day: 10, week: 2, phase: "Phase 2 · Volume", title: "Overhead Pike Entry", subtitle: "First vertical pushing demand for shoulders.", tasks: [
        ex("d10_1", "Push-ups", "3 × 12"),
        ex("d10_2", "Pike Push-ups", "3 × 8 · crown to floor"),
        ex("d10_3", "Sumo Squats", "3 × 18"),
        ex("d10_4", "Mountain Climbers", "3 × 26 · total"),
        ex("d10_5", "Russian Twists", "3 × 32")
      ]},
      { day: 11, week: 2, phase: "Phase 2 · Volume", title: "Posterior & Reset", subtitle: "Moderate recovery pace with glute activation.", tasks: [
        ex("d11_1", "Push-ups", "2 × 12 · slow tempo"),
        ex("d11_2", "Bodyweight Squats", "2 × 16"),
        ex("d11_3", "Glute Bridges", "3 × 16 · controlled"),
        ex("d11_4", "Plank", "2 × 40s")
      ]},
      { day: 12, week: 2, phase: "Phase 2 · Volume", title: "Climber Pace Engine", subtitle: "Elevated heart rate between crisp strength sets.", tasks: [
        ex("d12_1", "Push-ups", "4 × 13"),
        ex("d12_2", "Jump Squats", "3 × 14"),
        ex("d12_3", "Mountain Climbers", "3 × 34 · total"),
        ex("d12_4", "Leg Raises", "3 × 16"),
        ex("d12_5", "Russian Twists", "3 × 34")
      ]},
      { day: 13, week: 2, phase: "Phase 2 · Volume", title: "Volume Accumulation", subtitle: "Stacking consistent reps across push and legs.", tasks: [
        ex("d13_1", "Push-ups", "4 × 14"),
        ex("d13_2", "Pike Push-ups", "3 × 10"),
        ex("d13_3", "Reverse Lunges", "3 × 14 / leg"),
        ex("d13_4", "Glute Bridges", "3 × 20"),
        ex("d13_5", "Plank", "3 × 50s")
      ]},
      { day: 14, week: 2, phase: "Phase 2 · Volume", title: "Midpoint Checkpoint", subtitle: "Clean reset before stepping into Phase 3 strength.", tasks: [
        ex("d14_1", "Push-ups", "3 × 14"),
        ex("d14_2", "Bodyweight Squats", "3 × 20"),
        ex("d14_3", "Leg Raises", "3 × 14"),
        ex("d14_4", "Mountain Climbers", "2 × 30 · total")
      ]},

      // Phase 3 — Strength (Days 15–22): Adds Diamond Push-ups, Hollow Body Hold, Side Planks, Superman Hold, Walking Lunges, Burpees
      { day: 15, week: 3, phase: "Phase 3 · Strength", title: "Diamond Push Overload", subtitle: "Tricep-dominant pressing with hollow core tension.", tasks: [
        ex("d15_1", "Push-ups", "3 × 14"),
        ex("d15_2", "Diamond Push-ups", "3 × 8 · elbows tucked"),
        ex("d15_3", "Bodyweight Squats", "4 × 18"),
        ex("d15_4", "Hollow Body Hold", "3 × 25s"),
        ex("d15_5", "Leg Raises", "3 × 16")
      ]},
      { day: 16, week: 3, phase: "Phase 3 · Strength", title: "Bulgarian Split Strength", subtitle: "Deep single-leg loading and posterior chain support.", tasks: [
        ex("d16_1", "Bulgarian Split Squats", "3 × 10 / leg"),
        ex("d16_2", "Walking Lunges", "3 × 16 · total steps"),
        ex("d16_3", "Glute Bridges", "3 × 22"),
        ex("d16_4", "Side Planks", "3 × 30s / side"),
        ex("d16_5", "Superman Hold", "3 × 30s")
      ]},
      { day: 17, week: 3, phase: "Phase 3 · Strength", title: "Burpee Conditioning", subtitle: "Full-body output paired with strict midline control.", tasks: [
        ex("d17_1", "Push-ups", "4 × 14"),
        ex("d17_2", "Burpees", "3 × 10 · chest to floor"),
        ex("d17_3", "Sumo Squats", "3 × 20"),
        ex("d17_4", "Mountain Climbers", "3 × 40 · total"),
        ex("d17_5", "Russian Twists", "3 × 38")
      ]},
      { day: 18, week: 3, phase: "Phase 3 · Strength", title: "Isometric Recovery", subtitle: "Hold tension cleanly without joint fatigue.", tasks: [
        ex("d18_1", "Push-ups", "3 × 10 · 3s negative"),
        ex("d18_2", "Superman Hold", "3 × 30s"),
        ex("d18_3", "Side Planks", "2 × 30s / side"),
        ex("d18_4", "Hollow Body Hold", "2 × 25s")
      ]},
      { day: 19, week: 3, phase: "Phase 3 · Strength", title: "Shoulders & Triceps", subtitle: "Pairing pike and diamond variations back to back.", tasks: [
        ex("d19_1", "Pike Push-ups", "4 × 10"),
        ex("d19_2", "Diamond Push-ups", "3 × 10"),
        ex("d19_3", "Pulse Squats", "4 × 16"),
        ex("d19_4", "Leg Raises", "3 × 18"),
        ex("d19_5", "Russian Twists", "3 × 40")
      ]},
      { day: 20, week: 3, phase: "Phase 3 · Strength", title: "Unilateral Endurance", subtitle: "High-density leg work and burpee finishers.", tasks: [
        ex("d20_1", "Bulgarian Split Squats", "4 × 11 / leg"),
        ex("d20_2", "Walking Lunges", "3 × 20 · total steps"),
        ex("d20_3", "Jump Squats", "3 × 15"),
        ex("d20_4", "Burpees", "3 × 12"),
        ex("d20_5", "Hollow Body Hold", "3 × 30s")
      ]},
      { day: 21, week: 3, phase: "Phase 3 · Strength", title: "Phase 3 Decompression", subtitle: "Light flush before the peak block.", tasks: [
        ex("d21_1", "Push-ups", "2 × 14"),
        ex("d21_2", "Bodyweight Squats", "2 × 18"),
        ex("d21_3", "Superman Hold", "3 × 25s"),
        ex("d21_4", "Plank", "2 × 45s")
      ]},
      { day: 22, week: 3, phase: "Phase 3 · Strength", title: "Strength Consolidation", subtitle: "Locking in crisp pressing and lateral stability.", tasks: [
        ex("d22_1", "Diamond Push-ups", "4 × 10"),
        ex("d22_2", "Pike Push-ups", "3 × 11"),
        ex("d22_3", "Bulgarian Split Squats", "3 × 12 / leg"),
        ex("d22_4", "Side Planks", "3 × 35s / side"),
        ex("d22_5", "Leg Raises", "3 × 18")
      ]},

      // Phase 4 — Peak & Benchmark (Days 23–30)
      { day: 23, week: 4, phase: "Phase 4 · Peak", title: "Decline Press & V-Ups", subtitle: "Elevated pushing angle with full midline compression.", tasks: [
        ex("d23_1", "Decline Push-ups", "4 × 12 · feet elevated"),
        ex("d23_2", "Diamond Push-ups", "3 × 10"),
        ex("d23_3", "Bodyweight Squats", "4 × 20"),
        ex("d23_4", "V-Ups", "3 × 12 · controlled snap"),
        ex("d23_5", "Russian Twists", "3 × 42")
      ]},
      { day: 24, week: 4, phase: "Phase 4 · Peak", title: "Plyometric Leg Peak", subtitle: "Explosive contrast pairs for lower-body power.", tasks: [
        ex("d24_1", "Jump Squats", "4 × 16"),
        ex("d24_2", "Jump Lunges", "3 × 14 · total reps"),
        ex("d24_3", "Bulgarian Split Squats", "3 × 12 / leg"),
        ex("d24_4", "Glute Bridges", "3 × 24"),
        ex("d24_5", "Plank", "3 × 60s")
      ]},
      { day: 25, week: 4, phase: "Phase 4 · Peak", title: "Archer Push Progression", subtitle: "Shifting load unilaterally across the upper body.", tasks: [
        ex("d25_1", "Archer Push-ups", "3 × 10 · 5 / side"),
        ex("d25_2", "Pike Push-ups", "4 × 12"),
        ex("d25_3", "Squat Tempo Hold", "3 × 12 · 3s bottom pause"),
        ex("d25_4", "Hollow Body Hold", "3 × 35s"),
        ex("d25_5", "V-Ups", "3 × 14")
      ]},
      { day: 26, week: 4, phase: "Phase 4 · Peak", title: "Taper & Recovery", subtitle: "Keep blood moving while nervous system recovers.", tasks: [
        ex("d26_1", "Push-ups", "2 × 12 · effortless"),
        ex("d26_2", "Bodyweight Squats", "2 × 16"),
        ex("d26_3", "Leg Raises", "2 × 12"),
        ex("d26_4", "Superman Hold", "2 × 30s")
      ]},
      { day: 27, week: 4, phase: "Phase 4 · Peak", title: "High-Density Ladder", subtitle: "Accumulate clean quality reps under fatigue.", tasks: [
        ex("d27_1", "Push-ups", "50 total · minimal sets"),
        ex("d27_2", "Bodyweight Squats", "60 total · minimal sets"),
        ex("d27_3", "Burpees", "3 × 14"),
        ex("d27_4", "V-Ups", "3 × 15"),
        ex("d27_5", "Mountain Climbers", "3 × 50 · total")
      ]},
      { day: 28, week: 4, phase: "Phase 4 · Peak", title: "Tempo Hold Overload", subtitle: "Peak isometric grit across every movement pattern.", tasks: [
        ex("d28_1", "Decline Push-ups", "4 × 14 · 2s pause"),
        ex("d28_2", "Jump Lunges", "3 × 16 · total reps"),
        ex("d28_3", "Squat Tempo Hold", "3 × 45s · isometric"),
        ex("d28_4", "Hollow Body Hold", "3 × 40s"),
        ex("d28_5", "Russian Twists", "4 × 44")
      ]},
      { day: 29, week: 4, phase: "Phase 4 · Peak", title: "Pre-Benchmark Prime", subtitle: "Sharp, crisp low-volume primer before Day 30.", tasks: [
        ex("d29_1", "Push-ups", "2 × 10 · zero fatigue"),
        ex("d29_2", "Bodyweight Squats", "2 × 12 · snappy"),
        ex("d29_3", "Leg Raises", "2 × 10"),
        ex("d29_4", "Plank", "2 × 30s")
      ]},
      { day: 30, week: 4, phase: "Phase 4 · Benchmark", title: "Final Benchmark Test", subtitle: "Max unbroken output — log your final numbers below.", tasks: [
        ex("d30_1", "Max Unbroken Push-ups", "1 × AMRAP · log score"),
        ex("d30_2", "2-Min Bodyweight Squats", "1 × 2:00 max reps"),
        ex("d30_3", "Max Unbroken Leg Raises", "1 × AMRAP · strict form"),
        ex("d30_4", "Max Plank Hold", "1 × max time")
      ]}
    ];

    /* =========================================================================
       2B. STOCK DRILL LIBRARY — Pure Bodyweight Movements by Body Part
       ========================================================================= */
    const DRILL_CATEGORIES = [
      { id: "all", label: "All" },
      { id: "chest", label: "Chest & Push" },
      { id: "shoulders", label: "Shoulders & Arms" },
      { id: "back", label: "Back & Posterior" },
      { id: "legs", label: "Legs & Glutes" },
      { id: "core", label: "Core & Abs" },
      { id: "conditioning", label: "Full Body & Conditioning" }
    ];

    const DRILL_CATEGORY_MAP = Object.fromEntries(DRILL_CATEGORIES.map(c => [c.id, c.label]));

    const drill = (id, name, category, defaultRx, muscles, desc) => ({
      id, name, category, defaultRx, muscles, desc
    });

    const DRILL_LIBRARY = [
      // --- Chest & Push ---
      drill("lib_pushups", "Push-ups", "chest", "3 × 12 · 2-0-1 tempo", "Pectorals, Anterior Deltoids, Triceps", "Standard horizontal press with braced core, elbows tracking at 45° and full chest-to-floor depth."),
      drill("lib_incline_pushups", "Incline Push-ups", "chest", "3 × 15 · controlled", "Lower Pectorals, Triceps, Front Delts", "Hands elevated on a stable ledge to reduce bodyweight load and build crisp pressing mechanics."),
      drill("lib_decline_pushups", "Decline Push-ups", "chest", "4 × 12 · feet elevated", "Upper Pectorals, Anterior Deltoids, Triceps", "Feet elevated to shift pressing angle upward onto the clavicular chest and front shoulders."),
      drill("lib_archer_pushups", "Archer Push-ups", "chest", "3 × 10 · 5 / side", "Unilateral Pectorals, Triceps, Core Anti-Rotation", "Wide stance shifting load onto one pressing arm while the opposite arm extends straight out."),
      drill("lib_wide_pushups", "Wide-Grip Push-ups", "chest", "3 × 12 · chest stretch", "Outer Pectorals, Anterior Deltoids", "Wider hand placement to emphasize horizontal adduction and stretch across the chest."),
      drill("lib_clap_pushups", "Explosive Clap Push-ups", "chest", "3 × 8 · crisp drive", "Pectorals, Triceps, Fast-Twitch Fibers", "Plyometric press driving powerfully off the floor to develop upper-body rate of force."),
      drill("lib_pseudo_planche", "Pseudo-Planche Push-ups", "chest", "3 × 8 · forward lean", "Anterior Deltoids, Upper Chest, Biceps Tendon", "Hands turned slightly out near the waist with shoulders leaned forward for heavy straight-arm/push demand."),
      drill("lib_typewriter_pushups", "Typewriter Push-ups", "chest", "3 × 8 · side-to-side", "Pectorals, Triceps, Scapular Stabilizers", "Hover low at the bottom of a wide push-up and glide smoothly from one hand to the other."),
      drill("lib_staggered_pushups", "Staggered Push-ups", "chest", "3 × 12 · alternate hands", "Pectorals, Triceps, Obliques", "One hand placed forward and one back to create asymmetrical pressing and core stabilization."),

      // --- Shoulders & Arms ---
      drill("lib_pike_pushups", "Pike Push-ups", "shoulders", "3 × 10 · crown to floor", "Anterior & Medial Deltoids, Triceps, Upper Traps", "Hips piked high in an inverted V to mimic an overhead press using pure bodyweight."),
      drill("lib_diamond_pushups", "Diamond Push-ups", "shoulders", "3 × 10 · elbows tucked", "Triceps Brachii, Inner Pectorals, Front Delts", "Thumbs and index fingers forming a diamond under the sternum for heavy triceps lockout."),
      drill("lib_dolphin_pushups", "Dolphin Push-ups", "shoulders", "3 × 10 · forearm press", "Deltoids, Serratus Anterior, Triceps", "From a forearm pike, rock forward and press smoothly over your wrists to build shoulder endurance."),
      drill("lib_dive_bombers", "Dive Bomber Push-ups", "shoulders", "3 × 8 · sweeping arc", "Deltoids, Triceps, Upper Chest, Thoracic Spine", "Swoop chest low from downward dog into upward dog and reverse along the same curved path."),
      drill("lib_bw_tricep_ext", "Bodyweight Tricep Extensions", "shoulders", "3 × 10 · forearms to floor", "Triceps Long Head, Core Bracing", "In a plank, lower elbows to the floor under control and press back up purely through elbow extension."),
      drill("lib_plank_downdog_press", "Plank-to-Down-Dog Shoulder Presses", "shoulders", "3 × 12 · active push", "Deltoids, Serratus Anterior, Upper Traps", "Press hips back into downward dog and shrug tall through the shoulders at the top of each rep."),
      drill("lib_shoulder_taps", "Plank Shoulder Taps", "shoulders", "3 × 20 · zero hip sway", "Deltoids, Scapular Stabilizers, Obliques", "Alternate tapping opposite shoulders from a high plank while locking hips square to the floor."),
      drill("lib_wall_handstand", "Wall Handstand Hold", "shoulders", "3 × 30s · stacked ribs", "Deltoids, Triceps, Traps, Midline", "Chest-to-wall or back-to-wall vertical hold pushing tall through the floor with ribs tucked."),

      // --- Back & Posterior ---
      drill("lib_superman_hold", "Superman Hold", "back", "3 × 30s · glutes braced", "Erector Spinae, Rear Delts, Glutes, Hamstrings", "Prone isometric extension lifting chest and legs slightly off the floor without neck strain."),
      drill("lib_prone_ytw", "Prone Y-T-W Raises", "back", "3 × 10 · 1s squeeze", "Lower Traps, Rhomboids, Rear Deltoids", "Lying face down, raise arms into Y, T, and W shapes to strengthen posture and scapular control."),
      drill("lib_reverse_snow_angels", "Reverse Snow Angels", "back", "3 × 12 · slow sweep", "Upper & Mid Back, Rear Deltoids, Rotator Cuff", "Sweep arms from overhead to hips while hovering prone, squeezing shoulder blades together."),
      drill("lib_swimmers", "Prone Swimmers", "back", "3 × 30s · alternating", "Erector Spinae, Posterior Delts, Glutes", "Alternating opposite arm and leg flutters from a prone position for posterior chain stamina."),
      drill("lib_single_leg_bridge", "Single-Leg Glute Bridges", "back", "3 × 12 / leg · level hips", "Glutes, Hamstrings, Lower Back", "Drive through one heel with the opposite knee tucked to isolate unilateral hip extension."),
      drill("lib_bird_dog", "Bird-Dog", "back", "3 × 12 / side · 2s reach", "Multifidus, Erector Spinae, Glutes, Core", "Extend opposite arm and leg from tabletop while keeping the lumbar spine completely neutral."),
      drill("lib_back_extensions", "Floor Back Extensions", "back", "3 × 14 · controlled lift", "Erector Spinae, Glutes, Upper Back", "Hands behind head, lift torso smoothly off the mat and pause briefly at peak contraction."),

      // --- Legs & Glutes ---
      drill("lib_bw_squats", "Bodyweight Squats", "legs", "3 × 15 · full depth", "Quadriceps, Glutes, Adductors", "Foundational bilateral knee and hip flexion keeping heels planted and chest proud."),
      drill("lib_sumo_squats", "Sumo Squats", "legs", "3 × 16 · toes turned out", "Adductors, Glutes, Quadriceps", "Wide stance with toes angled out 35–45° to target inner thighs and deep glute recruitment."),
      drill("lib_pulse_squats", "Pulse Squats", "legs", "3 × 14 · 2 pulses / rep", "Quadriceps, Glutes", "Stay below parallel for short controlled pulses to maximize muscular time under tension."),
      drill("lib_narrow_squats", "Narrow Squats", "legs", "3 × 16 · quad bias", "Quadriceps, Vastus Medialis, Glutes", "Feet hip-width or narrower to increase knee travel and isolate the front of the thighs."),
      drill("lib_jump_squats", "Jump Squats", "legs", "3 × 12 · soft landings", "Quadriceps, Glutes, Calves", "Explosive vertical jump out of the bottom of a squat, absorbing impact silently into the next rep."),
      drill("lib_split_squats", "Split Squats", "legs", "3 × 10 / leg · vertical torso", "Quadriceps, Glutes, Hip Flexors", "Stationary staggered stance lowering the back knee toward the floor with upright posture."),
      drill("lib_bulgarian_split", "Bulgarian Split Squats", "legs", "3 × 10 / leg · smooth tempo", "Quadriceps, Glutes, Hip Stabilizers", "Rear foot elevated on a chair or bench for deep single-leg strength and balance."),
      drill("lib_reverse_lunges", "Reverse Lunges", "legs", "3 × 12 / leg", "Glutes, Quadriceps, Hamstrings", "Step backward into a 90/90 lunge to reduce knee shear and load the front hip cleanly."),
      drill("lib_walking_lunges", "Walking Lunges", "legs", "3 × 16 · total steps", "Quadriceps, Glutes, Core Balance", "Continuous forward stepping lunges challenging unilateral drive and hip stability."),
      drill("lib_jump_lunges", "Jump Lunges", "legs", "3 × 14 · total reps", "Quadriceps, Glutes, Calves, Hip Flexors", "Alternating plyometric split-stance switches in midair for power and conditioning."),
      drill("lib_glute_bridges", "Glute Bridges", "legs", "3 × 18 · 2s squeeze", "Gluteus Maximus, Hamstrings", "Drive hips upward from supine until knees, hips, and shoulders align with a firm top squeeze."),
      drill("lib_squat_tempo_hold", "Squat Tempo Hold", "legs", "3 × 45s · isometric", "Quadriceps, Glutes, Adductors", "Hold the bottom or parallel squat position with active tension and controlled nasal breathing."),
      drill("lib_cossack_squats", "Cossack Squats", "legs", "3 × 10 · alternating", "Adductors, Quadriceps, Glutes, Ankle Mobility", "Deep lateral lunge shifting weight fully onto one heel while the opposite leg stays straight."),
      drill("lib_wall_sit", "Wall Sit", "legs", "3 × 45s · 90° knees", "Quadriceps, Glutes", "Isometric 90-degree hold with back flat against a wall for pure lower-body grit."),
      drill("lib_calf_raises", "Single-Leg Calf Raises", "legs", "3 × 15 / leg · 2s pause", "Gastrocnemius, Soleus, Ankle Stabilizers", "Full range heel raise on one foot with a brief pause at peak plantarflexion."),
      drill("lib_shrimp_squats", "Shrimp Squats", "legs", "3 × 6 / leg · controlled", "Quadriceps, Glutes, Balance", "Hold one ankle behind you and lower the knee gently to the floor on the standing leg."),

      // --- Core & Abs ---
      drill("lib_leg_raises", "Leg Raises", "core", "3 × 12 · controlled lower", "Lower Rectus Abdominis, Hip Flexors", "Lying flat, raise straight legs to vertical and lower slowly while pressing lower back into the mat."),
      drill("lib_russian_twists", "Russian Twists", "core", "3 × 24 · total reps", "Obliques, Transverse Abdominis, Hip Flexors", "Seated V-balance rotating the ribcage side to side with controlled torso tension."),
      drill("lib_plank", "Plank", "core", "3 × 45s · hollow brace", "Transverse Abdominis, Rectus Abdominis, Serratus", "Forearms on floor, squeeze glutes and tuck pelvis slightly to create a rigid straight line."),
      drill("lib_hollow_body", "Hollow Body Hold", "core", "3 × 30s · low back glued", "Rectus Abdominis, Transverse Abdominis, Hip Flexors", "Gymnastics banana hold pressing the lumbar spine flat into the floor with arms and legs extended."),
      drill("lib_side_planks", "Side Planks", "core", "3 × 30s / side", "Obliques, Quadratus Lumborum, Glute Medius", "Lateral forearm hold stacking hips and shoulders to build lateral spine stability."),
      drill("lib_v_ups", "V-Ups", "core", "3 × 12 · controlled snap", "Rectus Abdominis, Hip Flexors", "Simultaneously fold torso and straight legs upward to meet at the top in a crisp V shape."),
      drill("lib_dead_bug", "Dead Bug", "core", "3 × 12 / side · slow reach", "Transverse Abdominis, Deep Core Stabilizers", "Extend opposite arm and leg from supine tabletop without letting the lower back arch."),
      drill("lib_bicycle_crunches", "Bicycle Crunches", "core", "3 × 24 · controlled twist", "Obliques, Rectus Abdominis", "Bring opposite elbow toward knee in a deliberate tempo rather than rushing momentum."),
      drill("lib_flutter_kicks", "Flutter Kicks", "core", "3 × 30s · low back flat", "Lower Abs, Hip Flexors", "Small alternating vertical kicks a few inches above the floor with ribs knitted down."),
      drill("lib_toe_touches", "Toe Touches", "core", "3 × 16 · reach high", "Upper Rectus Abdominis", "Legs vertical, peel shoulder blades off the floor to tap toward your toes with control."),

      // --- Full Body & Conditioning ---
      drill("lib_mountain_climbers", "Mountain Climbers", "conditioning", "3 × 30 · total", "Core, Hip Flexors, Shoulders, Cardio", "Drive knees rapidly toward chest from a high plank while keeping hips level and shoulders stacked."),
      drill("lib_burpees", "Burpees", "conditioning", "3 × 10 · chest to floor", "Full Body, Chest, Quads, Cardiovascular Engine", "Drop to a push-up, snap feet forward, and finish with a crisp vertical jump."),
      drill("lib_bear_crawl", "Bear Crawl", "conditioning", "3 × 30s · knees 1\" up", "Shoulders, Core, Quads, Coordination", "Move opposite hand and foot together with knees hovering an inch above the floor."),
      drill("lib_inchworms", "Inchworms", "conditioning", "3 × 8 · walk out & back", "Hamstrings, Shoulders, Core", "Hinge at hips, walk hands out into a firm plank, and walk feet or hands back smoothly."),
      drill("lib_jumping_jacks", "Jumping Jacks", "conditioning", "3 × 40s · light rhythm", "Calves, Shoulders, Aerobic Conditioning", "Rhythmic full-body warm-up and active recovery drill on the balls of the feet."),
      drill("lib_high_knees", "High Knees", "conditioning", "3 × 30s · crisp arms", "Hip Flexors, Calves, Glutes, Cardio", "Rapid upright running in place driving knees to hip height with active arm swing."),
      drill("lib_sprawls", "Sprawls", "conditioning", "3 × 12 · athletic snap", "Hips, Core, Shoulders, Conditioning", "Fast athletic kick-back to high plank and snap back to a low squat stance without the push-up.")
    ];

    const PLAN_EXERCISE_NAMES = new Set(
      CURRICULUM.flatMap(d => d.tasks.map(t => t.name.trim().toLowerCase()))
    );

    /* =========================================================================
       2C. SKILLTREE TOPOLOGY & MASTERY TIERS
       ========================================================================= */
    const BENCHMARK_EXERCISE_ALIASES = {
      "max unbroken push-ups": "push-ups",
      "2-min bodyweight squats": "bodyweight squats",
      "max unbroken leg raises": "leg raises",
      "max plank hold": "plank"
    };

    const MASTERY_TIERS = [
      { id: "untrained",    label: "Untrained",    min: 0,  color: "rgba(255, 255, 255, 0.34)" },
      { id: "beginner",     label: "Beginner",     min: 1,  color: "#facc15" },
      { id: "intermediate", label: "Intermediate", min: 5,  color: "#34d399" },
      { id: "master",       label: "Master",       min: 10, color: "#f43f5e" },
      { id: "grandmaster",  label: "Grandmaster",  min: 20, color: "#a855f7" }
    ];

    function getMasteryTier(count) {
      const c = Number(count) || 0;
      if (c >= 20) return MASTERY_TIERS[4];
      if (c >= 10) return MASTERY_TIERS[3];
      if (c >= 5)  return MASTERY_TIERS[2];
      if (c >= 1)  return MASTERY_TIERS[1];
      return MASTERY_TIERS[0];
    }

    const SKILLTREE_TRUNK = { baseX: 600, baseY: 808, forkX: 600, forkY: 665 };

    const SKILLTREE_BOUGH_LABELS = [
      { cat: "chest",        label: "Chest & Push",   x: 165, y: 200 },
      { cat: "shoulders",    label: "Shoulders",      x: 365, y: 68  },
      { cat: "core",         label: "Core & Abs",     x: 545, y: 112 },
      { cat: "back",         label: "Back",           x: 705, y: 108 },
      { cat: "legs",         label: "Legs & Glutes",  x: 910, y: 92  },
      { cat: "conditioning", label: "Full Body",      x: 1095, y: 278 }
    ];

    const SKILLTREE_NODES = [
      // Chest & Push (9)
      { id: "lib_incline_pushups",    x: 315, y: 610, parent: null },
      { id: "lib_pushups",            x: 250, y: 530, parent: "lib_incline_pushups" },
      { id: "lib_wide_pushups",       x: 145, y: 485, parent: "lib_pushups" },
      { id: "lib_typewriter_pushups", x: 95,  y: 395, parent: "lib_wide_pushups" },
      { id: "lib_archer_pushups",     x: 125, y: 305, parent: "lib_typewriter_pushups" },
      { id: "lib_staggered_pushups",  x: 235, y: 430, parent: "lib_pushups" },
      { id: "lib_decline_pushups",    x: 200, y: 340, parent: "lib_staggered_pushups" },
      { id: "lib_pseudo_planche",     x: 225, y: 250, parent: "lib_decline_pushups" },
      { id: "lib_clap_pushups",       x: 150, y: 575, parent: "lib_pushups" },

      // Shoulders & Arms (8)
      { id: "lib_shoulder_taps",       x: 435, y: 515, parent: null },
      { id: "lib_plank_downdog_press", x: 385, y: 435, parent: "lib_shoulder_taps" },
      { id: "lib_pike_pushups",        x: 340, y: 345, parent: "lib_plank_downdog_press" },
      { id: "lib_dolphin_pushups",     x: 295, y: 255, parent: "lib_pike_pushups" },
      { id: "lib_dive_bombers",        x: 320, y: 170, parent: "lib_dolphin_pushups" },
      { id: "lib_wall_handstand",      x: 385, y: 110, parent: "lib_dive_bombers" },
      { id: "lib_diamond_pushups",     x: 405, y: 265, parent: "lib_pike_pushups" },
      { id: "lib_bw_tricep_ext",       x: 435, y: 185, parent: "lib_diamond_pushups" },

      // Core & Abs (10)
      { id: "lib_dead_bug",         x: 545, y: 555, parent: null },
      { id: "lib_plank",            x: 535, y: 465, parent: "lib_dead_bug" },
      { id: "lib_side_planks",      x: 485, y: 380, parent: "lib_plank" },
      { id: "lib_hollow_body",      x: 495, y: 290, parent: "lib_side_planks" },
      { id: "lib_leg_raises",       x: 555, y: 365, parent: "lib_plank" },
      { id: "lib_flutter_kicks",    x: 545, y: 265, parent: "lib_leg_raises" },
      { id: "lib_v_ups",            x: 515, y: 165, parent: "lib_flutter_kicks" },
      { id: "lib_russian_twists",   x: 605, y: 410, parent: "lib_plank" },
      { id: "lib_bicycle_crunches", x: 600, y: 305, parent: "lib_russian_twists" },
      { id: "lib_toe_touches",      x: 575, y: 195, parent: "lib_bicycle_crunches" },

      // Back & Posterior (7)
      { id: "lib_bird_dog",            x: 660, y: 555, parent: null },
      { id: "lib_superman_hold",       x: 675, y: 460, parent: "lib_bird_dog" },
      { id: "lib_back_extensions",     x: 665, y: 355, parent: "lib_superman_hold" },
      { id: "lib_swimmers",            x: 655, y: 245, parent: "lib_back_extensions" },
      { id: "lib_single_leg_bridge",   x: 685, y: 150, parent: "lib_swimmers" },
      { id: "lib_prone_ytw",           x: 730, y: 370, parent: "lib_superman_hold" },
      { id: "lib_reverse_snow_angels", x: 720, y: 260, parent: "lib_prone_ytw" },

      // Legs & Glutes (16)
      { id: "lib_glute_bridges",    x: 780,  y: 580, parent: null },
      { id: "lib_bw_squats",        x: 825,  y: 495, parent: "lib_glute_bridges" },
      { id: "lib_calf_raises",      x: 905,  y: 535, parent: "lib_glute_bridges" },
      { id: "lib_sumo_squats",      x: 795,  y: 395, parent: "lib_bw_squats" },
      { id: "lib_cossack_squats",   x: 785,  y: 295, parent: "lib_sumo_squats" },
      { id: "lib_narrow_squats",    x: 855,  y: 395, parent: "lib_bw_squats" },
      { id: "lib_pulse_squats",     x: 850,  y: 295, parent: "lib_narrow_squats" },
      { id: "lib_squat_tempo_hold", x: 830,  y: 200, parent: "lib_pulse_squats" },
      { id: "lib_wall_sit",         x: 785,  y: 125, parent: "lib_squat_tempo_hold" },
      { id: "lib_jump_squats",      x: 905,  y: 215, parent: "lib_pulse_squats" },
      { id: "lib_reverse_lunges",   x: 915,  y: 435, parent: "lib_bw_squats" },
      { id: "lib_walking_lunges",   x: 935,  y: 340, parent: "lib_reverse_lunges" },
      { id: "lib_jump_lunges",      x: 970,  y: 245, parent: "lib_walking_lunges" },
      { id: "lib_split_squats",     x: 975,  y: 475, parent: "lib_bw_squats" },
      { id: "lib_bulgarian_split",  x: 1015, y: 390, parent: "lib_split_squats" },
      { id: "lib_shrimp_squats",    x: 1055, y: 305, parent: "lib_bulgarian_split" },

      // Full Body & Conditioning (7)
      { id: "lib_jumping_jacks",     x: 885,  y: 645, parent: null },
      { id: "lib_high_knees",        x: 980,  y: 665, parent: "lib_jumping_jacks" },
      { id: "lib_inchworms",         x: 995,  y: 585, parent: "lib_jumping_jacks" },
      { id: "lib_bear_crawl",        x: 1085, y: 560, parent: "lib_inchworms" },
      { id: "lib_mountain_climbers", x: 1065, y: 480, parent: "lib_inchworms" },
      { id: "lib_sprawls",           x: 1120, y: 415, parent: "lib_mountain_climbers" },
      { id: "lib_burpees",           x: 1115, y: 330, parent: "lib_sprawls" }
    ];

    const DRILL_MAP = new Map(DRILL_LIBRARY.map(d => [d.id, d]));
    const SKILLTREE_NODE_MAP = new Map(SKILLTREE_NODES.map(n => [n.id, n]));
    const SKILLTREE_CHILDREN_MAP = new Map();
    SKILLTREE_NODES.forEach(n => {
      if (n.parent) {
        if (!SKILLTREE_CHILDREN_MAP.has(n.parent)) SKILLTREE_CHILDREN_MAP.set(n.parent, []);
        SKILLTREE_CHILDREN_MAP.get(n.parent).push(n.id);
      }
    });


/* Infer a concise muscle/movement tag for any exercise (Wave 2 cards) */
export function inferExerciseCategory(name) {
  const raw = String(name || "").trim().toLowerCase();
  if (!raw) return "Full Body";
  const hit = DRILL_LIBRARY.find(d => d.name.trim().toLowerCase() === raw);
  if (hit) return DRILL_CATEGORY_MAP[hit.category] || hit.category;
  if (/push|dip|planche|chest|pike|diamond|pseudo/.test(raw)) return "Push";
  if (/pull|chin|row|hang|lever|muscle/.test(raw)) return "Pull";
  if (/squat|lunge|pistol|calf|glute|jump|leg|hamstring|nordic/.test(raw)) return "Legs";
  if (/plank|hollow|twist|raise|crunch|sit|core|ab|dragon|v-up|l-sit/.test(raw)) return "Core";
  if (/stretch|mob|bridge|wrist|shoulder|hip|foam|yoga/.test(raw)) return "Mobility";
  if (/burpee|jack|mountain|sprint|bear|cardio|high knee/.test(raw)) return "Conditioning";
  return "Full Body";
}

export {
  dayKey,
  PALETTE,
  VIBE_RANK,
  CURRICULUM,
  DRILL_CATEGORIES,
  DRILL_CATEGORY_MAP,
  DRILL_LIBRARY,
  PLAN_EXERCISE_NAMES,
  BENCHMARK_EXERCISE_ALIASES,
  MASTERY_TIERS,
  getMasteryTier,
  SKILLTREE_TRUNK,
  SKILLTREE_BOUGH_LABELS,
  SKILLTREE_NODES,
  DRILL_MAP,
  SKILLTREE_NODE_MAP,
  SKILLTREE_CHILDREN_MAP,
};
