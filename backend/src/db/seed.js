import { query, queryOne, setConfig, closePool } from './pool.js';
import { runMigrations } from './migrate.js';
import { hashPassword } from '../middleware/auth.js';
import { todayIso, daysAgoIso, daysAheadIso, nowUtcStamp } from '../utils/format.js';

const EXERCISES = [
  ['Ab Crunch', 'Library', 'Core', 'Repetitions', 'Bodyweight', ['Abs', 'Core'], ['Core'], 'Beginner', 'core', 5.5,
    ['Lie flat on your back with knees bent and feet flat on the floor.', 'Place hands lightly behind your head without pulling your neck.', 'Curl your shoulders toward your pelvis while exhaling.', 'Lower slowly with control and repeat for prescribed reps.']],
  ['Adductors Stretch', 'Library', 'Flexibility', 'Duration', 'Mat', ['Inner Thigh', 'Hips'], ['Legs'], 'Beginner', 'stretch', 3.0,
    ['Sit tall with soles of your feet pressed together.', 'Hold your ankles and let your knees drop outward gently.', 'Hinge forward slightly at the hips keeping a neutral spine.', 'Hold for 30–45 seconds while breathing steadily.']],
  ['Barbell Overhead Press (Front)', 'Library', 'Strength', 'Repetitions, Weight', 'Barbell', ['Shoulders', 'Triceps'], ['Upper Body'], 'Intermediate', 'shoulders', 7.5,
    ['Unrack the barbell at collarbone height with hands just outside shoulders.', 'Brace your core and squeeze glutes to stabilize your torso.', 'Press the bar straight overhead until arms lock out smoothly.', 'Lower under control back to the upper chest.']],
  ['Bear Crawl', 'Library', 'Conditioning', 'Duration, Distance', 'Bodyweight', ['Core', 'Shoulders', 'Quads'], ['Full Body'], 'Intermediate', 'cardio', 9.0,
    ['Start on all fours with knees hovering 2 inches off the floor.', 'Move right hand and left foot forward simultaneously.', 'Keep hips level and core tightly braced throughout.', 'Alternate sides smoothly for the target duration or distance.']],
  ['Bent Over Barbell Row', 'Library', 'Strength', 'Repetitions, Weight', 'Barbell', ['Lats', 'Mid Back', 'Biceps'], ['Back'], 'Intermediate', 'back', 8.0,
    ['Stand hip-width apart holding the barbell with an overhand grip.', 'Hinge at the hips until your torso is at roughly 45 degrees.', 'Pull the barbell toward your lower ribcage driving elbows back.', 'Squeeze shoulder blades together, then lower with control.']],
  ['Body weight Alternating Jump Lunge', 'Library', 'Plyometrics', 'Repetitions', 'Bodyweight', ['Calves', 'Hamstrings', 'Quadriceps'], ['Glutes', 'Legs'], 'Intermediate', 'legs', 10.5,
    ["When you're in the lunge position, keep your legs, knees and body all at 90 degrees.", 'When you jump, you land with a soft knee right back into the lunge position with your upper body over top of the hips.', 'Drive through the front heel and swing opposite arms for balance.', 'Switch legs mid-air and absorb landing quietly.']],
  ['Body Weight Squat', 'Library', 'Strength', 'Repetitions', 'Bodyweight', ['Quadriceps', 'Glutes', 'Hamstrings'], ['Legs'], 'Beginner', 'legs', 7.0,
    ['Stand with feet shoulder-width apart and toes slightly turned out.', 'Sit hips back and down keeping your chest lifted.', 'Lower until thighs are at least parallel to the floor.', 'Press through mid-foot to stand back up tall.']],
  ['Cable Biceps Curl', 'Library', 'Strength', 'Repetitions, Weight', 'Cable Station', ['Arms', 'Biceps'], ['Arms'], 'Beginner', 'arms', 6.0,
    ['Stand in front of a cable machine with your feet shoulder-width apart.', 'Adjust the cable pulley to the lowest position.', 'Stand upright with your back straight, shoulders back, and core engaged.', 'Your elbows should be close to your sides, with tension on the cable as you curl upward.']],
  ['Cable Triceps Extension', 'Library', 'Strength', 'Repetitions, Weight', 'Cable Station', ['Triceps', 'Arms'], ['Arms'], 'Beginner', 'arms', 6.0,
    ['Attach a rope or straight bar to a high cable pulley.', 'Keep elbows tucked close to your torso.', 'Extend arms downward until fully straight, squeezing triceps.', 'Slowly return to 90 degrees keeping tension on the rope.']],
  ['Band Front Plank with Single Arm Reach', 'Library', 'Core', 'Duration, Weight', 'Resistance Band', ['Core', 'Shoulders', 'Glutes'], ['Core', 'Upper Body'], 'Intermediate', 'core', 6.5,
    ['Set up in a forearm plank holding light band tension.', 'Keep hips square and glutes locked.', 'Slowly extend one arm forward against the band resistance.', 'Return and alternate without letting hips rotate.']],
  ['Barbell Back Squat', 'Library', 'Strength', 'Repetitions, Weight', 'Barbell', ['Quadriceps', 'Glutes', 'Core'], ['Legs'], 'Advanced', 'legs', 9.0,
    ['Position the bar across your upper traps with a firm grip.', 'Brace your core before descending by breaking at hips and knees.', 'Hit depth while keeping knees tracking over toes.', 'Drive upward explosively through the entire foot.']],
  ['Bench Press (Flat Barbell)', 'Library', 'Strength', 'Repetitions, Weight', 'Barbell', ['Chest', 'Triceps', 'Front Delts'], ['Chest'], 'Intermediate', 'chest', 7.5,
    ['Lie flat with eyes under the bar and shoulder blades retracted.', 'Grip slightly wider than shoulder-width and unrack.', 'Lower the bar to mid-chest with elbows around 45 degrees.', 'Press up until arms are locked while keeping feet planted.']],
  ['Bulgarian Split Squat', 'Library', 'Strength', 'Repetitions, Weight', 'Dumbbells', ['Quadriceps', 'Glutes', 'Balance'], ['Legs'], 'Intermediate', 'legs', 8.5,
    ['Place rear foot elevated on a bench behind you.', 'Hold dumbbells at your sides and stand tall.', 'Lower straight down until front thigh is parallel to floor.', 'Drive through front heel to stand back up.']],
  ['Cable Chest Fly', 'Library', 'Strength', 'Repetitions, Weight', 'Cable Station', ['Chest', 'Front Delts'], ['Chest'], 'Beginner', 'chest', 6.0,
    ['Set pulleys to chest height and step forward into a staggered stance.', 'Maintain a slight bend in both elbows.', 'Bring hands together in front of your sternum squeezing pecs.', 'Open arms slowly until you feel a controlled chest stretch.']],
  ['Cable Lateral Raise', 'Library', 'Strength', 'Repetitions, Weight', 'Cable Station', ['Side Delts', 'Shoulders'], ['Shoulders'], 'Beginner', 'shoulders', 5.5,
    ['Stand sideways to a low cable pulley holding the handle in the far hand.', 'Raise your arm out to the side until shoulder height.', 'Pause briefly at the top with wrist neutral.', 'Lower slowly resisting the cable pull.']],
  ['Calf Raise (Standing)', 'Library', 'Strength', 'Repetitions, Weight', 'Machine / Dumbbells', ['Calves'], ['Legs'], 'Beginner', 'legs', 4.5,
    ['Stand with balls of feet on a step edge.', 'Lower heels down for a full stretch.', 'Drive up onto tiptoes squeezing calves hard for 1 second.', 'Repeat with steady tempo.']],
  ['Chest Supported Dumbbell Row', 'Library', 'Strength', 'Repetitions, Weight', 'Dumbbells', ['Mid Back', 'Lats', 'Rear Delts'], ['Back'], 'Beginner', 'back', 7.0,
    ['Set an incline bench to 30–45 degrees and lie chest-down.', 'Hold dumbbells straight beneath your shoulders.', 'Row elbows back squeezing shoulder blades together.', 'Lower fully without losing upper-back tension.']],
  ['Dead Bug', 'Library', 'Core', 'Repetitions', 'Bodyweight', ['Deep Core', 'Abs'], ['Core'], 'Beginner', 'core', 4.5,
    ['Lie on your back with arms extended up and knees bent 90 degrees.', 'Press lower back gently into the floor.', 'Extend opposite arm and leg slowly toward the floor.', 'Return to center and switch sides.']],
  ['Deadlift (Conventional)', 'Library', 'Strength', 'Repetitions, Weight', 'Barbell', ['Hamstrings', 'Glutes', 'Back'], ['Full Body'], 'Advanced', 'back', 10.0,
    ['Stand with bar over mid-foot and grip outside your shins.', 'Flatten your back and take slack out of the bar.', 'Push the floor away with legs keeping the bar close.', 'Stand tall locking hips without hyperextending.']],
  ['Dumbbell Biceps Hammer Curl', 'Library', 'Strength', 'Repetitions, Weight', 'Dumbbells', ['Biceps', 'Forearms'], ['Arms'], 'Beginner', 'arms', 5.5,
    ['Hold dumbbells with a neutral (palms facing inward) grip.', 'Keep elbows pinned beside your ribs.', 'Curl both weights up smoothly without swinging.', 'Lower with a 2-second negative.']],
  ['Dumbbell Incline Press', 'Library', 'Strength', 'Repetitions, Weight', 'Dumbbells', ['Upper Chest', 'Triceps', 'Shoulders'], ['Chest'], 'Intermediate', 'chest', 7.5,
    ['Set bench to 30 degrees and press dumbbells overhead.', 'Lower weights beside upper chest with wrists stacked.', 'Drive back up in a slight arc until dumbbells nearly meet.', 'Control every rep.']],
  ['Dumbbell Romanian Deadlift', 'Library', 'Strength', 'Repetitions, Weight', 'Dumbbells', ['Hamstrings', 'Glutes', 'Lower Back'], ['Legs'], 'Intermediate', 'legs', 8.0,
    ['Hold dumbbells in front of thighs with soft knees.', 'Push hips straight back while sliding weights along legs.', 'Stop when you feel a strong hamstring stretch.', 'Drive hips forward to stand upright.']],
  ['Face Pull', 'Library', 'Strength', 'Repetitions, Weight', 'Cable Station', ['Rear Delts', 'Rotator Cuff', 'Upper Back'], ['Shoulders'], 'Beginner', 'shoulders', 5.0,
    ['Set rope attachment at upper chest/face height.', 'Pull rope toward your forehead while flaring elbows out.', 'Externally rotate wrists at the finish position.', 'Return slowly with control.']],
  ["Farmer's Walk", 'Library', 'Conditioning', 'Distance, Weight', 'Dumbbells', ['Grip', 'Traps', 'Core'], ['Full Body'], 'Beginner', 'fullbody', 8.5,
    ['Pick up heavy dumbbells keeping chest tall and shoulders packed.', 'Walk briskly taking short, controlled steps.', 'Keep ribs stacked over hips without leaning.', 'Set weights down safely at the finish mark.']],
  ['Glute Bridge (Barbell / BW)', 'Library', 'Strength', 'Repetitions, Weight', 'Bodyweight', ['Glutes', 'Hamstrings'], ['Glutes'], 'Beginner', 'legs', 6.0,
    ['Lie flat with knees bent and heels close to glutes.', 'Drive through heels to lift hips until shoulders-to-knees align.', 'Squeeze glutes hard for 2 seconds at the top.', 'Lower hips gently and repeat.']],
  ['Goblet Squat', 'Library', 'Strength', 'Repetitions, Weight', 'Kettlebell / Dumbbell', ['Quadriceps', 'Glutes', 'Core'], ['Legs'], 'Beginner', 'legs', 7.5,
    ['Hold one dumbbell vertically against your chest.', 'Keep elbows tucked between knees as you squat down.', 'Maintain an upright torso throughout.', 'Stand up driving evenly through both feet.']],
  ['Hanging Knee Raise', 'Library', 'Core', 'Repetitions', 'Pull-up Bar', ['Lower Abs', 'Hip Flexors'], ['Core'], 'Intermediate', 'core', 6.5,
    ['Hang from a pull-up bar with shoulders slightly engaged.', 'Tuck knees upward toward chest curling pelvis.', 'Pause at the top without swinging.', 'Lower legs slowly back to start.']],
  ['High Knees Sprint', 'Library', 'Cardio', 'Duration', 'Bodyweight', ['Cardio', 'Quads', 'Calves'], ['Full Body'], 'Beginner', 'cardio', 11.0,
    ['Stand tall with core engaged and elbows bent at 90 degrees.', 'Drive knees alternately toward hip height as fast as possible.', 'Stay light on the balls of your feet.', 'Pump arms rhythmically for the full interval.']],
  ['Hip Thrust (Barbell)', 'Library', 'Strength', 'Repetitions, Weight', 'Barbell', ['Glutes', 'Hamstrings'], ['Glutes'], 'Intermediate', 'legs', 8.0,
    ['Rest upper back across a bench with padded bar over hips.', 'Plant feet so shins are vertical at top.', 'Drive hips up squeezing glutes maximally at lockout.', 'Lower under control without arching lower back.']],
  ['Incline Treadmill Walk', 'Library', 'Cardio', 'Duration, Distance', 'Treadmill', ['Cardio', 'Glutes', 'Calves'], ['Legs'], 'Beginner', 'cardio', 7.5,
    ['Set incline to 8–12% and speed to 3.0–3.5 mph.', 'Walk naturally without holding the front rail.', 'Maintain steady breathing throughout.', 'Cool down for 3 minutes flat at the end.']],
  ['Jumping Jacks', 'Library', 'Cardio', 'Duration', 'Bodyweight', ['Cardio', 'Shoulders', 'Calves'], ['Full Body'], 'Beginner', 'cardio', 8.5,
    ['Start with feet together and arms at sides.', 'Jump feet wide while sweeping arms overhead.', 'Jump back to starting position smoothly.', 'Maintain an upbeat, continuous rhythm.']],
  ['Kettlebell Swing', 'Library', 'Conditioning', 'Repetitions, Weight', 'Kettlebell', ['Glutes', 'Hamstrings', 'Core'], ['Full Body'], 'Intermediate', 'fullbody', 11.0,
    ['Hinge hips back pulling kettlebell between legs.', 'Snap hips forward forcefully to float bell to chest height.', 'Keep arms relaxed — power comes from hips.', 'Control backswing into next hinge.']],
  ['Lat Pulldown', 'Library', 'Strength', 'Repetitions, Weight', 'Cable Machine', ['Lats', 'Biceps', 'Upper Back'], ['Back'], 'Beginner', 'back', 6.5,
    ['Grip bar wider than shoulders and lock thighs under pads.', 'Lean back slightly and pull bar to upper chest.', 'Lead with elbows downward toward back pockets.', 'Extend arms fully for a controlled stretch.']],
  ['Leg Curl (Lying Machine)', 'Library', 'Strength', 'Repetitions, Weight', 'Machine', ['Hamstrings'], ['Legs'], 'Beginner', 'legs', 5.5,
    ['Align knees with machine pivot point.', 'Curl pad toward glutes squeezing hamstrings.', 'Keep hips pressed gently into the bench.', 'Lower slowly over 3 seconds.']],
  ['Leg Extension', 'Library', 'Strength', 'Repetitions, Weight', 'Machine', ['Quadriceps'], ['Legs'], 'Beginner', 'legs', 5.5,
    ['Adjust backrest so knees align with machine axis.', 'Extend legs fully pausing 1 second at peak contraction.', 'Control the weight back down without slamming stack.', 'Keep toes pulled slightly upward.']],
  ['Leg Press (45 Degree)', 'Library', 'Strength', 'Repetitions, Weight', 'Machine', ['Quadriceps', 'Glutes', 'Hamstrings'], ['Legs'], 'Beginner', 'legs', 8.0,
    ['Place feet shoulder-width in the middle of the sled.', 'Lower sled until knees reach ~90 degrees keeping hips flat.', 'Press back up without locking knees abruptly.', 'Keep breathing steady on each rep.']],
  ['Mountain Climbers', 'Library', 'Cardio', 'Duration', 'Bodyweight', ['Core', 'Shoulders', 'Cardio'], ['Full Body'], 'Beginner', 'cardio', 10.5,
    ['Start in a strong high plank position.', 'Drive right knee toward chest then quickly switch legs.', 'Keep hips low and shoulders over wrists.', 'Maintain brisk pace with steady breath.']],
  ['Overhead Triceps Rope Extension', 'Library', 'Strength', 'Repetitions, Weight', 'Cable Station', ['Triceps'], ['Arms'], 'Beginner', 'arms', 5.5,
    ['Face away from cable pulley holding rope behind head.', 'Step forward into staggered stance with elbows up.', 'Extend forearms forward until arms straighten.', 'Return slowly stretching the long head of triceps.']],
  ['Plank (Forearm)', 'Library', 'Core', 'Duration', 'Bodyweight', ['Core', 'Abs', 'Shoulders'], ['Core'], 'Beginner', 'core', 4.5,
    ['Place forearms flat with elbows directly under shoulders.', 'Squeeze glutes and quads forming one straight line.', 'Tuck chin slightly looking toward the floor.', 'Hold steady without letting hips sag.']],
  ['Pull-Up', 'Library', 'Strength', 'Repetitions', 'Pull-up Bar', ['Lats', 'Biceps', 'Core'], ['Back'], 'Advanced', 'back', 9.0,
    ['Hang with hands slightly wider than shoulder-width.', 'Pull chest toward bar by driving elbows downward.', 'Clear chin comfortably over the bar.', 'Lower all the way to full dead hang.']],
  ['Push-Up', 'Library', 'Strength', 'Repetitions', 'Bodyweight', ['Chest', 'Triceps', 'Core'], ['Chest'], 'Beginner', 'chest', 7.0,
    ['Set hands slightly wider than shoulders in high plank.', 'Lower chest cleanly until hovering just above floor.', 'Keep elbows at roughly 45 degrees from torso.', 'Press up smoothly keeping body rigid.']],
  ['Reverse Lunge (Dumbbell)', 'Library', 'Strength', 'Repetitions, Weight', 'Dumbbells', ['Glutes', 'Quadriceps', 'Hamstrings'], ['Legs'], 'Beginner', 'legs', 7.5,
    ['Stand tall holding dumbbells by your sides.', 'Step one leg backward lowering back knee near floor.', 'Keep front shin vertical and chest upright.', 'Push off front foot to return to standing.']],
  ['Russian Twist', 'Library', 'Core', 'Repetitions', 'Medicine Ball', ['Obliques', 'Abs'], ['Core'], 'Beginner', 'core', 6.0,
    ['Sit with knees bent and lean torso slightly back.', 'Hold weight close to chest.', 'Rotate torso smoothly right to left tapping beside hips.', 'Avoid rounding your lower back.']],
  ['Seated Cable Row', 'Library', 'Strength', 'Repetitions, Weight', 'Cable Machine', ['Mid Back', 'Lats', 'Biceps'], ['Back'], 'Beginner', 'back', 6.5,
    ['Sit tall with feet braced and slight knee bend.', 'Pull V-handle toward lower abdomen squeezing shoulder blades.', 'Avoid leaning way back to heave weight.', 'Let shoulders glide forward slightly on return.']],
  ['Shoulder Mobility Dislocates', 'Library', 'Flexibility', 'Repetitions', 'Band / Dowel', ['Shoulders', 'Chest'], ['Upper Body'], 'Beginner', 'stretch', 3.0,
    ['Hold band wide in front of hips with straight arms.', 'Sweep arms slowly overhead and slightly behind back.', 'Keep ribcage tucked down throughout.', 'Move smoothly within pain-free range.']],
  ['Side Plank', 'Library', 'Core', 'Duration', 'Bodyweight', ['Obliques', 'Core', 'Glutes'], ['Core'], 'Beginner', 'core', 4.5,
    ['Lie on your side propped on forearm directly under shoulder.', 'Lift hips off floor forming a straight diagonal line.', 'Keep top shoulder stacked and neck relaxed.', 'Hold target duration then switch sides.']],
  ['Single-Arm Dumbbell Row', 'Library', 'Strength', 'Repetitions, Weight', 'Dumbbells', ['Lats', 'Mid Back', 'Biceps'], ['Back'], 'Beginner', 'back', 7.0,
    ['Support one knee and hand flat on a bench.', 'Row dumbbell toward your hip leading with elbow.', 'Pause at top avoiding torso rotation.', 'Lower to full lat stretch.']],
  ['Walking Lunge', 'Library', 'Strength', 'Repetitions, Distance', 'Bodyweight / DB', ['Glutes', 'Quads', 'Hamstrings'], ['Legs'], 'Intermediate', 'legs', 8.5,
    ['Step forward dropping back knee smoothly toward ground.', 'Drive through front heel bringing rear leg forward.', 'Maintain tall posture and steady gaze.', 'Alternate smoothly across target steps.']],
  ["World's Greatest Stretch", 'Library', 'Flexibility', 'Repetitions', 'Bodyweight', ['Hips', 'Thoracic Spine', 'Hamstrings'], ['Full Body'], 'Beginner', 'stretch', 3.5,
    ['Step into a deep lunge placing opposite hand on floor.', 'Drop inside elbow toward front instep.', 'Rotate chest open reaching top arm toward ceiling.', 'Repeat slowly 5 reps per side.']],
];

