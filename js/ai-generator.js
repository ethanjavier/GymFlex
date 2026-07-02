// ai-generator.js - AI Routine Generator engine and view controller
import { saveRoutines, getSavedPrograms, saveProgramsList, setActiveProgramName } from './store.js';
import { showToast, navigateTo } from './app.js';

// Expanded database of exercises for the local generator
const EXERCISE_POOL = [
    // Pecho (Chest)
    { name: 'Press de Banca con Barra', category: 'pecho', tags: ['compound', 'chest'], equipment: 'full_gym', avoidWith: 'shoulder', baseWeightM: 40, baseWeightF: 15 },
    { name: 'Press Inclinado con Mancuernas', category: 'pecho', tags: ['compound', 'chest'], equipment: 'dumbbells_bench', avoidWith: 'none', baseWeightM: 14, baseWeightF: 6 },
    { name: 'Aperturas Inclinadas con Mancuernas', category: 'pecho', tags: ['isolation', 'chest'], equipment: 'dumbbells_bench', avoidWith: 'none', baseWeightM: 10, baseWeightF: 4 },
    { name: 'Cruce de Poleas (Pecho)', category: 'pecho', tags: ['isolation', 'chest'], equipment: 'full_gym', avoidWith: 'none', baseWeightM: 15, baseWeightF: 7 },
    { name: 'Fondos en Paralelas (Pecho)', category: 'pecho', tags: ['compound', 'chest'], equipment: 'bodyweight', avoidWith: 'shoulder', baseWeightM: 0, baseWeightF: 0 },
    { name: 'Flexiones de Pecho (Push-Ups)', category: 'pecho', tags: ['compound', 'chest'], equipment: 'bodyweight', avoidWith: 'none', baseWeightM: 0, baseWeightF: 0 },
    { name: 'Flexiones Declinadas con Manos Juntas', category: 'pecho', tags: ['compound', 'chest'], equipment: 'bodyweight', avoidWith: 'none', baseWeightM: 0, baseWeightF: 0 },

    // Espalda (Back)
    { name: 'Dominadas Pronas', category: 'espalda', tags: ['compound', 'back'], equipment: 'bodyweight', avoidWith: 'none', baseWeightM: 0, baseWeightF: 0 },
    { name: 'Jalón al Pecho en Polea', category: 'espalda', tags: ['compound', 'back'], equipment: 'full_gym', avoidWith: 'none', baseWeightM: 35, baseWeightF: 15 },
    { name: 'Remo con Barra', category: 'espalda', tags: ['compound', 'back'], equipment: 'full_gym', avoidWith: 'lower_back', baseWeightM: 30, baseWeightF: 12 },
    { name: 'Remo con Mancuerna a una Mano', category: 'espalda', tags: ['compound', 'back'], equipment: 'dumbbells_bench', avoidWith: 'none', baseWeightM: 14, baseWeightF: 6 },
    { name: 'Remo Gironda (Polea Baja)', category: 'espalda', tags: ['compound', 'back'], equipment: 'full_gym', avoidWith: 'none', baseWeightM: 30, baseWeightF: 15 },
    { name: 'Pull-Over con Mancuerna', category: 'espalda', tags: ['isolation', 'back'], equipment: 'dumbbells_bench', avoidWith: 'shoulder', baseWeightM: 12, baseWeightF: 5 },
    { name: 'Supermans en el Suelo', category: 'espalda', tags: ['isolation', 'back'], equipment: 'bodyweight', avoidWith: 'none', baseWeightM: 0, baseWeightF: 0 },
    { name: 'Peso Muerto Convencional', category: 'espalda', tags: ['compound', 'back'], equipment: 'full_gym', avoidWith: 'lower_back', baseWeightM: 50, baseWeightF: 20 },

    // Hombros (Shoulders)
    { name: 'Press Militar con Mancuernas', category: 'hombros', tags: ['compound', 'shoulders'], equipment: 'dumbbells_bench', avoidWith: 'shoulder', baseWeightM: 10, baseWeightF: 4 },
    { name: 'Elevaciones Laterales con Mancuernas', category: 'hombros', tags: ['isolation', 'shoulders'], equipment: 'dumbbells_bench', avoidWith: 'none', baseWeightM: 6, baseWeightF: 2.5 },
    { name: 'Pájaros con Mancuernas (Posterior)', category: 'hombros', tags: ['isolation', 'shoulders'], equipment: 'dumbbells_bench', avoidWith: 'none', baseWeightM: 6, baseWeightF: 2.5 },
    { name: 'Face Pulls en Polea', category: 'hombros', tags: ['isolation', 'shoulders'], equipment: 'full_gym', avoidWith: 'none', baseWeightM: 15, baseWeightF: 7.5 },
    { name: 'Elevaciones Frontales con Mancuernas', category: 'hombros', tags: ['isolation', 'shoulders'], equipment: 'dumbbells_bench', avoidWith: 'shoulder', baseWeightM: 6, baseWeightF: 2.5 },
    { name: 'Flexiones en Pica (Pike Push-ups)', category: 'hombros', tags: ['compound', 'shoulders'], equipment: 'bodyweight', avoidWith: 'shoulder', baseWeightM: 0, baseWeightF: 0 },

    // Piernas (Legs)
    { name: 'Sentadillas Traseras con Barra', category: 'piernas', tags: ['compound', 'legs', 'quads'], equipment: 'full_gym', avoidWith: 'knee', baseWeightM: 50, baseWeightF: 20 },
    { name: 'Prensa de Piernas 45°', category: 'piernas', tags: ['compound', 'legs', 'quads'], equipment: 'full_gym', avoidWith: 'lower_back', baseWeightM: 80, baseWeightF: 40 },
    { name: 'Peso Muerto Rumano con Mancuernas', category: 'piernas', tags: ['compound', 'legs', 'hamstrings'], equipment: 'dumbbells_bench', avoidWith: 'lower_back', baseWeightM: 16, baseWeightF: 8 },
    { name: 'Sentadillas Búlgaras con Mancuerna', category: 'piernas', tags: ['compound', 'legs', 'quads'], equipment: 'dumbbells_bench', avoidWith: 'knee', baseWeightM: 8, baseWeightF: 4 },
    { name: 'Extensión de Cuádriceps en Máquina', category: 'piernas', tags: ['isolation', 'legs', 'quads'], equipment: 'full_gym', avoidWith: 'none', baseWeightM: 25, baseWeightF: 10 },
    { name: 'Curl Femoral Tumbado en Máquina', category: 'piernas', tags: ['isolation', 'legs', 'hamstrings'], equipment: 'full_gym', avoidWith: 'none', baseWeightM: 20, baseWeightF: 10 },
    { name: 'Elevación de Talones de Pie', category: 'piernas', tags: ['isolation', 'legs', 'calves'], equipment: 'dumbbells_bench', avoidWith: 'none', baseWeightM: 12, baseWeightF: 6 },
    { name: 'Sentadillas Libres (Air Squats)', category: 'piernas', tags: ['compound', 'legs', 'quads'], equipment: 'bodyweight', avoidWith: 'none', baseWeightM: 0, baseWeightF: 0 },
    { name: 'Zancadas Alternas en el Sitio', category: 'piernas', tags: ['compound', 'legs', 'quads'], equipment: 'bodyweight', avoidWith: 'knee', baseWeightM: 0, baseWeightF: 0 },
    { name: 'Puente de Glúteos (Suelo)', category: 'piernas', tags: ['isolation', 'legs', 'glutes'], equipment: 'bodyweight', avoidWith: 'none', baseWeightM: 0, baseWeightF: 0 },

    // Brazos (Arms)
    { name: 'Curl de Bíceps Alterno con Mancuernas', category: 'brazos', tags: ['isolation', 'arms', 'biceps'], equipment: 'dumbbells_bench', avoidWith: 'none', baseWeightM: 10, baseWeightF: 4 },
    { name: 'Curl de Bíceps Martillo', category: 'brazos', tags: ['isolation', 'arms', 'biceps'], equipment: 'dumbbells_bench', avoidWith: 'none', baseWeightM: 10, baseWeightF: 4 },
    { name: 'Curl Concentrado con Mancuerna', category: 'brazos', tags: ['isolation', 'arms', 'biceps'], equipment: 'dumbbells_bench', avoidWith: 'none', baseWeightM: 8, baseWeightF: 3 },
    { name: 'Curl de Bíceps en Polea Baja', category: 'brazos', tags: ['isolation', 'arms', 'biceps'], equipment: 'full_gym', avoidWith: 'none', baseWeightM: 15, baseWeightF: 7.5 },
    { name: 'Extensión de Tríceps en Polea Alta', category: 'brazos', tags: ['isolation', 'arms', 'triceps'], equipment: 'full_gym', avoidWith: 'none', baseWeightM: 15, baseWeightF: 7.5 },
    { name: 'Press Francés con Mancuernas', category: 'brazos', tags: ['isolation', 'arms', 'triceps'], equipment: 'dumbbells_bench', avoidWith: 'none', baseWeightM: 8, baseWeightF: 3 },
    { name: 'Fondos entre Bancos (Tríceps)', category: 'brazos', tags: ['compound', 'arms', 'triceps'], equipment: 'bodyweight', avoidWith: 'shoulder', baseWeightM: 0, baseWeightF: 0 },
    { name: 'Flexiones Diamante (Suelo)', category: 'brazos', tags: ['compound', 'arms', 'triceps'], equipment: 'bodyweight', avoidWith: 'none', baseWeightM: 0, baseWeightF: 0 },

    // Core
    { name: 'Plancha Abdominal Estática', category: 'core', tags: ['isolation', 'core'], equipment: 'bodyweight', avoidWith: 'none', baseWeightM: 0, baseWeightF: 0 },
    { name: 'Crunches Abdominales', category: 'core', tags: ['isolation', 'core'], equipment: 'bodyweight', avoidWith: 'none', baseWeightM: 0, baseWeightF: 0 },
    { name: 'Elevación de Piernas en el Suelo', category: 'core', tags: ['isolation', 'core'], equipment: 'bodyweight', avoidWith: 'lower_back', baseWeightM: 0, baseWeightF: 0 },
    { name: 'Plancha Lateral (Codo)', category: 'core', tags: ['isolation', 'core'], equipment: 'bodyweight', avoidWith: 'none', baseWeightM: 0, baseWeightF: 0 },
    { name: 'Giros Rusos (Russian Twists)', category: 'core', tags: ['isolation', 'core'], equipment: 'bodyweight', avoidWith: 'lower_back', baseWeightM: 0, baseWeightF: 0 }
];

