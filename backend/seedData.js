/* Initial dynamic database seed records (merged safely on startup) */

const INITIAL_WORKOUTS = [
    {
        id: 'hiit-burn',
        name: 'Fat Burning HIIT Blast',
        category: 'cardio',
        difficulty: 'Medium',
        icon: '🔥',
        image: 'images/fat_burn_hiit.png',
        description: 'High-intensity interval program designed to peak heart rate and maximize lipid oxidation.',
        steps: [
            { title: 'Jumping Jacks Warmup', desc: 'Maintain upright posture, jump legs apart while clapping hands overhead.', duration: 180, graphic: '🏃‍♂️', image: 'images/jumping_jacks.png' },
            { title: 'High Knees Sprint', desc: 'Drive knees up towards chest in a rapid running motion. Pump your arms.', duration: 240, graphic: '🔥', image: 'images/high_knees.png' },
            { title: 'Bodyweight Squats', desc: 'Lower hips backward while keeping spine flat and chest upright. Press through heels.', duration: 240, graphic: '🏋️‍♂️', image: 'images/bodyweight_squats.png' },
            { title: 'Burpee Finisher', desc: 'Drop to plank, perform push-up, jump feet in, and leap explosively.', duration: 240, graphic: '⚡', image: 'images/burpees.png' }
        ]
    },
    {
        id: 'tabata-shred',
        name: '10-Min Tabata Finisher',
        category: 'cardio',
        difficulty: 'Hard',
        icon: '⚡',
        image: 'images/tabata_finisher.png',
        description: 'Ultra-fast fat burn with high-intensity work loops to accelerate metabolic rate.',
        steps: [
            { title: 'Jogging On The Spot', desc: 'Light rhythmic jogging to warm up ankles, knees, and hips.', duration: 150, graphic: '🏃', image: 'images/high_knees.png' },
            { title: 'Mountain Climbers', desc: 'Drive knees to chest rapidly from a strong push-up plank posture.', duration: 150, graphic: '🧗', image: 'images/mountain_climbers.png' },
            { title: 'Squat Jumps', desc: 'Perform squat, explode upward, land softly and repeat with control.', duration: 150, graphic: '🦘', image: 'images/squat_jumps.jpg' },
            { title: 'Shadow Boxing', desc: 'Throw rapid jabs and crosses to engage upper torso and shoulders.', duration: 150, graphic: '🥊', image: 'images/shadow_boxing.jpg' }
        ]
    },
    {
        id: 'low-impact-cardio',
        name: 'Low-Impact Cardio Endurance',
        category: 'cardio',
        difficulty: 'Easy',
        icon: '💓',
        image: 'images/low_impact_cardio.jpg',
        description: 'Joint-friendly steady cardio routine ideal for building stamina without high impact.',
        steps: [
            { title: 'Brisk March in Place', desc: 'Swing arms naturally and lift knees steadily at a brisk pace.', duration: 180, graphic: '🚶', image: 'images/high_knees.png' },
            { title: 'Step-Out Side Jacks', desc: 'Step one foot out at a time while raising arms overhead without jumping.', duration: 180, graphic: '🌟', image: 'images/low_impact_cardio.jpg' },
            { title: 'Standing Knee Drives', desc: 'Pull opposite elbow toward raised knee in controlled alternating reps.', duration: 180, graphic: '🦵', image: 'images/jumping_jacks.png' },
            { title: 'Tempo Shadow Boxing', desc: 'Maintain light footwork while throwing rhythmic straight punches.', duration: 180, graphic: '🥊', image: 'images/shadow_boxing.jpg' }
        ]
    },
    {
        id: 'power-sculpt',
        name: 'Full Body Power Sculpt',
        category: 'strength',
        difficulty: 'Hard',
        icon: '🏋️',
        image: 'images/power_sculpt.png',
        description: 'Hypertrophy-focused bodyweight workout tailored to building lean skeletal muscle density.',
        steps: [
            { title: 'Dynamic Leg Swings', desc: 'Swing legs forward and back to loosen hips and hamstrings.', duration: 180, graphic: '🦵', image: 'images/leg_swings.jpg' },
            { title: 'Push-up Variations', desc: 'Keep core engaged, lower chest to floor, push up. Scale to knees if needed.', duration: 240, graphic: '💪', image: 'images/pushups.png' },
            { title: 'Static Wall Sit', desc: 'Hold squat position with back pressed flat against wall to load quadriceps.', duration: 240, graphic: '🧱', image: 'images/wall_sit.png' },
            { title: 'Plank Shoulder Taps', desc: 'Hold push-up board position and tap opposite shoulder without rotating hips.', duration: 240, graphic: '🛡️', image: 'images/plank_taps.png' }
        ]
    },
    {
        id: 'upper-posture',
        name: 'Upper Body & Posture Builder',
        category: 'strength',
        difficulty: 'Medium',
        icon: '💪',
        image: 'images/pushups.png',
        description: 'Targets chest, shoulders, triceps, and upper back muscles to improve strength and posture.',
        steps: [
            { title: 'Upper Body Warmup', desc: 'Perform controlled shoulder rotations and athletic posture activation.', duration: 120, graphic: '🔄', image: 'images/power_sculpt.png' },
            { title: 'Controlled Push-ups', desc: 'Lower chest slowly for 3 seconds, press up explosively with elbows tucked.', duration: 210, graphic: '💪', image: 'images/pushups.png' },
            { title: 'Plank Shoulder Taps', desc: 'Brace abs tightly and alternate touching each shoulder cleanly.', duration: 180, graphic: '🛡️', image: 'images/plank_taps.png' },
            { title: 'Hollow Body Back & Core Lock', desc: 'Keep ribs tucked and arms extended overhead for full trunk stabilization.', duration: 180, graphic: '📐', image: 'images/hollow_hold.jpg' }
        ]
    },
    {
        id: 'lower-leg-toner',
        name: 'Lower Body Leg & Glute Toner',
        category: 'strength',
        difficulty: 'Medium',
        icon: '🦵',
        image: 'images/reverse_lunges.jpg',
        description: 'Sculpt quads, hamstrings, and glutes using progressive bodyweight tension.',
        steps: [
            { title: 'Deep Bodyweight Squats', desc: 'Sit hips back below parallel while keeping chest lifted and knees aligned.', duration: 240, graphic: '🏋️‍♂️', image: 'images/bodyweight_squats.png' },
            { title: 'Alternating Reverse Lunges', desc: 'Step backward smoothly until both knees reach 90 degrees, drive up.', duration: 210, graphic: '🚶‍♂️', image: 'images/reverse_lunges.jpg' },
            { title: 'Isometric Wall Sit', desc: 'Maintain 90-degree knee bend pressed firmly against a flat wall.', duration: 180, graphic: '🧱', image: 'images/wall_sit.png' },
            { title: 'Glute Bridge Raise', desc: 'Drive hips up through heels and squeeze glutes cleanly at the top.', duration: 180, graphic: '🌉', image: 'images/glute_bridge.jpg' }
        ]
    },
    {
        id: 'core-carve',
        name: 'Abs & Core Sculptor',
        category: 'core',
        difficulty: 'Medium',
        icon: '🎯',
        image: 'images/abs_core_sculptor.png',
        description: 'Concentrated stabilization and rotational movements targeting transverse abdominis and obliques.',
        steps: [
            { title: 'Standing Hip & Core Warmup', desc: 'Perform dynamic leg swings to loosen hip flexors before floor ab work.', duration: 150, graphic: '🦵', image: 'images/leg_swings.jpg' },
            { title: 'Bicycle Crunches', desc: 'Touch elbow to opposite knee in slow, controlled crunching movements.', duration: 210, graphic: '🚴', image: 'images/bicycle_crunches.jpg' },
            { title: 'Russian Twists', desc: 'Sit in V-shape, rotate torso side to side keeping spine neutral.', duration: 210, graphic: '🔄', image: 'images/russian_twists.jpg' },
            { title: 'Hollow Body Hold', desc: 'Hover shoulder blades and heels slightly off floor while pressing lower back down.', duration: 150, graphic: '📐', image: 'images/hollow_hold.jpg' }
        ]
    },
    {
        id: 'core-stability',
        name: 'Anti-Rotation Core Stability',
        category: 'core',
        difficulty: 'Easy',
        icon: '🛡️',
        image: 'images/core_stability.jpg',
        description: 'Spine-safe core endurance session designed to build deep trunk stability.',
        steps: [
            { title: 'Hollow Body Stabilization', desc: 'Keep lower back glued to mat with ribs tucked and legs extended.', duration: 180, graphic: '📐', image: 'images/hollow_hold.jpg' },
            { title: 'Forearm Plank Hold', desc: 'Form a straight line from head to heels and breathe steadily.', duration: 180, graphic: '🪵', image: 'images/core_stability.jpg' },
            { title: 'Mountain Climber Slow Control', desc: 'Pull knees toward chest deliberately without letting hips bounce.', duration: 180, graphic: '🧗', image: 'images/mountain_climbers.png' },
            { title: 'Plank Shoulder Taps', desc: 'Tap opposite shoulder with minimal hip sway to challenge anti-rotation.', duration: 180, graphic: '🛡️', image: 'images/plank_taps.png' }
        ]
    },
    {
        id: 'yoga-flex',
        name: 'Deep Stretch & Yoga Flow',
        category: 'flex',
        difficulty: 'Easy',
        icon: '🕊️',
        image: 'images/yoga_flow.png',
        description: 'Vinyasa movements focused on thoracic spine mobility, flexibility, and breathing sync.',
        steps: [
            { title: 'Sun Salutation Yoga Flow', desc: 'Move smoothly through yoga poses linking deep nasal inhales and exhales.', duration: 240, graphic: '🧘', image: 'images/yoga_flow.png' },
            { title: 'Deep Lunge Thoracic Opener', desc: 'Sink into a long lunge and open chest upward to lengthen hip flexors.', duration: 240, graphic: '🌅', image: 'images/morning_mobility.jpg' },
            { title: 'Supine Glute & Spine Release', desc: 'Press into a gentle bridge to open front hips and release lower back tension.', duration: 240, graphic: '🌉', image: 'images/glute_bridge.jpg' },
            { title: 'Full Body Lengthening Hold', desc: 'Extend arms overhead and lengthen spine calmly with slow breathing.', duration: 240, graphic: '🕊️', image: 'images/hollow_hold.jpg' }
        ]
    },
    {
        id: 'morning-mobility',
        name: 'Morning Mobility & Recovery',
        category: 'mobility',
        difficulty: 'Easy',
        icon: '🌅',
        image: 'images/morning_mobility.jpg',
        description: 'Gentle joint lubrication and posture reset ideal for mornings or active rest days.',
        steps: [
            { title: 'Standing Dynamic Leg Swings', desc: 'Gently mobilize hip joints forward and back with relaxed posture.', duration: 150, graphic: '🦵', image: 'images/leg_swings.jpg' },
            { title: 'World Greatest Stretch', desc: 'Step into a deep lunge and rotate torso open toward the front knee.', duration: 210, graphic: '🌍', image: 'images/morning_mobility.jpg' },
            { title: 'Controlled Reverse Lunge Stretch', desc: 'Lower smoothly into a lunge to activate glutes and stretch rear quads.', duration: 180, graphic: '🚶‍♂️', image: 'images/reverse_lunges.jpg' },
            { title: 'Mindful Yoga Cooldown', desc: 'Finish with slow restorative yoga breathing to reset nervous system.', duration: 180, graphic: '🌬️', image: 'images/yoga_flow.png' }
        ]
    }
];