const FOOD_ITEMS = [
  ['Almonds', 'Nuts & Seeds', '1 serving', 'serving', 28.35, 'gm', 176, 6.0, 15.0, 6.1, 3.5, 1.2, 0, 'nut'],
  ['Apple', 'Fruits', '1 medium', 'medium', 182, 'gm', 107, 0.5, 0.3, 25.1, 4.4, 18.9, 2, 'apple'],
  ['Apple Cider', 'Beverages', '1 tbsp', 'tbsp', 15, 'ml', 7, 0, 0, 0.2, 0, 0, 1, 'drink'],
  ['Asparagus', 'Vegetables', '1 serving', 'serving', 100, 'gm', 20, 2.2, 0.1, 3.9, 2.1, 1.9, 2, 'veg'],
  ['Avocado', 'Healthy Fats', '1 piece', 'piece', 200, 'gm', 289, 3.6, 26.8, 15.4, 12.2, 1.3, 14, 'avocado'],
  ['Avocado on Toast', 'Breakfast', '1 slice', 'slice', 90, 'gm', 178, 5.2, 10.4, 16.8, 4.6, 1.5, 220, 'toast'],
  ['Banana', 'Fruits', '1 medium', 'medium', 100, 'gm', 99, 1.1, 0.3, 22.8, 2.6, 12.2, 1, 'banana'],
  ['Boiled Egg', 'Protein', '1 large', 'large', 50, 'gm', 78, 6.3, 5.3, 0.6, 0, 0.6, 62, 'egg'],
  ['Brown Rice (Cooked)', 'Grains', '1 cup', 'cup', 195, 'gm', 216, 5.0, 1.8, 45.0, 3.5, 0.7, 10, 'rice'],
  ['Brussels Sprouts', 'Vegetables', '1 serving', 'serving', 100, 'gm', 43, 3.4, 0.3, 9.0, 3.8, 2.2, 25, 'veg'],
  ['Chicken Breast (Grilled)', 'Protein', '1 serving', 'serving', 100, 'gm', 165, 31.0, 3.6, 0, 0, 0, 74, 'chicken'],
  ['Egg White', 'Protein', '1 medium', 'medium', 33, 'gm', 16, 3.6, 0.1, 0.2, 0, 0.2, 55, 'egg'],
  ['Greek Yogurt (0% Plain)', 'Dairy', '1 cup', 'cup', 170, 'gm', 100, 17.0, 0.7, 6.0, 0, 5.5, 65, 'yogurt'],
  ['Oats (Rolled)', 'Grains', '1 serving', 'serving', 40, 'gm', 152, 5.3, 2.7, 27.0, 4.0, 0.4, 2, 'oats'],
  ['Olive Oil (Extra Virgin)', 'Healthy Fats', '1 tbsp', 'tbsp', 14, 'ml', 119, 0, 13.5, 0, 0, 0, 0, 'oil'],
  ['Paneer (Low Fat)', 'Protein', '1 serving', 'serving', 100, 'gm', 265, 18.3, 20.8, 1.2, 0, 0.5, 18, 'dairy'],
  ['Peanut Butter', 'Nuts & Seeds', '1 tbsp', 'tbsp', 16, 'gm', 94, 4.0, 8.0, 3.1, 1.0, 1.5, 73, 'nut'],
  ['Quinoa (Cooked)', 'Grains', '1 cup', 'cup', 185, 'gm', 222, 8.1, 3.6, 39.4, 5.2, 1.6, 13, 'rice'],
  ['Rice Cake', 'Snacks', '1 piece', 'piece', 9, 'gm', 35, 0.7, 0.3, 7.3, 0.4, 0.1, 29, 'grain'],
  ['Salmon Fillet (Baked)', 'Protein', '1 serving', 'serving', 100, 'gm', 208, 20.0, 13.0, 0, 0, 0, 59, 'fish'],
  ['Spinach (Raw)', 'Vegetables', '1 cup', 'cup', 30, 'gm', 7, 0.9, 0.1, 1.1, 0.7, 0.1, 24, 'veg'],
  ['Steamed Broccoli', 'Vegetables', '1 serving', 'serving', 100, 'gm', 35, 2.4, 0.4, 7.2, 3.3, 1.4, 41, 'veg'],
  ['Sweet Potato (Baked)', 'Carbs', '1 medium', 'medium', 114, 'gm', 103, 2.3, 0.2, 24.0, 3.8, 7.4, 41, 'potato'],
  ['Tofu (Firm)', 'Protein', '1 serving', 'serving', 100, 'gm', 144, 15.8, 8.7, 2.8, 2.3, 0.6, 14, 'tofu'],
  ['Whey Protein Isolate', 'Supplements', '1 scoop', 'scoop', 30, 'gm', 120, 25.0, 1.0, 2.0, 0, 1.0, 60, 'scoop'],
  ['Almond Milk (Unsweetened)', 'Beverages', '1 cup', 'cup', 240, 'ml', 30, 1.0, 2.5, 1.0, 0.5, 0, 160, 'drink'],
  ['Blueberries', 'Fruits', '1 cup', 'cup', 148, 'gm', 84, 1.1, 0.5, 21.4, 3.6, 14.7, 1, 'berry'],
  ['Chia Seeds', 'Nuts & Seeds', '1 tbsp', 'tbsp', 12, 'gm', 58, 2.0, 3.7, 5.1, 4.1, 0, 2, 'nut'],
  ['Cottage Cheese (Low Fat)', 'Dairy', '1 cup', 'cup', 226, 'gm', 163, 28.0, 2.3, 6.1, 0, 6.1, 918, 'dairy'],
  ['Edamame (Shelled)', 'Vegetables', '1 cup', 'cup', 155, 'gm', 188, 18.5, 8.0, 13.8, 8.1, 3.4, 9, 'veg'],
  ['Whole Wheat Bread', 'Grains', '1 slice', 'slice', 28, 'gm', 70, 3.6, 1.1, 12.0, 1.9, 1.4, 130, 'toast'],
  ['Turkey Breast (Sliced)', 'Protein', '1 serving', 'serving', 100, 'gm', 135, 29.0, 1.0, 0, 0, 0, 52, 'chicken'],
];