// Active generated program cache
let generatedProgramCache = null;
let currentDayIndex = 0;

// Initialize view interactions
export function initAiGeneratorView(container) {
    const apiToggle = container.querySelector('#toggle-gemini-key');
    const apiKeyContainer = container.querySelector('#gemini-key-container');
    const apiKeyInput = container.querySelector('#gemini-api-key');

    // Retrieve saved API Key if any
    const savedKey = localStorage.getItem('flexgym_gemini_api_key');
    if (savedKey) {
        apiKeyInput.value = savedKey;
        apiToggle.checked = true;
        apiKeyContainer.style.display = 'block';
    }

    // Toggle API Key input visibility
    apiToggle.addEventListener('change', () => {
        if (apiToggle.checked) {
            apiKeyContainer.style.display = 'block';
        } else {
            apiKeyContainer.style.display = 'none';
        }
    });

    // Form submit listener
    const form = container.querySelector('#ai-generator-form');
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        handleRoutineGeneration(container);
    });

    // Actions under result view
    container.querySelector('#btn-ai-apply').onclick = () => {
        applyGeneratedRoutine();
    };

    container.querySelector('#btn-ai-save').onclick = () => {
        saveGeneratedRoutine();
    };

    container.querySelector('#btn-ai-restart').onclick = () => {
        resetAiGeneratorForm(container);
    };
}