const INITIAL_RECIPES = [
    {
        id: 'rec-1',
        name: 'Loaded Avocado Chicken & Rice Bowl',
        category: 'Underweight',
        emoji: '🥑',
        image: 'images/avocado_bowl.png',
        desc: 'Rich protein and healthy monounsaturated lipids to support calorie surplus demands and muscle growth.',
        calories: 620,
        prepTime: '20 mins',
        macros: { carbs: 55, protein: 38, fats: 24 },
        ingredients: [
            '150g grilled chicken breast',
            '1 cup cooked brown rice',
            '1/2 medium ripe avocado',
            '2 tbsp extra virgin olive oil dressing',
            '1/4 cup sweet corn & black beans'
        ],
        instructions: [
            'Season chicken breast with garlic, paprika, sea salt, and olive oil.',
            'Grill chicken over medium-high heat for 6-8 minutes per side until golden.',
            'Assemble warm brown rice, sliced avocado, black beans, and diced grilled chicken in a wide bowl.',
            'Drizzle olive oil dressing on top and serve warm.'
        ]
    },
    {
        id: 'rec-2',
        name: 'Peanut Butter Granola Oat Bars',
        category: 'Underweight',
        emoji: '🥜',
        image: 'images/peanut_butter_oats.png',
        desc: 'Calorically dense complex carbohydrates and healthy lipids for easy high-energy intake between meals.',
        calories: 380,
        prepTime: '15 mins',
        macros: { carbs: 42, protein: 12, fats: 18 },
        ingredients: [
            '1.5 cups rolled oats',
            '1/2 cup organic creamy peanut butter',
            '1/4 cup pure raw honey',
            '1 tbsp chia seeds',
            '2 tbsp dark chocolate chips'
        ],
        instructions: [
            'Melt peanut butter and honey together in a bowl until smooth.',
            'Stir in rolled oats, chia seeds, and chocolate chips until evenly coated.',
            'Press firmly into a baking pan lined with parchment paper.',
            'Refrigerate for 1 hour to set, then cut into dense energy bars.'
        ]
    },
    {
        id: 'rec-3',
        name: 'Crispy Lemon Quinoa Salmon Plate',
        category: 'Normal',
        emoji: '🍣',
        image: 'images/salmon_quinoa.png',
        desc: 'High Omega-3 salmon paired with complete plant proteins from quinoa for clean energy and heart health.',
        calories: 450,
        prepTime: '25 mins',
        macros: { carbs: 35, protein: 32, fats: 15 },
        ingredients: [
            '130g Atlantic salmon fillet',
            '3/4 cup cooked organic quinoa',
            '1 cup steamed asparagus spears',
            'Squeeze of fresh lemon juice',
            '1 tbsp olive oil & garlic'
        ],
        instructions: [
            'Sear salmon fillet skin-side down in a skillet with olive oil for 4 minutes, flip and cook 3 minutes.',
            'Fluff cooked quinoa with lemon zest and chopped dill.',
            'Steam asparagus spears until tender-crisp.',
            'Serve hot salmon over fluffy quinoa alongside steamed asparagus.'
        ]
    },
    {
        id: 'rec-4',
        name: 'Greek Yogurt Double Berry Parfait',
        category: 'Normal',
        emoji: '🍓',
        image: 'images/berry_parfait.png',
        desc: 'Probiotic-rich Greek yogurt layered with antioxidants to boost gut microbiome and post-workout recovery.',
        calories: 260,
        prepTime: '10 mins',
        macros: { carbs: 28, protein: 18, fats: 4 },
        ingredients: [
            '200g plain low-fat Greek yogurt',
            '1/2 cup organic raspberries & blueberries',
            '1 tbsp hemp seeds / chia seeds',
            '1 tsp raw organic maple syrup'
        ],
        instructions: [
            'Spoon half of the Greek yogurt into a glass parfait container.',
            'Add a thick layer of fresh raspberries, blueberries, and hemp seeds.',
            'Top with remaining yogurt, fresh berries, and a gentle drizzle of maple syrup.'
        ]
    },
    {
        id: 'rec-5',
        name: 'Zucchini Noodle Turkey Bolognese',
        category: 'Overweight',
        emoji: '🍝',
        image: 'images/turkey_bolognese.png',
        desc: 'Ultra-low glycemic zoodle pasta alternative lowering caloric load while supplying lean muscle-building protein.',
        calories: 310,
        prepTime: '20 mins',
        macros: { carbs: 18, protein: 28, fats: 10 },
        ingredients: [
            '2 medium zucchinis (freshly spiralized)',
            '120g extra-lean ground turkey breast',
            '1/2 cup low-sodium marinara sauce',
            '1 clove garlic minced & fresh basil'
        ],
        instructions: [
            'Brown lean ground turkey breast with minced garlic in a non-stick skillet.',
            'Add low-sodium marinara sauce and simmer gently for 5 minutes.',
            'Flash saute spiralized zucchini noodles for 2 minutes to retain crunch.',
            'Ladle turkey bolognese over zoodles and garnish with fresh basil leaves.'
        ]
    },
    {
        id: 'rec-6',
        name: 'Citrus Edamame & Organic Tofu Salad',
        category: 'Overweight',
        emoji: '🥗',
        image: 'images/edamame_tofu_salad.png',
        desc: 'Phyto-nutrient rich plant power keeping calorie intake low while providing high volume satiety.',
        calories: 240,
        prepTime: '12 mins',
        macros: { carbs: 16, protein: 18, fats: 8 },
        ingredients: [
            '150g firm organic tofu (cubed)',
            '1/2 cup steamed edamame beans',
            '2 cups mixed baby spinach & arugula',
            '1 tbsp fresh citrus vinaigrette'
        ],
        instructions: [
            'Pan-sear firm tofu cubes until light golden brown on all sides.',
            'Toss fresh spinach, arugula, and shelled edamame in a salad bowl.',
            'Top with warm seared tofu and drizzle light citrus vinaigrette.'
        ]
    }
];