const UNIT_CONVERSIONS = [
  ['Ounces to Grams', 'oz', 'gm', 28.35, 'Weight', 'Standard culinary 1 oz = 28.35 gm conversion'],
  ['Pounds to Kilograms', 'lb', 'kg', 0.4536, 'Weight', 'Client body weight and barbell conversion'],
  ['Tablespoon to Milliliters', 'tbsp', 'ml', 15, 'Volume', 'Liquids, oils, dressings & apple cider'],
  ['Teaspoon to Milliliters', 'tsp', 'ml', 5, 'Volume', 'Spices, honey, olive oil micro-dosing'],
  ['US Cup to Milliliters', 'cup', 'ml', 240, 'Volume', 'Milk, shakes, broth, water'],
  ['US Cup to Grams (Dry Rice)', 'cup', 'gm', 185, 'Dry Measure', 'Cooked grain / rice default 1-for-1 rule'],
  ['Medium Serving to Grams', 'serving', 'gm', 100, 'Serving', 'Base fallback when custom serving weight is unset'],
  ['Protein Scoop to Grams', 'scoop', 'gm', 30, 'Supplements', 'Standard whey/plant protein scoop weight'],
  ['Slice (Bread) to Grams', 'slice', 'gm', 28, 'Serving', 'Whole wheat / sourdough standard slice'],
  ['Large Egg to Grams', 'large', 'gm', 50, 'Serving', 'Shelled weight for boiled/scrambled egg'],
  ['Glass of Water to ml', 'glass', 'ml', 250, 'Hydration', 'Quick-tap hydration preset'],
  ['Liter to Milliliters', 'L', 'ml', 1000, 'Hydration', 'Daily hydration goal scaling'],
];

async function insertId(sql, params) {
  const row = await queryOne(sql + ' RETURNING id', params);
  return row.id;
}