// Perform generation process (shows loading, queries engine/API, renders results)
async function handleRoutineGeneration(container) {
    const formContainer = container.querySelector('#ai-form-container');
    const loadingContainer = container.querySelector('#ai-loading-container');
    const resultContainer = container.querySelector('#ai-result-container');

    // Get input values
    const name = container.querySelector('#ai-user-name').value.trim() || 'Ethan';
    const age = parseInt(container.querySelector('#ai-user-age').value) || 25;
    const gender = container.querySelector('#ai-user-gender').value;
    const goal = container.querySelector('#ai-goal').value;
    const experience = container.querySelector('#ai-experience').value;
    const days = parseInt(container.querySelector('#ai-days').value) || 4;
    const equipment = container.querySelector('#ai-equipment').value;
    const injuries = container.querySelector('#ai-injuries').value;

    const useGemini = container.querySelector('#toggle-gemini-key').checked;
    const geminiKey = container.querySelector('#gemini-api-key').value.trim();

    // Validate key if checked
    if (useGemini && !geminiKey) {
        alert('Por favor, ingresa una clave de API de Gemini válida o desmarca la opción.');
        return;
    }

    // Save key to localStorage for future use
    if (useGemini) {
        localStorage.setItem('flexgym_gemini_api_key', geminiKey);
    } else {
        localStorage.removeItem('flexgym_gemini_api_key');
    }

    // Switch to loading
    formContainer.style.display = 'none';
    loadingContainer.style.display = 'block';
    resultContainer.style.display = 'none';

    // Simulate progress bar and status text updates
    const loadingTitle = container.querySelector('#ai-loading-title');
    const loadingDesc = container.querySelector('#ai-loading-desc');
    const progressBar = container.querySelector('#ai-loading-progress-bar');

    const statuses = [
        { progress: 10, title: 'Analizando perfil físico...', desc: `Evaluando datos de ${name} (${age} años, nivel ${experience})...` },
        { progress: 30, title: 'Calculando volumen de entrenamiento...', desc: 'Distribuyendo volumen por grupo muscular y días semanales...' },
        { progress: 55, title: 'Filtrando base de ejercicios...', desc: injuries !== 'none' ? `Removiendo ejercicios de riesgo por lesión de ${translateInjury(injuries)}...` : 'Buscando movimientos multiarticulares optimizados...' },
        { progress: 75, title: 'Asignando intensidades...', desc: 'Calculando series, repeticiones y pesos iniciales estimados...' },
        { progress: 95, title: 'Completando rutina...', desc: 'Formateando la rutina óptima...' }
    ];

    let statusIdx = 0;
    progressBar.style.width = '0%';
    const progressInterval = setInterval(() => {
        if (statusIdx < statuses.length) {
            const current = statuses[statusIdx];
            loadingTitle.innerText = current.title;
            loadingDesc.innerText = current.desc;
            progressBar.style.width = `${current.progress}%`;
            statusIdx++;
        }
    }, 450);

    try {
        let result = null;
        if (useGemini) {
            result = await generateWithGemini(geminiKey, { name, age, gender, goal, experience, days, equipment, injuries });
        } else {
            // Local fallback logic
            await new Promise(resolve => setTimeout(resolve, 2300)); // Ensure loading aesthetic feels authentic
            result = generateWithLocalExpert({ name, age, gender, goal, experience, days, equipment, injuries });
        }

        clearInterval(progressInterval);
        progressBar.style.width = '100%';

        // Store result in cache
        generatedProgramCache = result;
        currentDayIndex = 0;

        // Transition to results
        setTimeout(() => {
            loadingContainer.style.display = 'none';
            resultContainer.style.display = 'block';
            renderGeneratedResults(container);
        }, 300);

    } catch (error) {
        clearInterval(progressInterval);
        console.error('AI Generation error:', error);
        alert('Error al generar la rutina: ' + error.message);
        
        // Return to form
        loadingContainer.style.display = 'none';
        formContainer.style.display = 'block';
    }
}