const INITIAL_TIPS = [
    {
        id: 'tip-hydration',
        icon: 'droplet',
        title: 'Precision Hydration Goal',
        category: 'All',
        formulaType: 'hydration',
        baseDesc: 'Dehydration lowers metabolic efficiency and impairs cognitive function. Water needs scale directly with body weight.'
    },
    {
        id: 'tip-protein',
        icon: 'dumbbell',
        title: 'Daily Protein Scaling',
        category: 'All',
        formulaType: 'protein',
        baseDesc: 'Protein intake is essential for repairing muscle tissue and maximizing metabolic thermogenesis during weight management.'
    },
    {
        id: 'tip-surplus',
        icon: 'flame',
        title: 'Caloric Surplus & Energy Management',
        category: 'Underweight',
        formulaType: 'surplus',
        baseDesc: 'When adding lean mass, target a steady caloric surplus of 300-500 kcal per day derived from nutrient-dense whole food sources.'
    },
    {
        id: 'tip-satiety',
        icon: 'shield-check',
        title: 'Volume Eating & Satiety Signaling',
        category: 'Overweight',
        formulaType: 'satiety',
        baseDesc: 'Prioritize low energy density, high volume foods (cruciferous vegetables, leafy greens) to expand gastric volume and trigger satiety hormones early.'
    },
    {
        id: 'tip-sleep',
        icon: 'moon',
        title: 'Sleep & Leptin/Ghrelin Regulation',
        category: 'All',
        formulaType: 'static',
        baseDesc: 'Restricting sleep under 7 hours per night increases ghrelin (hunger hormone) by up to 28% and triggers intense carbohydrate cravings.'
    },
    {
        id: 'tip-timing',
        icon: 'zap',
        title: 'Nutrient Timing & Workout Fueling',
        category: 'Normal',
        formulaType: 'timing',
        baseDesc: 'Consume 20-30g of fast-digesting protein and moderate complex carbs within 60 minutes post-workout to accelerate muscle glycogen recovery.'
    },
    {
        id: 'tip-fiber',
        icon: 'carrot',
        title: 'Fiber Milestone by Weight & Calorie Tier',
        category: 'All',
        formulaType: 'fiber',
        baseDesc: 'Aim for 14 grams of dietary fiber per 1,000 kcal consumed to maintain healthy digestive motility and regulate blood glucose spikes.'
    }
];