export async function seedDatabase({ force = false } = {}) {
  await runMigrations();
  const existing = await queryOne('SELECT COUNT(*)::int AS c FROM exercises');
  if (existing.c > 0 && !force) return false;

  if (force) {
    await query(`TRUNCATE TABLE
      sessions, users, clients, exercises, workouts, cardio_activities,
      workout_schedules, food_items, unit_conversions, recipes, meal_plans,
      supplements, supplement_plans, meal_schedules, resources, locations,
      appointments, live_sessions, session_participants, session_messages,
      smart_flows, payment_plans, sales, messages, broadcasts,
      check_ins, client_logs, kv_config
      RESTART IDENTITY CASCADE`);
  }

  // 1. Users
  await insertId(
    'INSERT INTO users (name, email, password_hash, role, avatar_initials, avatar_color) VALUES ($1,$2,$3,$4,$5,$6)',
    ['Teja Sai', 'coach@myfit.app', hashPassword('admin123'), 'admin', 'TS', '#F25C43']
  );
  const gauravUserId = await insertId(
    'INSERT INTO users (name, email, password_hash, role, avatar_initials, avatar_color) VALUES ($1,$2,$3,$4,$5,$6)',
    ['Gaurav Sharma', 'gaurav@myfit.app', hashPassword('client123'), 'client', 'GS', '#3B82F6']
  );
  await insertId(
    'INSERT INTO users (name, email, password_hash, role, avatar_initials, avatar_color) VALUES ($1,$2,$3,$4,$5,$6)',
    ['Sarah Johnson', 'sarah@myfit.app', hashPassword('client123'), 'client', 'SJ', '#10B981']
  );

  // 2. Exercises (49)
  const exIds = {};
  for (const ex of EXERCISES) {
    const id = await insertId(
      `INSERT INTO exercises (name, category, exercise_type, tracking_fields, equipment, muscle_groups_json, target_area_json, difficulty, icon_key, calories_per_min, instructions_json)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [ex[0], ex[1], ex[2], ex[3], ex[4], JSON.stringify(ex[5]), JSON.stringify(ex[6]), ex[7], ex[8], ex[9], JSON.stringify(ex[10])]
    );
    exIds[ex[0]] = id;
  }

  // 3. Workouts
  const w1 = await insertId(
    `INSERT INTO workouts (title, category, duration_mins, intensity, calories_est, heart_rate_range, target_muscles, description, items_json, home_items_json, cover_theme, in_explore, downloads_count)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
    [
      'Biceps–Triceps Split', 'Strength', 52, 'High', 320, '120 - 150 bpm', 'Chest, Arms, Shoulders, Back',
      "Gym based workout requires standard equipment available in a gym. Let's target our upper body arms and hypertrophy today.",
      JSON.stringify([
        { exercise_id: exIds['Cable Biceps Curl'], name: 'Cable Biceps Curl', sets: 3, reps: '12', weight: '25 kg', rest_sec: 60 },
        { exercise_id: exIds['Cable Triceps Extension'], name: 'Cable Triceps Extension', sets: 3, reps: '15', weight: '25 kg', rest_sec: 60 },
        { exercise_id: exIds['Dumbbell Biceps Hammer Curl'], name: 'Dumbbell Biceps Hammer Curl', sets: 3, reps: '12', weight: '14 kg', rest_sec: 60 },
        { exercise_id: exIds['Overhead Triceps Rope Extension'], name: 'Overhead Triceps Rope Extension', sets: 3, reps: '15', weight: '20 kg', rest_sec: 60 },
        { exercise_id: exIds['Cable Lateral Raise'], name: 'Cable Lateral Raise', sets: 3, reps: '15', weight: '10 kg', rest_sec: 45 },
      ]),
      JSON.stringify([
        { exercise_id: exIds['Push-Up'], name: 'Push-Up', sets: 3, reps: '15', weight: 'BW', rest_sec: 45 },
        { exercise_id: exIds['Band Front Plank with Single Arm Reach'], name: 'Band Front Plank with Single Arm Reach', sets: 3, reps: '45s', weight: 'Band', rest_sec: 45 },
        { exercise_id: exIds['Body Weight Squat'], name: 'Body Weight Squat', sets: 3, reps: '20', weight: 'BW', rest_sec: 45 },
        { exercise_id: exIds['Plank (Forearm)'], name: 'Plank (Forearm)', sets: 3, reps: '60s', weight: 'BW', rest_sec: 45 },
      ]),
      'coral', 1, 142,
    ]
  );
  const w2 = await insertId(
    `INSERT INTO workouts (title, category, duration_mins, intensity, calories_est, heart_rate_range, target_muscles, description, items_json, home_items_json, cover_theme, in_explore, downloads_count)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
    [
      'Cool Down', 'Flexibility', 15, 'Low', 65, '85 - 105 bpm', 'Hips, Shoulders, Spine',
      'Guided post-workout mobility and static stretching sequence to lower heart rate and improve recovery.',
      JSON.stringify([
        { exercise_id: exIds['Adductors Stretch'], name: 'Adductors Stretch', sets: 2, reps: '45s', weight: 'BW', rest_sec: 15 },
        { exercise_id: exIds["World's Greatest Stretch"], name: "World's Greatest Stretch", sets: 2, reps: '8/side', weight: 'BW', rest_sec: 20 },
        { exercise_id: exIds['Shoulder Mobility Dislocates'], name: 'Shoulder Mobility Dislocates', sets: 2, reps: '12', weight: 'Band', rest_sec: 20 },
      ]),
      JSON.stringify([
        { exercise_id: exIds['Adductors Stretch'], name: 'Adductors Stretch', sets: 2, reps: '45s', weight: 'BW', rest_sec: 15 },
      ]),
      'amber', 1, 98,
    ]
  );
  const w3 = await insertId(
    `INSERT INTO workouts (title, category, duration_mins, intensity, calories_est, heart_rate_range, target_muscles, description, items_json, home_items_json, cover_theme, in_explore, downloads_count)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
    [
      'Lower Body Power', 'Strength', 48, 'High', 390, '130 - 160 bpm', 'Quads, Glutes, Hamstrings',
      'Compound leg day focused on strength progression and unilateral stability.',
      JSON.stringify([
        { exercise_id: exIds['Barbell Back Squat'], name: 'Barbell Back Squat', sets: 4, reps: '8', weight: '80 kg', rest_sec: 90 },
        { exercise_id: exIds['Dumbbell Romanian Deadlift'], name: 'Dumbbell Romanian Deadlift', sets: 3, reps: '10', weight: '22 kg', rest_sec: 75 },
        { exercise_id: exIds['Bulgarian Split Squat'], name: 'Bulgarian Split Squat', sets: 3, reps: '10/leg', weight: '14 kg', rest_sec: 60 },
      ]),
      JSON.stringify([
        { exercise_id: exIds['Body weight Alternating Jump Lunge'], name: 'Body weight Alternating Jump Lunge', sets: 3, reps: '16', weight: 'BW', rest_sec: 60 },
        { exercise_id: exIds['Goblet Squat'], name: 'Goblet Squat', sets: 4, reps: '12', weight: '16 kg', rest_sec: 60 },
      ]),
      'slate', 1, 114,
    ]
  );
  const w4 = await insertId(
    `INSERT INTO workouts (title, category, duration_mins, intensity, calories_est, heart_rate_range, target_muscles, description, items_json, home_items_json, cover_theme, in_explore, downloads_count)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
    [
      'Push Day Hypertrophy', 'Hypertrophy', 55, 'High', 340, '120 - 148 bpm', 'Chest, Shoulders, Triceps',
      'Volume-focused push workout targeting upper chest thickness and shoulder definition.',
      JSON.stringify([
        { exercise_id: exIds['Bench Press (Flat Barbell)'], name: 'Bench Press (Flat Barbell)', sets: 4, reps: '8', weight: '70 kg', rest_sec: 90 },
        { exercise_id: exIds['Dumbbell Incline Press'], name: 'Dumbbell Incline Press', sets: 3, reps: '10', weight: '24 kg', rest_sec: 75 },
        { exercise_id: exIds['Cable Chest Fly'], name: 'Cable Chest Fly', sets: 3, reps: '15', weight: '12 kg', rest_sec: 45 },
      ]),
      JSON.stringify([{ exercise_id: exIds['Push-Up'], name: 'Push-Up', sets: 4, reps: '15', weight: 'BW', rest_sec: 60 }]),
      'blue', 1, 86,
    ]
  );
  const w5 = await insertId(
    `INSERT INTO workouts (title, category, duration_mins, intensity, calories_est, heart_rate_range, target_muscles, description, items_json, home_items_json, cover_theme, in_explore, downloads_count)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
    [
      'Pull Day Sculpt', 'Strength', 50, 'High', 330, '118 - 145 bpm', 'Lats, Mid Back, Rear Delts, Biceps',
      'Complete posterior upper body session for V-taper width and posture.',
      JSON.stringify([
        { exercise_id: exIds['Pull-Up'], name: 'Pull-Up', sets: 4, reps: '8', weight: 'BW', rest_sec: 90 },
        { exercise_id: exIds['Bent Over Barbell Row'], name: 'Bent Over Barbell Row', sets: 4, reps: '10', weight: '60 kg', rest_sec: 75 },
        { exercise_id: exIds['Lat Pulldown'], name: 'Lat Pulldown', sets: 3, reps: '12', weight: '50 kg', rest_sec: 60 },
      ]),
      JSON.stringify([{ exercise_id: exIds['Single-Arm Dumbbell Row'], name: 'Single-Arm Dumbbell Row', sets: 4, reps: '12', weight: '18 kg', rest_sec: 60 }]),
      'emerald', 1, 79,
    ]
  );
  const w6 = await insertId(
    `INSERT INTO workouts (title, category, duration_mins, intensity, calories_est, heart_rate_range, target_muscles, description, items_json, home_items_json, cover_theme, in_explore, downloads_count)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
    [
      'HIIT Core Igniter', 'HIIT', 25, 'High', 280, '145 - 172 bpm', 'Core, Full Body Conditioning',
      'Short, high-energy metabolic circuit designed to incinerate calories without equipment.',
      JSON.stringify([
        { exercise_id: exIds['High Knees Sprint'], name: 'High Knees Sprint', sets: 4, reps: '40s', weight: 'BW', rest_sec: 20 },
        { exercise_id: exIds['Mountain Climbers'], name: 'Mountain Climbers', sets: 4, reps: '40s', weight: 'BW', rest_sec: 20 },
        { exercise_id: exIds['Band Front Plank with Single Arm Reach'], name: 'Band Front Plank with Single Arm Reach', sets: 3, reps: '50s', weight: '18 kg', rest_sec: 30 },
      ]),
      JSON.stringify([{ exercise_id: exIds['Jumping Jacks'], name: 'Jumping Jacks', sets: 4, reps: '45s', weight: 'BW', rest_sec: 15 }]),
      'rose', 1, 165,
    ]
  );

  // 4. Cardio
  const c1 = await insertId(
    `INSERT INTO cardio_activities (name, cardio_type, duration_mins, distance_km, calories_est, intensity, heart_rate_zone, description, intervals_json)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    ['Incline Treadmill Power Walk', 'LISS', 35, 3.2, 260, 'Moderate', 'Zone 2 (120–135 bpm)', 'Low-impact steady state fat-burning walk at 10% incline and 3.2 mph.',
      JSON.stringify([{ label: 'Warmup', mins: 5, speed: '2.5 mph', incline: '2%' }, { label: 'Steady Zone 2', mins: 25, speed: '3.2 mph', incline: '10%' }, { label: 'Cooldown', mins: 5, speed: '2.2 mph', incline: '1%' }])]
  );
  await query(
    `INSERT INTO cardio_activities (name, cardio_type, duration_mins, distance_km, calories_est, intensity, heart_rate_zone, description, intervals_json)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    ['Treadmill Sprint Intervals', 'HIIT', 20, 3.5, 310, 'High', 'Zone 4-5 (155–178 bpm)', '8 rounds of 30s hard sprint followed by 60s walking recovery.',
      JSON.stringify([{ label: 'Warmup Jog', mins: 4 }, { label: '8x Sprint', mins: 12 }, { label: 'Cooldown', mins: 4 }])]
  );
  await query(
    `INSERT INTO cardio_activities (name, cardio_type, duration_mins, distance_km, calories_est, intensity, heart_rate_zone, description, intervals_json)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    ['Outdoor 5K Tempo Run', 'Endurance', 28, 5.0, 390, 'High', 'Zone 3-4 (145–165 bpm)', 'Controlled negative-split road run to raise lactate threshold.',
      JSON.stringify([{ label: 'Easy Mile 1', mins: 9.5, pace: '5:55/km' }, { label: 'Tempo Miles', mins: 18.5, pace: '5:20/km' }])]
  );

  // 5. Workout Schedules
  const ws1 = await insertId(
    `INSERT INTO workout_schedules (title, total_weeks, days_per_week, level, goal, description, schedule_json, assigned_count, in_explore)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    ['Bodybuilding 2.0', 8, 5, 'Intermediate', 'Lean Muscle & Hypertrophy',
      'Structured 8-week upper/lower & arms specialization split paired with targeted mobility cooldowns.',
      JSON.stringify({
        Mon: { workout_ids: [w4], label: 'Push Day Hypertrophy' },
        Tue: { workout_ids: [w5], label: 'Pull Day Sculpt' },
        Wed: { workout_ids: [], cardio_ids: [c1], label: 'Active Recovery Cardio' },
        Thu: { workout_ids: [w3], label: 'Lower Body Power' },
        Fri: { workout_ids: [w1, w2], label: 'Biceps–Triceps Split + Cool Down' },
        Sat: { workout_ids: [w6], label: 'HIIT Core Igniter' },
        Sun: { workout_ids: [], label: 'Rest Day' },
      }), 14, 1]
  );
  const ws2 = await insertId(
    `INSERT INTO workout_schedules (title, total_weeks, days_per_week, level, goal, description, schedule_json, assigned_count, in_explore)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    ['Summer Shred 6-Week', 6, 4, 'Beginner', 'Fat Loss & Toning',
      'Metabolic conditioning plus strength circuits designed to burn fat while protecting lean mass.',
      JSON.stringify({
        Mon: { workout_ids: [w4], label: 'Upper Strength' },
        Tue: { workout_ids: [w6], label: 'HIIT Core Igniter' },
        Wed: { workout_ids: [], label: 'Rest / 8k Steps' },
        Thu: { workout_ids: [w3], label: 'Lower Body Power' },
        Fri: { workout_ids: [w1, w2], label: 'Arms + Cool Down' },
        Sat: { workout_ids: [], cardio_ids: [c1], label: 'Zone 2 Incline Walk' },
        Sun: { workout_ids: [], label: 'Rest Day' },
      }), 9, 1]
  );

  // 6. Food Items (32)
  const fIds = {};
  for (let idx = 0; idx < FOOD_ITEMS.length; idx++) {
    const f = FOOD_ITEMS[idx];
    const id = await insertId(
      `INSERT INTO food_items (name, category, serving_label, serving_unit, grams_per_serving, base_unit, calories, protein_g, fat_g, carbs_g, fiber_g, sugar_g, sodium_mg, icon_key, brand, is_verified, is_favorite, conversion_notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'MyFit Library',1,$15,$16)`,
      [f[0], f[1], f[2], f[3], f[4], f[5], f[6], f[7], f[8], f[9], f[10], f[11], f[12], f[13], idx < 6 ? 1 : 0, `1 ${f[3]} = ${f[4]} ${f[5]}`]
    );
    fIds[f[0]] = id;
  }

  // 7. Unit Conversions (12)
  for (let idx = 0; idx < UNIT_CONVERSIONS.length; idx++) {
    const c = UNIT_CONVERSIONS[idx];
    await query(
      'INSERT INTO unit_conversions (name, from_unit, to_unit, multiplier, category, notes, is_default) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [c[0], c[1], c[2], c[3], c[4], c[5], idx < 4 ? 1 : 0]
    );
  }

  // 8. Recipes
  await query(
    `INSERT INTO recipes (title, category, prep_mins, servings, calories, protein_g, fat_g, carbs_g, ingredients_json, instructions_json, cover_theme, in_explore)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
    ['High-Protein Egg White & Rice Cake Plate', 'Breakfast', 10, 1, 311, 32.9, 1.4, 34.0,
      JSON.stringify([
        { food_item_id: fIds['Egg White'], name: 'Egg White', qty: 8, unit: 'medium', grams: 264, calories: 128, protein_g: 28.8, fat_g: 0.8, carbs_g: 1.6 },
        { food_item_id: fIds['Rice Cake'], name: 'Rice Cake', qty: 3.99, unit: 'piece', grams: 35.9, calories: 140, protein_g: 2.8, fat_g: 1.2, carbs_g: 29.1 },
      ]),
      JSON.stringify(['Scramble egg whites in a lightly misted pan.', 'Serve warm alongside crispy rice cakes.']),
      'emerald', 1]
  );
  await query(
    `INSERT INTO recipes (title, category, prep_mins, servings, calories, protein_g, fat_g, carbs_g, ingredients_json, instructions_json, cover_theme, in_explore)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
    ['Grilled Chicken & Avocado Power Bowl', 'Lunch', 20, 1, 520, 48.0, 20.5, 36.0,
      JSON.stringify([
        { food_item_id: fIds['Chicken Breast (Grilled)'], name: 'Chicken Breast (Grilled)', qty: 150, unit: 'gm', grams: 150, calories: 248, protein_g: 46.5, fat_g: 5.4, carbs_g: 0 },
        { food_item_id: fIds['Avocado'], name: 'Avocado', qty: 0.5, unit: 'piece', grams: 100, calories: 145, protein_g: 1.8, fat_g: 13.4, carbs_g: 7.7 },
      ]),
      JSON.stringify(['Slice seasoned grilled chicken breast.', 'Layer over warm quinoa and diced avocado.']),
      'teal', 1]
  );

  // 9. Meal Plans
  const mp1 = await insertId(
    `INSERT INTO meal_plans (title, tags_json, description, total_calories, protein_g, fat_g, carbs_g, meals_json, cover_theme, in_explore)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    ['Low Carbs', JSON.stringify(['Vegetarian', 'Carb Cycling', 'Low Fat']),
      "Let's reduce overall calories today while keeping protein intake on the higher side. Eat the required carbs, but don't overdo it.",
      1570, 173.4, 58.4, 91,
      JSON.stringify([
        { meal_name: 'Breakfast', target_cals: 311, items: [
          { food_item_id: fIds['Egg White'], name: 'Egg White', amount_label: '8 Medium · 264 g', calories: 125, protein_g: 28.8, fat_g: 0.8, carbs_g: 1.6, done: true },
          { food_item_id: fIds['Rice Cake'], name: 'Rice Cake', amount_label: '3.99 Piece · 35.91 g', calories: 139.7, protein_g: 2.8, fat_g: 1.2, carbs_g: 29.1, done: true },
          { food_item_id: fIds['Brussels Sprouts'], name: 'Brussels Sprouts', amount_label: '1 Serving · 100 g', calories: 43, protein_g: 3.4, fat_g: 0.3, carbs_g: 9.0, done: false },
        ]},
        { meal_name: 'Lunch', target_cals: 520, items: [
          { food_item_id: fIds['Avocado'], name: 'Avocado', amount_label: '0.5 Piece · 100 g', calories: 144.5, protein_g: 1.8, fat_g: 13.4, carbs_g: 7.7, done: true },
          { food_item_id: fIds['Steamed Broccoli'], name: 'Steamed Broccoli', amount_label: '1 Serving · 100 g', calories: 35, protein_g: 2.4, fat_g: 0.4, carbs_g: 7.2, done: true },
          { food_item_id: fIds['Chicken Breast (Grilled)'], name: 'Chicken Breast (Grilled)', amount_label: '200 gm', calories: 330, protein_g: 62.0, fat_g: 7.2, carbs_g: 0, done: true },
        ]},
        { meal_name: 'Dinner', target_cals: 460, items: [
          { food_item_id: fIds['Salmon Fillet (Baked)'], name: 'Salmon Fillet (Baked)', amount_label: '1.5 Serving · 150 g', calories: 312, protein_g: 30.0, fat_g: 19.5, carbs_g: 0, done: true },
          { food_item_id: fIds['Sweet Potato (Baked)'], name: 'Sweet Potato (Baked)', amount_label: '1 Medium · 114 g', calories: 103, protein_g: 2.3, fat_g: 0.2, carbs_g: 24.0, done: false },
        ]},
        { meal_name: 'Snacks', target_cals: 279, items: [
          { food_item_id: fIds['Whey Protein Isolate'], name: 'Whey Protein Isolate', amount_label: '1 Scoop · 30 g', calories: 120, protein_g: 25.0, fat_g: 1.0, carbs_g: 2.0, done: true },
          { food_item_id: fIds['Almonds'], name: 'Almonds', amount_label: '1 Serving · 28.35 g', calories: 176, protein_g: 6.0, fat_g: 15.0, carbs_g: 6.1, done: false },
        ]},
      ]), 'emerald', 1]
  );
  const mp2 = await insertId(
    `INSERT INTO meal_plans (title, tags_json, description, total_calories, protein_g, fat_g, carbs_g, meals_json, cover_theme, in_explore)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    ['High Protein Lean Bulk', JSON.stringify(['High Protein', 'Muscle Gain', 'Balanced']),
      'Surplus nutrition focused on clean carbohydrates around training windows and steady protein every 4 hours.',
      2650, 210, 74, 286,
      JSON.stringify([
        { meal_name: 'Breakfast', target_cals: 620, items: [{ food_item_id: fIds['Oats (Rolled)'], name: 'Oats (Rolled)', amount_label: '80 gm', calories: 304, protein_g: 10.6, fat_g: 5.4, carbs_g: 54 }] },
        { meal_name: 'Lunch', target_cals: 780, items: [{ food_item_id: fIds['Chicken Breast (Grilled)'], name: 'Chicken Breast (Grilled)', amount_label: '200 gm', calories: 330, protein_g: 62, fat_g: 7.2, carbs_g: 0 }] },
      ]), 'amber', 1]
  );

  // 10. Supplements & Plans
  const s1 = await insertId('INSERT INTO supplements (name, category, dosage_label, timing, frequency, benefits, warnings, brand) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
    ['Whey Protein Isolate', 'Protein', '1 scoop (30g)', 'Post-Workout', 'Daily', 'Fast-digesting muscle protein synthesis support', 'Contains dairy', 'MyFit Pure']);
  const s2 = await insertId('INSERT INTO supplements (name, category, dosage_label, timing, frequency, benefits, warnings, brand) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
    ['Creatine Monohydrate', 'Performance', '5g (1 scoop)', 'Post-Workout', 'Daily', 'Strength, power output & cellular hydration', 'Drink 3–4L water daily', 'Creapure']);
  const s3 = await insertId('INSERT INTO supplements (name, category, dosage_label, timing, frequency, benefits, warnings, brand) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
    ['Omega-3 Fish Oil', 'Wellness', '2 softgels (2000mg)', 'With Meal', 'Daily', 'Joint mobility, heart health & inflammation control', 'Take with fat-containing meal', 'Nordic Grade']);
  const s4 = await insertId('INSERT INTO supplements (name, category, dosage_label, timing, frequency, benefits, warnings, brand) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
    ['Vitamin D3 + K2', 'Wellness', '2000 IU', 'Morning', 'Daily', 'Bone density, immune support & mood', 'Avoid high doses without bloodwork', 'Essential Labs']);
  const s5 = await insertId('INSERT INTO supplements (name, category, dosage_label, timing, frequency, benefits, warnings, brand) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
    ['Magnesium Glycinate', 'Recovery', '400mg', 'Before Bed', 'Daily', 'Deeper sleep quality and reduced muscle cramps', 'May cause drowsiness', 'RestWell']);

  const sp1 = await insertId(
    'INSERT INTO supplement_plans (title, goal, duration_weeks, description, items_json) VALUES ($1,$2,$3,$4,$5)',
    ['Lean Transformation Stack', 'Fat Loss & Recovery', 8,
      'Core evidence-based stack to preserve muscle mass, boost gym output, and improve sleep recovery.',
      JSON.stringify([
        { supplement_id: s1, name: 'Whey Protein Isolate', timing: 'Post-Workout', dosage: '1 scoop (30g)', notes: 'Mix with 250ml cold water' },
        { supplement_id: s2, name: 'Creatine Monohydrate', timing: 'Post-Workout', dosage: '5g daily', notes: 'No loading phase needed' },
        { supplement_id: s3, name: 'Omega-3 Fish Oil', timing: 'With Lunch', dosage: '2 softgels', notes: 'Take with meal' },
        { supplement_id: s4, name: 'Vitamin D3 + K2', timing: 'Morning', dosage: '2000 IU', notes: 'With breakfast' },
        { supplement_id: s5, name: 'Magnesium Glycinate', timing: 'Before Bed', dosage: '400mg', notes: '45 mins before sleep' },
      ])]
  );

  // 11. Meal Schedules
  const ms1 = await insertId(
    'INSERT INTO meal_schedules (title, total_weeks, description, days_json, assigned_count) VALUES ($1,$2,$3,$4,$5)',
    ['Carb-Cycling Fat Loss Schedule', 4,
      'Alternates Low Carbs (rest/light days) with High Protein refeed days on heavy training sessions.',
      JSON.stringify({
        Mon: { meal_plan_id: mp2, label: 'High Protein Lean Bulk' },
        Tue: { meal_plan_id: mp1, label: 'Low Carbs' },
        Wed: { meal_plan_id: mp1, label: 'Low Carbs' },
        Thu: { meal_plan_id: mp2, label: 'High Protein Lean Bulk' },
        Fri: { meal_plan_id: mp1, label: 'Low Carbs' },
        Sat: { meal_plan_id: mp1, label: 'Low Carbs' },
        Sun: { meal_plan_id: mp2, label: 'Refeed Balance' },
      }), 11]
  );

  // 12. Payment Plans
  const pp1 = await insertId(
    `INSERT INTO payment_plans (title, billing_type, price, currency, billing_cycle, duration_weeks, description, includes_json, how_it_works_json, active, subscriber_count, cover_theme, featured)
     VALUES ($1,$2,$3,'USD',$4,$5,$6,$7,$8,1,$9,$10,$11)`,
    ['Get "Shredded"', 'subscription', 149, 'month', 12,
      'Complete 12-week fat loss and sculpting coaching plan with workouts, macros & weekly check-ins.',
      JSON.stringify(['Video demonstrations & instructions to perform exercises', 'Regular progress check-ins', 'Daily workout and nutrition logging in the app', 'Direct messaging with Coach Teja']),
      JSON.stringify(['Purchase the plan', 'Complete onboarding questionnaire after logging into the app', 'Access the workout and nutrition schedule in the app']),
      12, 'slate', 1]
  );
  const pp2 = await insertId(
    `INSERT INTO payment_plans (title, billing_type, price, currency, billing_cycle, duration_weeks, description, includes_json, how_it_works_json, active, subscriber_count, cover_theme, featured)
     VALUES ($1,$2,$3,'USD',$4,$5,$6,$7,$8,1,$9,$10,$11)`,
    ['1-on-1 Elite Coaching', 'subscription', 299, 'month', 16,
      'VIP coaching including bi-weekly Zoom check-ins, custom meal adjustments, and priority chat.',
      JSON.stringify(['Bi-weekly 1-on-1 video coaching calls', 'Custom macro & 1-for-1 meal swap plans', 'Form check video feedback within 24 hrs', 'Full Explore & Resources vault access']),
      JSON.stringify(['Reserve your VIP spot', 'Schedule kickoff 1-on-1 video session', 'Receive personalized blueprint within 48 hrs']),
      6, 'coral', 1]
  );
  const pp3 = await insertId(
    `INSERT INTO payment_plans (title, billing_type, price, currency, billing_cycle, duration_weeks, description, includes_json, how_it_works_json, active, subscriber_count, cover_theme, featured)
     VALUES ($1,$2,$3,'USD',$4,$5,$6,$7,$8,1,$9,$10,$11)`,
    ['8-Week Nutrition Reset', 'one_time', 199, 'once', 8,
      'One-time purchase covering custom meal schedules, recipes, supplement guidance, and habit tracking.',
      JSON.stringify(['Personalized calorie & macro targets', '40+ high-protein recipes with gram conversions', 'Grocery checklist & dining-out guide PDF']),
      JSON.stringify(['Complete one-time checkout', 'Fill dietary preference form', 'Start your 8-week meal schedule immediately']),
      8, 'emerald', 0]
  );

  // 13. Clients & Leads
  const insertClientSql = `INSERT INTO clients (
    user_id, name, email, phone, avatar_initials, avatar_color, online, status, plan_type,
    flag_plans_to_update, flag_completing_soon, flag_payment_pending, flag_in_trial,
    current_week, current_day, total_weeks, program_label, goal, gender, age, height_cm,
    weight_kg, target_weight_kg, body_fat_pct, daily_calorie_target, daily_protein_target,
    daily_fat_target, daily_carb_target, daily_water_target_ml,
    assigned_workout_schedule_id, assigned_meal_schedule_id, assigned_meal_plan_id,
    assigned_supplement_plan_id, assigned_payment_plan_id, lead_source, notes, joined_at, renewal_date
  ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31,$32,$33,$34,$35,$36,$37,$38)`;

  const gauravId = await insertId(insertClientSql, [
    gauravUserId, 'Gaurav Sharma', 'gaurav@myfit.app', '+1 (415) 555-0142', 'GS', '#3B82F6', 1, 'active', 'subscription',
    0, 0, 0, 0, 2, 6, 8, 'Bodybuilding 2.0', 'Build Lean Muscle & Cut Fat', 'Male', 29, 178,
    80, 74, 18.5, 1570, 173, 58, 91, 4000,
    ws1, ms1, mp1, sp1, pp1, 'Instagram', 'Very consistent on morning workouts. Prefers gym variants Mon–Fri and home bodyweight on weekends.', daysAgoIso(14), daysAheadIso(42),
  ]);
  const sarahId = await insertId(insertClientSql, [
    null, 'Sarah (Sample Client)', 'sample@myfit.app', '+1 (415) 555-0188', 'SJ', '#10B981', 1, 'active', 'manual',
    1, 0, 0, 1, 2, 1, 8, 'Custom', 'Tone & Energy', 'Female', 31, 165,
    64, 59, 24.0, 1620, 130, 52, 158, 3000,
    ws2, ms1, mp1, sp1, null, 'Referral', 'Sample client profile. Check-ins due every Sunday evening.', daysAgoIso(8), daysAheadIso(48),
  ]);
  const mayaId = await insertId(insertClientSql, [
    null, 'Maya Patel', 'maya.patel@example.com', '+1 (415) 555-0123', 'MP', '#8B5CF6', 0, 'active', 'subscription',
    0, 1, 0, 0, 11, 4, 12, 'Get "Shredded"', 'Fat Loss', 'Female', 27, 162,
    58, 56, 21.0, 1480, 122, 48, 140, 2800,
    ws2, ms1, mp1, sp1, pp1, 'Website', 'Completing week 12 next Friday — pitch maintenance renewal.', daysAgoIso(74), daysAheadIso(10),
  ]);
  const alexId = await insertId(insertClientSql, [
    null, 'Alex Rivera', 'alex.rivera@example.com', '+1 (415) 555-0177', 'AR', '#F59E0B', 1, 'active', 'one_time',
    1, 0, 1, 0, 4, 2, 8, '8-Week Reset', 'Strength & Mobility', 'Male', 34, 181,
    88, 80, 22.5, 2050, 185, 68, 175, 4000,
    ws1, ms1, mp2, sp1, pp3, 'YouTube', 'Needs lower-back friendly squat substitution next week.', daysAgoIso(24), daysAheadIso(32),
  ]);
  await query(insertClientSql, [
    null, 'Priya Nair', 'priya.nair@example.com', '+1 (415) 555-0151', 'PN', '#EC4899', 0, 'plans_to_assign', 'subscription',
    0, 0, 0, 0, 0, 0, 12, '1-on-1 Elite', 'Postpartum Strength', 'Female', 32, 164,
    67, 60, 26.0, 1700, 130, 56, 170, 3000,
    null, null, null, null, pp2, 'Instagram', 'Paid yesterday! Complete onboarding plan assignment today.', daysAgoIso(1), daysAheadIso(89),
  ]);
  await query(insertClientSql, [
    null, 'Daniel Kim', 'daniel.kim@example.com', '+1 (415) 555-0166', 'DK', '#06B6D4', 0, 'lead', 'manual',
    0, 0, 1, 1, 0, 0, 8, 'Inquiry', 'Lean Muscle Gain', 'Male', 25, 175,
    71, 76, 15.0, 2600, 180, 75, 300, 3500,
    null, null, null, null, null, 'Website Funnel', 'Booked discovery call for Thursday. Interested in 1-on-1 Elite.', daysAgoIso(2), '',
  ]);
  await query(insertClientSql, [
    null, 'Hannah Brooks', 'hannah.b@example.com', '+1 (415) 555-0199', 'HB', '#6366F1', 0, 'lead', 'manual',
    0, 0, 0, 0, 0, 0, 12, 'Inquiry', 'Wedding Prep Toning', 'Female', 28, 168,
    62, 57, 23.0, 1550, 125, 50, 150, 2800,
    null, null, null, null, null, 'Referral', 'Referred by Sarah. Wants flexible home + gym hybrid.', daysAgoIso(3), '',
  ]);
  await query(insertClientSql, [
    null, 'Marcus Reid', 'marcus.r@example.com', '+1 (415) 555-0114', 'MR', '#64748B', 0, 'inactive', 'one_time',
    0, 0, 0, 0, 8, 7, 8, 'Summer Shred', 'Maintenance', 'Male', 37, 183,
    82, 82, 16.0, 2200, 180, 70, 210, 3500,
    ws2, ms1, mp2, null, pp3, 'Website', 'Completed 8-week program successfully. Re-engage in 30 days.', daysAgoIso(92), daysAgoIso(30),
  ]);

  // 14. Sales
  const salesData = [
    [gauravId, 'Gaurav Sharma', pp1, 'Get "Shredded"', 149, 'subscription', 'paid', 'Stripe Card', daysAgoIso(14)],
    [mayaId, 'Maya Patel', pp1, 'Get "Shredded"', 149, 'subscription', 'paid', 'Apple Pay', daysAgoIso(22)],
    [alexId, 'Alex Rivera', pp3, '8-Week Nutrition Reset', 199, 'one_time', 'paid', 'Stripe Card', daysAgoIso(24)],
    [null, 'Priya Nair', pp2, '1-on-1 Elite Coaching', 299, 'subscription', 'paid', 'Stripe Card', daysAgoIso(1)],
    [gauravId, 'Gaurav Sharma', pp1, 'Get "Shredded"', 149, 'subscription', 'pending', 'Stripe Auto-Renew', daysAheadIso(16)],
  ];
  for (const s of salesData) {
    await query(
      `INSERT INTO sales (client_id, client_name, payment_plan_id, plan_title, amount, currency, billing_type, status, payment_method, created_at)
       VALUES ($1,$2,$3,$4,$5,'USD',$6,$7,$8,$9)`, s
    );
  }

  // 15. Resources
  const resRows = [
    ['Healthy eating tips.pdf', 'PDF', 'Nutrition', 'Practical flexible dieting strategies, restaurant swaps, and macro hacks for busy weeks.', 'https://myfit.app/resources/healthy-eating-tips.pdf', '1.8 MB', '12 pages', JSON.stringify(['Nutrition', 'Habits']), JSON.stringify([gauravId, sarahId]), 1, 47],
    ['Macro & 1-for-1 Food Swap Guide', 'Guide', 'Nutrition', 'Quick reference chart showing exact gram-to-serving conversions and protein substitutions.', 'https://myfit.app/resources/swap-guide', '2.4 MB', '8 min read', JSON.stringify(['Macros', 'Meal Prep']), JSON.stringify([gauravId, mayaId]), 1, 63],
    ['Perfect Squat & Hinge Form Breakdown', 'Video', 'Fitness', 'Coach Teja walks through bracing, knee tracking, and common fixes for barbell squats.', 'https://myfit.app/videos/squat-breakdown', 'HD 1080p', '08:42', JSON.stringify(['Form', 'Strength']), JSON.stringify([gauravId, alexId]), 1, 89],
    ['Sunday Meal Prep Checklist', 'Checklist', 'Nutrition', '90-minute batch cooking workflow to prep 10 high-protein meals effortlessly.', 'https://myfit.app/resources/meal-prep-checklist', '640 KB', '5 min read', JSON.stringify(['Meal Prep']), JSON.stringify([sarahId]), 1, 31],
    ['Sleep & Recovery Playbook', 'PDF', 'Wellness', 'Evening wind-down checklist, hydration timing, and travel recovery rules.', 'https://myfit.app/resources/sleep-playbook.pdf', '3.1 MB', '16 pages', JSON.stringify(['Recovery', 'Sleep']), JSON.stringify([gauravId]), 1, 28],
  ];
  for (const r of resRows) {
    await query(
      `INSERT INTO resources (title, type, category, description, url_or_meta, size_label, duration_label, tags_json, assigned_client_ids_json, in_explore, views_count)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`, r
    );
  }

  // 16. Locations & Appointments
  const locOnline = await insertId(
    'INSERT INTO locations (name, kind, address_or_link, capacity, rooms_json, active) VALUES ($1,$2,$3,$4,$5,1)',
    ['MyFit Zoom Studio', 'Online Video', 'https://zoom.us/j/myfit-coach', 50, JSON.stringify(['Main Room', '1-on-1 Room A'])]
  );
  const locStudio = await insertId(
    'INSERT INTO locations (name, kind, address_or_link, capacity, rooms_json, active) VALUES ($1,$2,$3,$4,$5,1)',
    ['Downtown Performance Lab', 'In-Person Studio', '420 Market St, Suite 210', 16, JSON.stringify(['Strength Floor', 'Mobility Zone'])]
  );
  await query(
    'INSERT INTO locations (name, kind, address_or_link, capacity, rooms_json, active) VALUES ($1,$2,$3,$4,$5,1)',
    ['Sunset Park Turf', 'Outdoor', 'East Meadow Gate 3', 24, JSON.stringify(['Track Lane'])]
  );

  const apptRows = [
    ['HIIT Saturday Bootcamp', 'class', null, '', locStudio, 'Downtown Performance Lab', daysAheadIso(1), '09:00', '09:50', 50, 16, 11, JSON.stringify(['Gaurav Sharma', 'Maya Patel', 'Sarah (Sample Client)', 'Alex Rivera']), 'scheduled', '#F25C43', 'Bring water bottle & towel.'],
    ['Mobility & Core Flow', 'class', null, '', locOnline, 'MyFit Zoom Studio', daysAheadIso(3), '18:00', '18:45', 45, 30, 18, JSON.stringify(['Gaurav Sharma', 'Sarah (Sample Client)', 'Priya Nair']), 'scheduled', '#3B82F6', 'Mat + light resistance band needed.'],
    ['1-on-1 Progress & Macro Review', 'one_on_one', gauravId, 'Gaurav Sharma', locOnline, 'MyFit Zoom Studio', todayIso(), '16:00', '16:30', 30, 1, 1, JSON.stringify(['Gaurav Sharma']), 'scheduled', '#10B981', 'Review week 2 strength progress & carb targets.'],
    ['Discovery Consultation Call', 'one_on_one', null, 'Daniel Kim', locOnline, 'MyFit Zoom Studio', daysAheadIso(2), '11:00', '11:30', 30, 1, 1, JSON.stringify(['Daniel Kim']), 'pending', '#8B5CF6', 'Lead interested in 1-on-1 Elite Coaching.'],
    ['Form Check Session — Squats', 'one_on_one', alexId, 'Alex Rivera', locStudio, 'Downtown Performance Lab', daysAheadIso(4), '14:30', '15:15', 45, 1, 1, JSON.stringify(['Alex Rivera']), 'scheduled', '#F59E0B', 'Work on hip mobility & goblet/back squat depth.'],
  ];
  for (const a of apptRows) {
    await query(
      `INSERT INTO appointments (title, kind, client_id, client_name, coach_name, location_id, location_name, date, start_time, end_time, duration_mins, capacity, booked_count, attendees_json, status, color, notes)
       VALUES ($1,$2,$3,$4,'Teja Sai',$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`, a
    );
  }

  // 17. Smart Flows
  const flowRows = [
    ['New Client Onboarding Sequence', 'Automatically greets new clients, sends the Healthy Eating guide, and schedules their Day 7 check-in.', 'New Client Onboarded', 1, 18,
      JSON.stringify([
        { day: 0, type: 'message', title: 'Welcome Message', detail: 'Hey {{first_name}}! Welcome to MyFit. Complete your onboarding questions so I can finalize your plan.' },
        { day: 1, type: 'resource', title: 'Send Healthy Eating Tips PDF', detail: 'Auto-share Healthy eating tips.pdf inside direct messages.' },
        { day: 7, type: 'checkin_reminder', title: 'Week 1 Check-in Prompt', detail: 'Remind client to submit weight, waist & progress photos.' },
      ])],
    ['Lead Nurture & Conversion Drip', "3-step follow-up for new leads who haven't purchased a payment plan yet.", 'Lead Created', 1, 11,
      JSON.stringify([
        { day: 0, type: 'message', title: 'Instant Lead Greeting', detail: 'Thanks for reaching out! What is your #1 fitness goal right now?' },
        { day: 2, type: 'message', title: 'Share Client Transformation Story', detail: 'Send proof video & link to Get "Shredded" plan.' },
      ])],
    ['Plan Completing Soon Renewal Flow', "Reaches out 10 days before a client's program ends to celebrate wins and offer renewal.", '10 Days Before Plan End', 1, 4,
      JSON.stringify([
        { day: 0, type: 'message', title: 'Milestone Celebration', detail: "Amazing work hitting Week 11! Let's lock in your next phase." },
        { day: 3, type: 'payment_offer', title: 'Send Renewal Link', detail: 'Share loyalty subscription link for next 12-week block.' },
      ])],
  ];
  for (const f of flowRows) {
    await query(
      'INSERT INTO smart_flows (title, description, trigger_event, active, enrolled_count, steps_json) VALUES ($1,$2,$3,$4,$5,$6)', f
    );
  }

  // 18. Messages
  const msgRows = [
    [gauravId, 'coach', 'Teja Sai', 'Hey, how is the vacation going?', 'none', '', 1, 1, daysAgoIso(1) + ' 17:15:00'],
    [gauravId, 'client', 'Gaurav Sharma', 'Awesome! Thanks for swapping my workouts to bodyweight. Outdoors are so much fun.', 'none', '', 1, 1, daysAgoIso(1) + ' 17:19:00'],
    [gauravId, 'client', 'Gaurav Sharma', 'Quick check — how is my squat depth looking in the outdoor set?', 'video', 'outdoor_squat_form.mp4', 1, 1, daysAgoIso(1) + ' 17:21:00'],
    [gauravId, 'client', 'Gaurav Sharma', "While my diet is completely off, I'm able to pull through 50% of my workouts", 'none', '', 1, 1, daysAgoIso(1) + ' 17:21:00'],
    [gauravId, 'coach', 'Teja Sai', "Here's few healthy eating options while not being too restrictive.", 'none', '', 1, 1, daysAgoIso(1) + ' 17:28:00'],
    [gauravId, 'coach', 'Teja Sai', 'Healthy eating tips.pdf', 'pdf', 'Healthy eating tips.pdf', 1, 1, daysAgoIso(1) + ' 17:28:00'],
    [sarahId, 'client', 'Sarah (Sample Client)', 'Just finished Week 2 Day 1! Energy felt awesome today.', 'none', '', 0, 1, todayIso() + ' 09:42:00'],
    [mayaId, 'client', 'Maya Patel', 'Can we swap quinoa for sweet potato on Thursday lunch?', 'none', '', 0, 1, todayIso() + ' 11:10:00'],
  ];
  for (const m of msgRows) {
    await query(
      `INSERT INTO messages (client_id, sender_role, sender_name, body, attachment_type, attachment_label, read_by_coach, read_by_client, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`, m
    );
  }

  // 19. Broadcasts
  await query(
    `INSERT INTO broadcasts (title, segment, channel, body, recipient_count, open_rate, status, scheduled_for, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    ['Sunday Check-In Reminder', 'all_active', 'in_app_email', "Happy Sunday team! Don't forget to submit your weight, energy score, and progress photos before 8 PM tonight.", 14, 86, 'sent', '', daysAgoIso(5)]
  );
  await query(
    `INSERT INTO broadcasts (title, segment, channel, body, recipient_count, open_rate, status, scheduled_for, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    ['New HIIT Core Igniter Unlocked', 'all_active', 'push', 'Head to Explore -> Workouts to try the new 25-minute zero-equipment HIIT Core Igniter circuit!', 14, 79, 'sent', '', daysAgoIso(2)]
  );
  await query(
    `INSERT INTO broadcasts (title, segment, channel, body, recipient_count, open_rate, status, scheduled_for, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    ['Spring Transformation Challenge', 'leads', 'in_app_email', 'Doors are open for our 12-week Get "Shredded" cohort. Only 4 coaching spots left!', 6, 0, 'scheduled', daysAheadIso(3), todayIso()]
  );

  // 20. Check-ins
  await query(
    `INSERT INTO check_ins (client_id, client_name, submitted_at, status, weight_kg, body_fat_pct, waist_cm, sleep_hrs, energy_score, soreness_score, adherence_pct, client_note, coach_feedback, photo_labels_json, reviewed_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
    [sarahId, 'Sarah (Sample Client)', todayIso() + ' 08:15:00', 'pending', 63.4, 23.5, 72.5, 7.8, 8, 3, 92,
      'Feeling leaner around the waist this week! Water target was easy to hit except Tuesday.', '',
      JSON.stringify(['Front Pose · Week 2', 'Side Pose · Week 2', 'Back Pose · Week 2']), null]
  );
  await query(
    `INSERT INTO check_ins (client_id, client_name, submitted_at, status, weight_kg, body_fat_pct, waist_cm, sleep_hrs, energy_score, soreness_score, adherence_pct, client_note, coach_feedback, photo_labels_json, reviewed_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
    [gauravId, 'Gaurav Sharma', daysAgoIso(6) + ' 09:00:00', 'reviewed', 80.0, 18.5, 81.0, 7.5, 9, 4, 88,
      'Cable curls went up to 25 kg easily. Ready to progress leg press next session.',
      "Awesome progress Gaurav! Keep protein above 170g and let's add 2.5kg to barbell rows this week.",
      JSON.stringify(['25 Nov 2024', '05 Jan 2025', '25 Jan 2025']), daysAgoIso(5) + ' 14:20:00']
  );
  await query(
    `INSERT INTO check_ins (client_id, client_name, submitted_at, status, weight_kg, body_fat_pct, waist_cm, sleep_hrs, energy_score, soreness_score, adherence_pct, client_note, coach_feedback, photo_labels_json, reviewed_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
    [mayaId, 'Maya Patel', daysAgoIso(3) + ' 18:40:00', 'reviewed', 58.2, 21.0, 66.0, 8.0, 8, 2, 95,
      'Hit 6/6 workouts and stayed right inside my 1,480 calorie budget!',
      "Elite consistency Maya — your compliance is 95%. Let's keep everything locked in for your final week.",
      JSON.stringify(['Front · Week 11', 'Side · Week 11']), daysAgoIso(2) + ' 10:05:00']
  );

  // 21. Client Logs
  const waterHistory = [2200, 2600, 2400, 2000, 2800, 2200, 2000, 3100, 2500, 1900, 3200, 2600, 2400, 2000];
  for (let i = 13; i >= 0; i--) {
    const dt = daysAgoIso(i);
    await query(
      `INSERT INTO client_logs (client_id, log_date, log_type, value_num, value_unit, label, payload_json, created_at)
       VALUES ($1,$2,'water',$3,'ml','Daily hydration',$4,$5)`,
      [gauravId, dt, waterHistory[13 - i], JSON.stringify({ note: i === 0 ? 'Post-workout bottle' : '' }), dt + ' 12:00:00']
    );
  }
  const plankHistory = [
    { d: 21, secs: 75, kg: 14 }, { d: 17, secs: 82, kg: 15 }, { d: 14, secs: 90, kg: 16 },
    { d: 10, secs: 98, kg: 16 }, { d: 7, secs: 105, kg: 18 }, { d: 3, secs: 112, kg: 18 }, { d: 0, secs: 120, kg: 18 },
  ];
  for (const p of plankHistory) {
    const dt = daysAgoIso(p.d);
    await query(
      `INSERT INTO client_logs (client_id, log_date, log_type, value_num, value_unit, label, payload_json, created_at)
       VALUES ($1,$2,'workout',$3,'secs','Band Front Plank with Single Arm Reach',$4,$5)`,
      [gauravId, dt, p.secs, JSON.stringify({ weight_kg: p.kg, reps: `${p.secs} secs`, duration_mins: 52, calories: 320 }), dt + ' 17:30:00']
    );
  }
  const weightSeries = [83.2, 82.4, 81.8, 81.1, 80.6, 80.0];
  for (let idx = 0; idx < weightSeries.length; idx++) {
    const dt = daysAgoIso((weightSeries.length - 1 - idx) * 7);
    await query(
      `INSERT INTO client_logs (client_id, log_date, log_type, value_num, value_unit, label, payload_json, created_at)
       VALUES ($1,$2,'measurement',$3,'kg','Weight',$4,$5)`,
      [gauravId, dt, weightSeries[idx], JSON.stringify({ body_fat_pct: 20.5 - idx * 0.4 }), dt + ' 07:30:00']
    );
  }
  const mealsToday = [
    [125, 'Egg White', { meal_name: 'Breakfast', protein_g: 28.8, fat_g: 0.8, carbs_g: 1.6, amount_label: '8 Medium · 264 g' }, '08:15:00'],
    [140, 'Rice Cake', { meal_name: 'Breakfast', protein_g: 2.8, fat_g: 1.2, carbs_g: 29.1, amount_label: '3.99 Piece · 35.91 g' }, '08:16:00'],
    [43, 'Brussels Sprouts', { meal_name: 'Breakfast', protein_g: 3.4, fat_g: 0.3, carbs_g: 9.0, amount_label: '1 Serving · 100 g' }, '08:20:00'],
    [145, 'Avocado', { meal_name: 'Lunch', protein_g: 1.8, fat_g: 13.4, carbs_g: 7.7, amount_label: '0.5 Piece · 100 g' }, '13:05:00'],
    [35, 'Steamed Broccoli', { meal_name: 'Lunch', protein_g: 2.4, fat_g: 0.4, carbs_g: 7.2, amount_label: '1 Serving · 100 g' }, '13:05:00'],
    [330, 'Chicken Breast (Grilled)', { meal_name: 'Lunch', protein_g: 62, fat_g: 7.2, carbs_g: 0, amount_label: '200 gm' }, '13:05:00'],
  ];
  for (const m of mealsToday) {
    await query(
      `INSERT INTO client_logs (client_id, log_date, log_type, value_num, value_unit, label, payload_json, created_at)
       VALUES ($1,$2,'meal',$3,'kcal',$4,$5,$6)`,
      [gauravId, todayIso(), m[0], m[1], JSON.stringify(m[2]), `${todayIso()} ${m[3]}`]
    );
  }

  // 22. Live Sessions (Real-time coaching rooms)
  const ls1 = await insertId(
    `INSERT INTO live_sessions (title, session_type, host_name, workout_id, stream_room_url, status, scheduled_start, started_at, max_participants, active_count, notes)
     VALUES ($1,$2,'Teja Sai',$3,$4,'live',$5,$6,25,2,$7)`,
    ['Live Upper Body & Core Burn', 'group_class', w1, 'https://meet.jit.si/myfit-upper-burn', nowUtcStamp(), nowUtcStamp(), 'Grab medium dumbbells + water bottle!']
  );
  await query(
    `INSERT INTO session_participants (live_session_id, client_id, participant_name, role, status) VALUES
     ($1,$2,'Gaurav Sharma','client','joined'), ($1,$3,'Sarah (Sample Client)','client','joined')`,
    [ls1, gauravId, sarahId]
  );
  await query(
    `INSERT INTO session_messages (live_session_id, sender_name, sender_role, body) VALUES
     ($1,'Teja Sai','coach','Welcome team! Warmup starts in 2 minutes 🔥'),
     ($1,'Gaurav Sharma','client','Ready with my dumbbells!')`,
    [ls1]
  );
  await query(
    `INSERT INTO live_sessions (title, session_type, host_name, workout_id, stream_room_url, status, scheduled_start, max_participants, active_count, notes)
     VALUES ($1,'group_class','Teja Sai',$2,'https://meet.jit.si/myfit-hiit-sat','scheduled',$3,30,0,$4)`,
    ['Saturday HIIT Bootcamp Live', w6, daysAheadIso(1) + ' 09:00:00', 'Bodyweight & high energy circuit.']
  );
  await query(
    `INSERT INTO live_sessions (title, session_type, host_name, workout_id, stream_room_url, status, scheduled_start, max_participants, active_count, notes)
     VALUES ($1,'one_on_one','Teja Sai',NULL,'https://meet.jit.si/myfit-gaurav-check','scheduled',$2,2,0,$3)`,
    ['1-on-1 Form Review — Gaurav', daysAheadIso(2) + ' 16:00:00', 'Check barbell row & squat depth live.']
  );

  // 23. Configs
  await setConfig('explore_config', {
    featured_title: 'Bodybuilding 2.0',
    featured_subtitle: 'Our #1 rated 8-week muscle & sculpting program.',
    visible_tabs: { workouts: true, nutrition: true, resources: true, payment_plans: true },
    allow_client_bookmarks: true,
    show_payment_upsell: true,
    banner_theme: 'coral',
  });
  await setConfig('appointment_config', {
    timezone: 'Asia/Kolkata (IST)',
    buffer_mins: 15,
    cancellation_window_hrs: 12,
    auto_confirm: true,
    reminder_hours_before: 2,
    booking_link_slug: 'myfit-coach-teja',
    working_hours: [
      { day: 'Monday', open: true, start: '07:00', end: '19:00' },
      { day: 'Tuesday', open: true, start: '07:00', end: '19:00' },
      { day: 'Wednesday', open: true, start: '07:00', end: '19:00' },
      { day: 'Thursday', open: true, start: '07:00', end: '19:00' },
      { day: 'Friday', open: true, start: '07:00', end: '18:00' },
      { day: 'Saturday', open: true, start: '08:30', end: '13:00' },
      { day: 'Sunday', open: false, start: '09:00', end: '12:00' },
    ],
  });
  await setConfig('messaging_config', {
    welcome_message: 'Hey! Welcome to MyFit. I am Coach Teja — drop a message anytime and I will get back within 24 hours.',
    auto_reply_enabled: true,
    auto_reply_text: "Thanks for messaging! I'm currently coaching a live session and will reply shortly.",
    quiet_hours_start: '22:00',
    quiet_hours_end: '07:00',
    allow_client_media: true,
    read_receipts: true,
    signature: '— Coach Teja | MyFit',
  });
  await setConfig('checkin_config', {
    frequency: 'Weekly',
    due_day: 'Sunday',
    require_photos: true,
    questions: [
      'How did your energy and sleep feel this week (1–10)?',
      'Which workouts felt strongest or hardest?',
      'Any nutrition challenges, cravings, or travel coming up?',
      'One win you are proud of from the past 7 days?',
    ],
  });
  await setConfig('app_settings', {
    brand_name: 'MyFit',
    tagline: 'Coaching, Nutrition & Transformation — Unified',
    primary_color: '#F25C43',
    sidebar_color: '#2B3044',
    coach_name: 'Teja Sai',
    coach_email: 'coach@myfit.app',
    currency: 'USD',
    trial_days_left: 30,
    website_headline: 'Transform Your Body & Mind with Coach Teja',
    website_subheadline: 'Custom strength plans, flexible macro coaching with 1-for-1 meal swaps, and daily accountability inside your MyFit app.',
    website_about: 'With over 8 years of online and in-person transformation coaching, MyFit removes guesswork by putting your workouts, meals, hydration, check-ins, and coach chat in one seamless app.',
    website_cta: 'Start Your Transformation',
  });

  return true;
}

if (process.argv[1]?.endsWith('seed.js')) {
  const force = process.argv.includes('--force');
  seedDatabase({ force })
    .then((ran) => console.log(ran ? 'MyFit PostgreSQL database seeded successfully.' : 'PostgreSQL database already seeded (pass --force to reset).'))
    .catch((err) => { console.error(err); process.exitCode = 1; })
    .finally(() => closePool());
}