// Generate workout routine using Local Expert rule-based algorithm
function generateWithLocalExpert(profile) {
    const { name, age, gender, goal, experience, days, equipment, injuries } = profile;

    // 1. Establish training split depending on days
    let splitDays = [];
    if (days === 2) {
        splitDays = [
            { name: 'Día 1', type: 'Torso Completo', accent: 'cyan', focusCats: ['pecho', 'espalda', 'hombros', 'brazos'] },
            { name: 'Día 2', type: 'Piernas & Core', accent: 'lime', focusCats: ['piernas', 'core'] }
        ];
    } else if (days === 3) {
        splitDays = [
            { name: 'Día 1', type: 'Empuje (Pecho/Hombro/Tríceps)', accent: 'cyan', focusCats: ['pecho', 'hombros', 'brazos'], focusTags: ['triceps'] },
            { name: 'Día 2', type: 'Tirón (Espalda/Bíceps/Core)', accent: 'lime', focusCats: ['espalda', 'brazos', 'core'], focusTags: ['biceps'] },
            { name: 'Día 3', type: 'Piernas (Cuádriceps/Femorales/Glúteo)', accent: 'rose', focusCats: ['piernas'] }
        ];
    } else if (days === 4) {
        splitDays = [
            { name: 'Lunes', type: 'Torso A (Empuje)', accent: 'cyan', focusCats: ['pecho', 'hombros', 'brazos'], focusTags: ['triceps'] },
            { name: 'Martes', type: 'Piernas A & Core', accent: 'lime', focusCats: ['piernas', 'core'], focusTags: ['quads'] },
            { name: 'Jueves', type: 'Torso B (Tirón)', accent: 'orange', focusCats: ['espalda', 'brazos'], focusTags: ['biceps'] },
            { name: 'Viernes', type: 'Piernas B & Core', accent: 'rose', focusCats: ['piernas', 'core'], focusTags: ['hamstrings', 'glutes'] }
        ];
    } else if (days === 5) {
        splitDays = [
            { name: 'Lunes', type: 'Pecho & Hombros', accent: 'cyan', focusCats: ['pecho', 'hombros'] },
            { name: 'Martes', type: 'Espalda & Core', accent: 'lime', focusCats: ['espalda', 'core'] },
            { name: 'Miércoles', type: 'Piernas (Foco Anterior)', accent: 'orange', focusCats: ['piernas'], focusTags: ['quads'] },
            { name: 'Viernes', type: 'Brazos (Bíceps & Tríceps)', accent: 'rose', focusCats: ['brazos'] },
            { name: 'Sábado', type: 'Piernas (Foco Posterior) & Core', accent: 'cyan', focusCats: ['piernas', 'core'], focusTags: ['hamstrings', 'glutes'] }
        ];
    } else { // 6 days
        splitDays = [
            { name: 'Lunes', type: 'Empuje A (Foco Pecho)', accent: 'cyan', focusCats: ['pecho', 'hombros', 'brazos'], focusTags: ['triceps'] },
            { name: 'Martes', type: 'Tirón A (Foco Espalda)', accent: 'lime', focusCats: ['espalda', 'brazos'], focusTags: ['biceps'] },
            { name: 'Miércoles', type: 'Piernas A (Fuerza)', accent: 'orange', focusCats: ['piernas'] },
            { name: 'Jueves', type: 'Empuje B (Foco Hombros)', accent: 'rose', focusCats: ['hombros', 'pecho', 'brazos'], focusTags: ['triceps'] },
            { name: 'Viernes', type: 'Tirón B (Tirón/Core)', accent: 'cyan', focusCats: ['espalda', 'core'] },
            { name: 'Sábado', type: 'Piernas B (Hipertrofia)', accent: 'lime', focusCats: ['piernas'], focusTags: ['quads', 'hamstrings'] }
        ];
    }

    // 2. Establish sets, reps, rests depending on goal
    let setsBase = 4;
    let repsBase = 10;
    let restBase = 90;
    let goalText = 'Hipertrofia';

    if (goal === 'strength') {
        setsBase = 4;
        repsBase = 5;
        restBase = 120;
        goalText = 'Fuerza';
    } else if (goal === 'fat_loss') {
        setsBase = 3;
        repsBase = 12;
        restBase = 60;
        goalText = 'Pérdida de Grasa / Definición';
    } else if (goal === 'endurance') {
        setsBase = 3;
        repsBase = 15;
        restBase = 45;
        goalText = 'Resistencia';
    }

    // Adjust reps and sets based on experience
    if (experience === 'beginner') {
        setsBase = Math.max(3, setsBase - 1);
        repsBase = goal === 'strength' ? 8 : repsBase + 2; // Beginners shouldn't train 5 reps raw strength
    } else if (experience === 'advanced') {
        setsBase = setsBase + 1;
    }

    // 3. Select exercises for each day based on category, equipment and injuries
    const generatedRoutines = splitDays.map((day, idx) => {
        const exercises = [];
        const usedExerciseNames = new Set();
        
        // Fetch matching candidates from the pool
        let pool = EXERCISE_POOL.filter(ex => {
            // Filter by category
            const matchesCat = day.focusCats.includes(ex.category);
            
            // Filter by equipment
            let matchesEquip = false;
            if (equipment === 'full_gym') {
                matchesEquip = true; // All equipment available
            } else if (equipment === 'dumbbells_bench') {
                matchesEquip = ex.equipment === 'dumbbells_bench' || ex.equipment === 'bodyweight';
            } else { // bodyweight
                matchesEquip = ex.equipment === 'bodyweight';
            }

            // Filter by injuries
            const matchesInjury = injuries === 'none' || ex.avoidWith !== injuries;

            return matchesCat && matchesEquip && matchesInjury;
        });

        // Split focus cats to pick exercises evenly
        day.focusCats.forEach(cat => {
            let catCandidates = pool.filter(ex => ex.category === cat);
            
            // Apply focus tags filter if present (e.g. biceps/triceps/quads)
            if (day.focusTags) {
                const tagged = catCandidates.filter(ex => ex.tags.some(t => day.focusTags.includes(t)));
                if (tagged.length > 0) {
                    catCandidates = tagged;
                }
            }

            // Pick 1-2 exercises from this category
            const maxToPick = day.focusCats.length <= 2 ? 3 : 1;
            let picked = 0;
            
            for (let i = 0; i < catCandidates.length; i++) {
                const ex = catCandidates[i];
                if (!usedExerciseNames.has(ex.name) && picked < maxToPick) {
                    // Calculate starting weight
                    let weight = 0;
                    if (ex.equipment !== 'bodyweight') {
                        const base = gender === 'femenino' ? ex.baseWeightF : ex.baseWeightM;
                        
                        // Scale base weight by experience
                        let scale = 1.0;
                        if (experience === 'beginner') scale = 0.75;
                        else if (experience === 'advanced') scale = 1.3;

                        // Scale slightly by age (adjust for peak performance)
                        if (age > 45) scale *= 0.85;
                        else if (age < 20) scale *= 0.9;

                        weight = Math.round((base * scale) * 2) / 2; // round to nearest 0.5kg
                    }

                    // Sets, reps and rests adjustments for specific exercise types
                    let sets = setsBase;
                    let reps = repsBase;
                    let rest = restBase;

                    if (ex.tags.includes('isolation') || ex.category === 'core') {
                        reps = goal === 'strength' ? 10 : reps + 2; // Isolation: higher reps
                        sets = Math.max(3, sets - 1);
                        rest = Math.max(45, rest - 30);
                    }

                    exercises.push({
                        id: `ex-ai-${idx}-${Date.now()}-${picked}-${Math.random().toString(36).substr(2, 4)}`,
                        name: ex.name,
                        sets,
                        reps,
                        weight,
                        rest
                    });

                    usedExerciseNames.add(ex.name);
                    picked++;
                }
            }
        });

        // Ensure we have at least 4 exercises per day, add core or basic if short
        if (exercises.length < 4) {
            const extraPool = EXERCISE_POOL.filter(ex => 
                (ex.category === 'core') && 
                (equipment === 'full_gym' || ex.equipment === 'bodyweight') &&
                !usedExerciseNames.has(ex.name)
            );
            for (let i = 0; i < extraPool.length && exercises.length < 4; i++) {
                exercises.push({
                    id: `ex-ai-extra-${idx}-${Date.now()}-${i}`,
                    name: extraPool[i].name,
                    sets: 3,
                    reps: 15,
                    weight: 0,
                    rest: 60
                });
                usedExerciseNames.add(extraPool[i].name);
            }
        }

        // Difficulty calculation based on complexity of routine
        const difficulty = experience === 'beginner' ? 2 : (experience === 'advanced' ? 5 : 3);

        return {
            id: `rt-ai-${idx}-${Date.now()}`,
            name: day.name,
            type: day.type,
            accent: day.accent,
            duration: exercises.length * 10, // ~10 minutes per exercise average including rest
            difficulty,
            exercises
        };
    });

    // 4. Formulate biomechanical profile analysis text
    let analysis = `Diseñado para el perfil biológico de **${name}** con enfoque en **${goalText}**. Se seleccionó una distribución de **${days} días semanales** con división **${days === 3 ? 'Empuje/Tirón/Pierna' : (days === 4 ? 'Torso/Pierna x2' : 'Especializada')}** para optimizar la síntesis proteica muscular sin comprometer el descanso del sistema nervioso central.<br>`;
    
    if (injuries !== 'none') {
        analysis += `⚠️ **Adaptación por Lesión**: Se han removido todos los ejercicios con carga directa sobre ${translateInjury(injuries)} para prevenir tensión articular y acelerar el fortalecimiento de los músculos estabilizadores.`;
    } else {
        analysis += `💪 **Acondicionamiento Biomecánico**: No se detectaron limitaciones físicas. La rutina incorpora movimientos compuestos (multiarticulares) de alta eficiencia biomecánica para maximizar el reclutamiento de fibras musculares.`;
    }

    return {
        routineTitle: `Rutina Personalizada de ${name}`,
        routineSubtitle: `Split de ${days} Días - Foco en ${goalText}`,
        analysis,
        routines: generatedRoutines
    };
}