const INITIAL_QUOTES = [
    {
        id: 'q-1',
        text: 'Your body hears everything your mind says. Keep it positive, keep active, and stay hydrated.',
        author: 'NutriBMI Coach',
        category: 'All'
    },
    {
        id: 'q-2',
        text: 'Consistency beats intensity. Small daily hydration and nutrition wins compound into lifelong vitality.',
        author: 'Metabolic Wellness Lab',
        category: 'Normal'
    },
    {
        id: 'q-3',
        text: 'Fuel your muscles with intention—every nutrient-dense meal is a building block for stronger lean mass.',
        author: 'Strength & Hypertrophy Guide',
        category: 'Underweight'
    },
    {
        id: 'q-4',
        text: 'Progress is measured by sustainable habits, not overnight perfection. Stay hydrated and keep moving forward.',
        author: 'Cardio Metabolic Institute',
        category: 'Overweight'
    },
    {
        id: 'q-5',
        text: 'Take care of your body. It is the only place you have to live and thrive every single day.',
        author: 'Jim Rohn',
        category: 'All'
    }
];

const INITIAL_FOODS = [
    {
        key: 'chicken',
        label: 'Grilled Chicken',
        icon: '🍗',
        name: 'Organic Grilled Chicken Breast',
        grade: 'Grade A (High Protein)',
        calPerGram: 1.65,
        proteinPerGram: 0.31,
        carbsPerGram: 0.0,
        fatsPerGram: 0.036,
        tip: 'Premium lean protein source! Ideal for maintaining skeletal tissues and muscle mass.'
    },
    {
        key: 'avocado',
        label: 'Avocado Toast',
        icon: '🥑',
        name: 'Creamy Avocado Toast',
        grade: 'Grade A- (Healthy Fats)',
        calPerGram: 2.5,
        proteinPerGram: 0.05,
        carbsPerGram: 0.28,
        fatsPerGram: 0.15,
        tip: 'Rich in good monounsaturated lipids. Supports heart health and lowers bad cholesterol.'
    },
    {
        key: 'salmon',
        label: 'Baked Salmon',
        icon: '🐟',
        name: 'Atlantic Baked Salmon Plate',
        grade: 'Grade A (Omega-3 Heavy)',
        calPerGram: 2.08,
        proteinPerGram: 0.22,
        carbsPerGram: 0.0,
        fatsPerGram: 0.13,
        tip: 'Heavy in Omega-3 fatty acids and complete essential amino acids. Excellent anti-inflammatory option.'
    },
    {
        key: 'salad',
        label: 'Brown Rice Bowl',
        icon: '🥗',
        name: 'Starchy Brown Rice & Tofu Bowl',
        grade: 'Grade B+ (Fiber Balanced)',
        calPerGram: 1.12,
        proteinPerGram: 0.08,
        carbsPerGram: 0.21,
        fatsPerGram: 0.02,
        tip: 'Highly-fibrous vegetarian complex carbs. Releases sustained steady energy outputs.'
    },
    {
        key: 'fruits',
        label: 'Fresh Fruit Bowl',
        icon: '🍎',
        name: 'Fresh Mixed Fruit Salad',
        grade: 'Grade B (Vitamins Heavy)',
        calPerGram: 0.52,
        proteinPerGram: 0.008,
        carbsPerGram: 0.12,
        fatsPerGram: 0.003,
        tip: 'Vitamin C packed antioxidant meal. Encourages healthy immune metrics.'
    }
];

module.exports = {
    INITIAL_WORKOUTS,
    INITIAL_RECIPES,
    INITIAL_TIPS,
    INITIAL_QUOTES,
    INITIAL_FOODS
};