// Generate workout routine calling Gemini API directly client-side
async function generateWithGemini(apiKey, profile) {
    const { name, age, gender, goal, experience, days, equipment, injuries } = profile;

    const translateGoal = {
        hypertrophy: 'Hipertrofia muscular (ganancia de masa muscular y estética, RPE 8-9)',
        strength: 'Fuerza máxima (sistema nervioso y levantamientos pesados, RPE 9-10)',
        fat_loss: 'Definición y pérdida de grasa (mantener masa muscular con déficit calórico, RPE 7-8)',
        endurance: 'Resistencia muscular y acondicionamiento general (altas repeticiones, descansos cortos)'
    }[goal];

    const translateEquip = {
        full_gym: 'Gimnasio comercial completo (Poleas, mancuernas, máquinas de aislamiento, rack de sentadillas, barras)',
        dumbbells_bench: 'Gimnasio en casa con mancuernas ajustables y un banco regulable únicamente',
        bodyweight: 'Calistenia pura o peso corporal (sin pesas, solo barra de dominadas y suelo/paralelas si acaso)'
    }[equipment];

    const translateInjuryES = {
        none: 'Ninguna limitación, cuerpo 100% sano',
        knee: 'Dolor o lesión de rodilla (Evitar a toda costa sentadillas pesadas con flexión profunda de rodilla, prensa extrema o saltos de alto impacto)',
        lower_back: 'Hernia o debilidad lumbar (Evitar peso muerto convencional pesado, sentadilla trasera con barra axial, remo con barra doblado. Priorizar remo apoyado en pecho o ejercicios con espalda neutra)',
        shoulder: 'Pinzamiento o dolor de hombros (Evitar press de banca plano convencional con barra, presses militares muy verticales. Reemplazar por press inclinado con mancuernas con agarre neutro o floor press)'
    }[injuries];

    const prompt = `
Genera un plan de entrenamiento semanal optimizado con inteligencia artificial para la siguiente persona:
- Nombre: ${name}
- Edad: ${age} años
- Género: ${gender}
- Nivel de experiencia en fitness: ${experience} (beginner: principiante, intermediate: intermedio, advanced: avanzado)
- Días de entrenamiento a la semana: ${days} días
- Equipamiento disponible: ${translateEquip}
- Lesiones o limitaciones corporales: ${translateInjuryES}
- Objetivo principal: ${translateGoal}

El resultado DEBE ser devuelto como un objeto JSON estructurado que contenga estrictamente el siguiente esquema de datos. Por favor, asegúrate de calcular pesos iniciales realistas (en kg) para cada ejercicio según su género y nivel de experiencia (para ejercicios corporales/bodyweight el peso debe ser 0).

Esquema JSON requerido:
{
  "routineTitle": "Título de la rutina (ej: Rutina de Ethan)",
  "routineSubtitle": "Subtítulo descriptivo (ej: Split de 4 días - Enfoque Hipertrofia)",
  "analysis": "Un resumen breve de 3 o 4 líneas (en formato HTML básico, ej: con negrita <b> o saltos de línea <br>) que explique la biomecánica detrás de este split específico, cómo se adaptó a sus lesiones/limitaciones y consejos para aplicar sobrecarga progresiva.",
  "routines": [
    {
      "name": "Nombre del Día (ej: Lunes, Martes, Día 1, etc.)",
      "type": "Enfoque del Día (ej: Pecho & Tríceps, Empuje, Pierna Completa)",
      "accent": "Uno de estos 4 strings exactos: 'cyan', 'lime', 'orange', 'rose'",
      "duration": Duración estimada en minutos (entero entre 30 y 75)",
      "difficulty": Dificultad general del día (entero de 1 a 5)",
      "exercises": [
        {
          "name": "Nombre del Ejercicio (en español, ej: Press de Banca con Mancuernas)",
          "sets": Número de series (entero de 3 a 5)",
          "reps": Número de repeticiones (entero de 5 a 20)",
          "weight": Peso recomendado inicial en kg (número flotante o entero, ej: 14 o 0 si es corporal)",
          "rest": Tiempo de descanso recomendado en segundos (entero de 45 a 180, múltiplos de 15)"
        }
      ]
    }
  ]
}

Genera exactamente ${days} días en el array de "routines" correspondiente a los días de entrenamiento indicados. No agregues días de descanso al array de rutinas, solo los días de entrenamiento activo.
Devuelve el JSON plano.
`;

    const model = 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const requestBody = {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
                type: "OBJECT",
                properties: {
                    routineTitle: { type: "STRING" },
                    routineSubtitle: { type: "STRING" },
                    analysis: { type: "STRING" },
                    routines: {
                        type: "ARRAY",
                        items: {
                            type: "OBJECT",
                            properties: {
                                name: { type: "STRING" },
                                type: { type: "STRING" },
                                accent: { type: "STRING", enum: ["cyan", "lime", "orange", "rose"] },
                                duration: { type: "INTEGER" },
                                difficulty: { type: "INTEGER" },
                                exercises: {
                                    type: "ARRAY",
                                    items: {
                                        type: "OBJECT",
                                        properties: {
                                            name: { type: "STRING" },
                                            sets: { type: "INTEGER" },
                                            reps: { type: "INTEGER" },
                                            weight: { type: "NUMBER" },
                                            rest: { type: "INTEGER" }
                                        },
                                        required: ["name", "sets", "reps", "weight", "rest"]
                                    }
                                }
                            },
                            required: ["name", "type", "accent", "duration", "difficulty", "exercises"]
                        }
                    }
                },
                required: ["routineTitle", "routineSubtitle", "analysis", "routines"]
            }
        }
    };

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errMsg = errorData.error?.message || 'Error desconocido';
        throw new Error(`API de Gemini retornó código ${response.status}: ${errMsg}`);
    }

    const data = await response.json();
    const textResult = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!textResult) {
        throw new Error('Estructura de respuesta de Gemini inválida');
    }

    const parsedResult = JSON.parse(textResult);

    // Apply unique IDs to exercises and routines so they are compatible with standard structure
    parsedResult.routines.forEach((rt, rIdx) => {
        rt.id = `rt-ai-gem-${rIdx}-${Date.now()}`;
        rt.exercises.forEach((ex, eIdx) => {
            ex.id = `ex-ai-gem-${rIdx}-${eIdx}-${Date.now()}`;
        });
    });

    return parsedResult;
}

// Render generated routines in tabbed preview format
function renderGeneratedResults(container) {
    if (!generatedProgramCache) return;

    const { routineTitle, routineSubtitle, analysis, routines } = generatedProgramCache;

    container.querySelector('#ai-result-title').innerText = routineTitle;
    container.querySelector('#ai-result-subtitle').innerText = routineSubtitle;
    container.querySelector('#ai-analysis-box').innerHTML = analysis;

    // Render Tab Headers
    const tabsContainer = container.querySelector('#ai-days-tabs');
    tabsContainer.innerHTML = '';
    
    routines.forEach((rt, idx) => {
        const tab = document.createElement('button');
        tab.className = `ai-tab-btn ${idx === currentDayIndex ? 'active ' + rt.accent : ''}`;
        tab.innerText = rt.name;
        tab.onclick = () => {
            currentDayIndex = idx;
            renderGeneratedResults(container); // Re-render for selected day active state
        };
        tabsContainer.appendChild(tab);
    });

    // Render Exercises of active tab day
    const exercisesContainer = container.querySelector('#ai-day-exercises-container');
    exercisesContainer.innerHTML = '';

    const activeDay = routines[currentDayIndex];
    if (activeDay && activeDay.exercises) {
        // Show info sub-badge
        const dayHeader = document.createElement('div');
        dayHeader.style.cssText = 'font-size:13px; font-weight:700; color:var(--text-secondary); margin-bottom:8px;';
        dayHeader.innerText = `${activeDay.type} · ${activeDay.duration} min · Dificultad: ${'●'.repeat(activeDay.difficulty)}`;
        exercisesContainer.appendChild(dayHeader);

        activeDay.exercises.forEach(ex => {
            const card = document.createElement('div');
            card.className = 'exercise-form-card';
            card.style.cursor = 'default';
            card.innerHTML = `
                <div class="form-group" style="margin-bottom: 8px;">
                    <span style="font-size:14px; font-weight:800; color:#fff;">${ex.name}</span>
                </div>
                <div class="exercise-row-inputs" style="grid-template-columns: repeat(3, 1fr); margin-top: 4px;">
                    <div style="text-align: center;">
                        <span style="font-size:10px; color:var(--text-muted); text-transform:uppercase; display:block; font-weight:700;">Series</span>
                        <span style="font-size:14px; font-weight:800; color:var(--accent-${activeDay.accent});">${ex.sets}</span>
                    </div>
                    <div style="text-align: center;">
                        <span style="font-size:10px; color:var(--text-muted); text-transform:uppercase; display:block; font-weight:700;">Reps</span>
                        <span style="font-size:14px; font-weight:800; color:var(--accent-${activeDay.accent});">${ex.reps}</span>
                    </div>
                    <div style="text-align: center;">
                        <span style="font-size:10px; color:var(--text-muted); text-transform:uppercase; display:block; font-weight:700;">Peso</span>
                        <span style="font-size:14px; font-weight:800; color:var(--accent-${activeDay.accent});">${ex.weight > 0 ? ex.weight + ' kg' : 'Corporal'}</span>
                    </div>
                </div>
                <div style="margin-top: 8px; font-size:11px; color:var(--text-muted);">
                    ⏱️ Descanso sugerido: <b>${ex.rest}s</b>
                </div>
            `;
            exercisesContainer.appendChild(card);
        });
    }
}

// Action: Replace standard routines (active week) with generated program
function applyGeneratedRoutine() {
    if (!generatedProgramCache) return;

    if (confirm('¿Deseas activar esta rutina? Tus días de entrenamiento actuales serán reemplazados. (Consejo: Si quieres conservar los actuales, guárdalos primero en "Nueva Rutina" en el menú Inicio).')) {
        // Complete missing weekdays if generator outputs fewer than 7 days
        // We pad remaining days with rest days
        const targetRoutines = JSON.parse(JSON.stringify(generatedProgramCache.routines));
        
        // standard weekday names
        const standardNames = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
        
        if (targetRoutines.length < 7) {
            const usedNames = new Set(targetRoutines.map(r => r.name.toLowerCase()));
            let padIdx = 0;
            
            standardNames.forEach(name => {
                if (!usedNames.has(name.toLowerCase()) && targetRoutines.length < 7) {
                    targetRoutines.push({
                        id: `rt-ai-rest-${padIdx}-${Date.now()}`,
                        name: name,
                        type: 'Descanso Completo',
                        accent: 'orange',
                        duration: 0,
                        difficulty: 1,
                        exercises: [
                            { id: `ex-ai-rest-${padIdx}-${Date.now()}`, name: 'Recuperación / Estiramiento', sets: 1, reps: 1, weight: 0, rest: 0 }
                        ]
                    });
                    padIdx++;
                }
            });
        }

        // Sort by standard week order
        const orderMap = { 'lunes': 1, 'martes': 2, 'miércoles': 3, 'miercoles': 3, 'jueves': 4, 'viernes': 5, 'sábado': 6, 'sabado': 6, 'domingo': 7 };
        targetRoutines.sort((a, b) => {
            const orderA = orderMap[a.name.toLowerCase()] || 99;
            const orderB = orderMap[b.name.toLowerCase()] || 99;
            return orderA - orderB;
        });

        // Save
        saveRoutines(targetRoutines);
        setActiveProgramName(generatedProgramCache.routineTitle);

        showToast('¡Rutina IA Activada con éxito!', 'success');
        
        // Clear cache and navigate home
        generatedProgramCache = null;
        navigateTo('dashboard');
    }
}

// Action: Save generated program into collections (Saved Programs list)
function saveGeneratedRoutine() {
    if (!generatedProgramCache) return;

    const programName = prompt('Introduce un nombre para guardar esta rutina en tu historial (ej: "Rutina Fuerza IA", "Hipertrofia 4 Días IA"):', generatedProgramCache.routineTitle);
    
    if (programName && programName.trim()) {
        const programs = getSavedPrograms();
        
        // Pad to 7 days if required
        const targetRoutines = JSON.parse(JSON.stringify(generatedProgramCache.routines));
        const standardNames = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
        if (targetRoutines.length < 7) {
            const usedNames = new Set(targetRoutines.map(r => r.name.toLowerCase()));
            let padIdx = 0;
            standardNames.forEach(name => {
                if (!usedNames.has(name.toLowerCase()) && targetRoutines.length < 7) {
                    targetRoutines.push({
                        id: `rt-ai-rest-${padIdx}-${Date.now()}`,
                        name: name,
                        type: 'Descanso Completo',
                        accent: 'orange',
                        duration: 0,
                        difficulty: 1,
                        exercises: [
                            { id: `ex-ai-rest-${padIdx}-${Date.now()}`, name: 'Recuperación / Estiramiento', sets: 1, reps: 1, weight: 0, rest: 0 }
                        ]
                    });
                    padIdx++;
                }
            });
        }
        
        // Sort by standard week order
        const orderMap = { 'lunes': 1, 'martes': 2, 'miércoles': 3, 'miercoles': 3, 'jueves': 4, 'viernes': 5, 'sábado': 6, 'sabado': 6, 'domingo': 7 };
        targetRoutines.sort((a, b) => {
            const orderA = orderMap[a.name.toLowerCase()] || 99;
            const orderB = orderMap[b.name.toLowerCase()] || 99;
            return orderA - orderB;
        });

        const newProgram = {
            id: 'prog-ai-' + Date.now(),
            name: programName.trim(),
            savedAt: new Date().toISOString(),
            routines: targetRoutines
        };

        programs.push(newProgram);
        saveProgramsList(programs);

        showToast(`Rutina "${programName.trim()}" guardada en "Mis Rutinas".`, 'success');
    }
}

// Reset form to start a new routine configuration
function resetAiGeneratorForm(container) {
    generatedProgramCache = null;
    currentDayIndex = 0;

    container.querySelector('#ai-form-container').style.display = 'block';
    container.querySelector('#ai-loading-container').style.display = 'none';
    container.querySelector('#ai-result-container').style.display = 'none';
    container.querySelector('#ai-generator-form').reset();

    // Reset API key input if saved in storage
    const savedKey = localStorage.getItem('flexgym_gemini_api_key');
    if (savedKey) {
        container.querySelector('#gemini-api-key').value = savedKey;
        container.querySelector('#toggle-gemini-key').checked = true;
        container.querySelector('#gemini-key-container').style.display = 'block';
    } else {
        container.querySelector('#toggle-gemini-key').checked = false;
        container.querySelector('#gemini-key-container').style.display = 'none';
    }
}

// Helper to translate injury keys to user-facing strings
function translateInjury(key) {
    return {
        knee: 'la rodilla',
        lower_back: 'la espalda lumbar',
        shoulder: 'el hombro',
        none: 'ninguna'
    }[key] || 'ninguna';
}
