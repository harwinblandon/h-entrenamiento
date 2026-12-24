import type { Equipment, Exercise, ExerciseCategory, Experience, RepPreference } from './types'

const TRX_NOTE = 'Sin carga externa: la dificultad se ajusta con el ángulo del cuerpo'

export const EXERCISES: Exercise[] = [
  // Pecho
  {
    id: 'bench_press', name: 'Press de banca con barra', primary: ['chest'], secondary: ['triceps', 'delts_front'],
    category: 'compound', pattern: 'horizontal_press', equipment: 'barbell', increment: 2.5, failureSafe: false, fatigue: 3,
    cues: ['Escápulas retraídas y pies firmes', 'Barra a la parte baja del pecho', 'Codos a ~45–70° del torso'],
  },
  {
    id: 'incline_db_press', name: 'Press inclinado con mancuernas', primary: ['chest'], secondary: ['triceps', 'delts_front'],
    category: 'compound', pattern: 'incline_press', equipment: 'dumbbell', increment: 2, failureSafe: false, fatigue: 2,
    repRange: [8, 12], loadNote: 'kg por mancuerna',
    cues: ['Banco a 30–45°', 'Bajar hasta sentir estiramiento en el pecho', 'Antebrazos verticales'],
  },
  {
    id: 'incline_bench_press', name: 'Press inclinado con barra', primary: ['chest'], secondary: ['triceps', 'delts_front'],
    category: 'compound', pattern: 'incline_press', equipment: 'barbell', increment: 2.5, failureSafe: false, fatigue: 2,
    cues: ['Banco a 30°', 'Barra a la parte alta del pecho', 'Mantener escápulas retraídas'],
  },
  {
    id: 'db_bench_press', name: 'Press plano con mancuernas', primary: ['chest'], secondary: ['triceps', 'delts_front'],
    category: 'compound', pattern: 'horizontal_press', equipment: 'dumbbell', increment: 2, failureSafe: false, fatigue: 2,
    repRange: [8, 12], loadNote: 'kg por mancuerna',
    cues: ['Rango completo con control', 'No chocar las mancuernas arriba'],
  },
  {
    id: 'machine_chest_press', name: 'Press de pecho en máquina', primary: ['chest'], secondary: ['triceps', 'delts_front'],
    category: 'machine', pattern: 'horizontal_press', equipment: 'machine', increment: 5, failureSafe: true, fatigue: 1, difficulty: 1,
    cues: ['Ajustar asiento: agarres a la altura media del pecho', 'Pausa breve en el estiramiento'],
  },
  {
    id: 'cable_fly', name: 'Aperturas en polea', primary: ['chest'], secondary: [],
    category: 'isolation', pattern: 'chest_fly', equipment: 'cable', increment: 2.5, failureSafe: true, fatigue: 1, lengthened: true,
    cues: ['Codos ligeramente flexionados y fijos', 'Abrazar un árbol, sin convertirlo en press'],
  },
  {
    id: 'pec_deck', name: 'Aperturas en máquina (pec deck)', primary: ['chest'], secondary: [],
    category: 'isolation', pattern: 'chest_fly', equipment: 'machine', increment: 5, failureSafe: true, fatigue: 1,
    cues: ['Pecho alto', 'Controlar la fase excéntrica'],
  },
  {
    id: 'dips', name: 'Fondos en paralelas', primary: ['chest'], secondary: ['triceps', 'delts_front'],
    category: 'compound', pattern: 'dip', equipment: 'dip_station', increment: 2.5, failureSafe: false, fatigue: 2, difficulty: 3, ballast: true,
    repRange: [6, 12], loadNote: 'lastre en kg (0 = peso corporal)',
    cues: ['Inclinar el torso hacia delante', 'Bajar solo hasta donde el hombro lo tolere'],
  },
  {
    id: 'push_up', name: 'Flexiones', primary: ['chest'], secondary: ['triceps', 'delts_front'],
    category: 'compound', pattern: 'horizontal_press', equipment: 'bodyweight', increment: 0, failureSafe: true, fatigue: 1,
    repRange: [8, 20], loadNote: 'lastre en kg (0 = peso corporal)',
    cues: ['Cuerpo alineado', 'Pecho cerca del suelo en cada repetición'],
  },

  // Espalda
  {
    id: 'pull_up', name: 'Dominadas', primary: ['back'], secondary: ['biceps'],
    category: 'compound', pattern: 'vertical_pull', equipment: 'pullup_bar', increment: 2.5, failureSafe: true, fatigue: 2, difficulty: 3, ballast: true,
    loadNote: 'lastre en kg (0 = peso corporal)',
    cues: ['Partir desde brazos extendidos', 'Llevar el pecho hacia la barra'],
  },
  {
    id: 'lat_pulldown', name: 'Jalón al pecho', primary: ['back'], secondary: ['biceps'],
    category: 'machine', pattern: 'vertical_pull', equipment: 'cable', increment: 5, failureSafe: true, fatigue: 1, difficulty: 1,
    repRange: [8, 12],
    cues: ['Llevar los codos hacia las costillas', 'Evitar balanceo del torso'],
  },
  {
    id: 'barbell_row', name: 'Remo con barra', primary: ['back'], secondary: ['biceps', 'delts_rear', 'traps'],
    category: 'compound', pattern: 'horizontal_pull', equipment: 'barbell', increment: 2.5, failureSafe: false, fatigue: 3,
    cues: ['Torso estable a ~45°', 'Tirar hacia el ombligo sin impulso'],
  },
  {
    id: 'chest_supported_row', name: 'Remo con pecho apoyado', primary: ['back'], secondary: ['biceps', 'delts_rear', 'traps'],
    category: 'machine', pattern: 'horizontal_pull', equipment: 'machine', increment: 5, failureSafe: true, fatigue: 1,
    repRange: [8, 12],
    cues: ['Pecho pegado al soporte', 'Estirar completamente adelante'],
  },
  {
    id: 'seated_cable_row', name: 'Remo sentado en polea', primary: ['back'], secondary: ['biceps', 'delts_rear'],
    category: 'machine', pattern: 'horizontal_pull', equipment: 'cable', increment: 5, failureSafe: true, fatigue: 1,
    repRange: [8, 12],
    cues: ['Torso quieto', 'Codos atrás y escápulas juntas al final'],
  },
  {
    id: 'db_row', name: 'Remo con mancuerna a una mano', primary: ['back'], secondary: ['biceps', 'delts_rear'],
    category: 'compound', pattern: 'horizontal_pull', equipment: 'dumbbell', increment: 2, failureSafe: true, fatigue: 1,
    repRange: [8, 12], loadNote: 'kg por mancuerna',
    cues: ['Apoyo estable en el banco', 'Llevar la mancuerna hacia la cadera'],
  },
  {
    id: 'straight_arm_pulldown', name: 'Pullover en polea', primary: ['back'], secondary: [],
    category: 'isolation', pattern: 'shoulder_extension', equipment: 'cable', increment: 2.5, failureSafe: true, fatigue: 1,
    repRange: [10, 15],
    cues: ['Brazos casi extendidos', 'Movimiento desde el hombro'],
  },

  // Trapecio
  {
    id: 'db_shrug', name: 'Encogimientos con mancuernas', primary: ['traps'], secondary: [],
    category: 'isolation', pattern: 'shrug', equipment: 'dumbbell', increment: 2, failureSafe: true, fatigue: 1,
    repRange: [10, 15], loadNote: 'kg por mancuerna',
    cues: ['Subir hombros hacia las orejas', 'Pausa de 1 s arriba, sin rotar'],
  },
  {
    id: 'barbell_shrug', name: 'Encogimientos con barra', primary: ['traps'], secondary: [],
    category: 'isolation', pattern: 'shrug', equipment: 'barbell', increment: 2.5, failureSafe: true, fatigue: 1,
    repRange: [10, 15],
    cues: ['Brazos relajados como ganchos', 'Pausa arriba'],
  },
  {
    id: 'smith_shrug', name: 'Encogimientos en máquina Smith', primary: ['traps'], secondary: [],
    category: 'isolation', pattern: 'shrug', equipment: 'smith', increment: 2.5, failureSafe: true, fatigue: 1,
    repRange: [10, 15],
    cues: ['Recorrido completo', 'Pausa arriba'],
  },

  // Hombros
  {
    id: 'ohp', name: 'Press militar con barra', primary: ['delts_front'], secondary: ['triceps', 'delts_side'],
    category: 'compound', pattern: 'vertical_press', equipment: 'barbell', increment: 2.5, failureSafe: false, fatigue: 2,
    cues: ['Glúteos y abdomen firmes', 'Cabeza atrás para pasar la barra'],
  },
  {
    id: 'db_shoulder_press', name: 'Press de hombro con mancuernas', primary: ['delts_front'], secondary: ['triceps', 'delts_side'],
    category: 'compound', pattern: 'vertical_press', equipment: 'dumbbell', increment: 2, failureSafe: false, fatigue: 2,
    repRange: [8, 12], loadNote: 'kg por mancuerna',
    cues: ['Sentado con respaldo', 'Bajar hasta la altura de las orejas'],
  },
  {
    id: 'machine_shoulder_press', name: 'Press de hombro en máquina', primary: ['delts_front'], secondary: ['triceps', 'delts_side'],
    category: 'machine', pattern: 'vertical_press', equipment: 'machine', increment: 5, failureSafe: true, fatigue: 1,
    repRange: [8, 12],
    cues: ['Espalda apoyada', 'Recorrido completo'],
  },
  {
    id: 'db_lateral_raise', name: 'Elevaciones laterales con mancuernas', primary: ['delts_side'], secondary: [],
    category: 'isolation', pattern: 'lateral_raise', equipment: 'dumbbell', increment: 1, failureSafe: true, fatigue: 1,
    repRange: [12, 20], loadNote: 'kg por mancuerna',
    cues: ['Subir hacia los lados, no hacia delante', 'Sin impulso; bajar lento'],
  },
  {
    id: 'cable_lateral_raise', name: 'Elevaciones laterales en polea', primary: ['delts_side'], secondary: [],
    category: 'isolation', pattern: 'lateral_raise', equipment: 'cable', increment: 1.25, failureSafe: true, fatigue: 1,
    repRange: [12, 20],
    cues: ['Polea a la altura de la mano', 'Tensión constante'],
  },
  {
    id: 'reverse_pec_deck', name: 'Pájaros en máquina (contractor inverso)', primary: ['delts_rear'], secondary: ['traps'],
    category: 'isolation', pattern: 'rear_fly', equipment: 'machine', increment: 5, failureSafe: true, fatigue: 1,
    repRange: [12, 20],
    cues: ['Brazos abiertos hacia atrás, no hacia abajo', 'Sin juntar escápulas en exceso'],
  },
  {
    id: 'face_pull', name: 'Face pull en polea', primary: ['delts_rear'], secondary: ['traps'],
    category: 'isolation', pattern: 'rear_fly', equipment: 'cable', increment: 2.5, failureSafe: true, fatigue: 1,
    repRange: [12, 20],
    cues: ['Cuerda hacia la frente', 'Codos altos y abiertos'],
  },
  {
    id: 'db_rear_delt_fly', name: 'Pájaros con mancuernas', primary: ['delts_rear'], secondary: [],
    category: 'isolation', pattern: 'rear_fly', equipment: 'dumbbell', increment: 1, failureSafe: true, fatigue: 1,
    repRange: [12, 20], loadNote: 'kg por mancuerna',
    cues: ['Torso inclinado y estable', 'Movimiento lento y controlado'],
  },

  // Bíceps
  {
    id: 'barbell_curl', name: 'Curl con barra (EZ o recta)', primary: ['biceps'], secondary: [],
    category: 'isolation', pattern: 'curl', equipment: 'barbell', increment: 2.5, failureSafe: true, fatigue: 1,
    repRange: [8, 12],
    cues: ['Codos fijos junto al cuerpo', 'Sin balanceo'],
  },
  {
    id: 'incline_db_curl', name: 'Curl inclinado con mancuernas', primary: ['biceps'], secondary: [],
    category: 'isolation', pattern: 'curl', equipment: 'dumbbell', increment: 1, failureSafe: true, fatigue: 1, lengthened: true,
    repRange: [10, 15], loadNote: 'kg por mancuerna',
    cues: ['Brazos colgando por detrás del torso', 'Extensión completa abajo'],
  },
  {
    id: 'cable_curl', name: 'Curl en polea', primary: ['biceps'], secondary: [],
    category: 'isolation', pattern: 'curl', equipment: 'cable', increment: 2.5, failureSafe: true, fatigue: 1,
    repRange: [10, 15],
    cues: ['Codos quietos', 'Apretar arriba un instante'],
  },
  {
    id: 'hammer_curl', name: 'Curl martillo', primary: ['biceps'], secondary: [],
    category: 'isolation', pattern: 'curl', equipment: 'dumbbell', increment: 2, failureSafe: true, fatigue: 1,
    repRange: [8, 12], loadNote: 'kg por mancuerna',
    cues: ['Agarre neutro', 'Sin balanceo del torso'],
  },
  {
    id: 'machine_preacher_curl', name: 'Curl predicador en máquina', primary: ['biceps'], secondary: [],
    category: 'isolation', pattern: 'curl', equipment: 'machine', increment: 5, failureSafe: true, fatigue: 1,
    repRange: [10, 15],
    cues: ['Axila pegada al soporte', 'Extender por completo con control'],
  },

  // Tríceps
  {
    id: 'cable_pushdown', name: 'Extensión de tríceps en polea', primary: ['triceps'], secondary: [],
    category: 'isolation', pattern: 'elbow_extension', equipment: 'cable', increment: 2.5, failureSafe: true, fatigue: 1,
    repRange: [10, 15],
    cues: ['Codos pegados al torso', 'Extender por completo abajo'],
  },
  {
    id: 'overhead_cable_ext', name: 'Extensión de tríceps sobre la cabeza en polea', primary: ['triceps'], secondary: [],
    category: 'isolation', pattern: 'overhead_extension', equipment: 'cable', increment: 2.5, failureSafe: true, fatigue: 1, lengthened: true,
    repRange: [10, 15],
    cues: ['Codos apuntando hacia delante', 'Buscar el estiramiento detrás de la cabeza'],
  },
  {
    id: 'skull_crusher', name: 'Press francés con barra EZ', primary: ['triceps'], secondary: [],
    category: 'isolation', pattern: 'overhead_extension', equipment: 'barbell', increment: 2.5, failureSafe: false, fatigue: 1,
    repRange: [8, 12],
    cues: ['Bajar la barra detrás de la frente', 'Codos estables'],
  },
  {
    id: 'close_grip_bench', name: 'Press de banca agarre cerrado', primary: ['triceps'], secondary: ['chest', 'delts_front'],
    category: 'compound', pattern: 'horizontal_press', equipment: 'barbell', increment: 2.5, failureSafe: false, fatigue: 2,
    cues: ['Manos a la anchura de los hombros', 'Codos cerca del cuerpo'],
  },
  {
    id: 'db_overhead_ext', name: 'Extensión sobre la cabeza con mancuerna', primary: ['triceps'], secondary: [],
    category: 'isolation', pattern: 'overhead_extension', equipment: 'dumbbell', increment: 2, failureSafe: true, fatigue: 1, lengthened: true,
    repRange: [10, 15],
    cues: ['Sostener la mancuerna con ambas manos', 'Bajar detrás de la cabeza con control'],
  },

  // Cuádriceps
  {
    id: 'back_squat', name: 'Sentadilla trasera con barra', primary: ['quads'], secondary: ['glutes', 'adductors'],
    category: 'compound', pattern: 'squat', equipment: 'barbell', increment: 2.5, failureSafe: false, fatigue: 3,
    cues: ['Bracing antes de bajar', 'Rodillas en la dirección de los pies', 'Profundidad que mantenga la espalda neutra'],
  },
  {
    id: 'hack_squat', name: 'Sentadilla hack', primary: ['quads'], secondary: ['glutes', 'adductors'],
    category: 'machine', pattern: 'squat', equipment: 'machine', increment: 5, failureSafe: true, fatigue: 2,
    repRange: [8, 12],
    cues: ['Pies a media plataforma', 'Bajar profundo con control'],
  },
  {
    id: 'leg_press', name: 'Prensa de piernas', primary: ['quads'], secondary: ['glutes', 'adductors'],
    category: 'machine', pattern: 'leg_press', equipment: 'machine', increment: 5, failureSafe: true, fatigue: 2, difficulty: 1,
    repRange: [8, 12],
    cues: ['Zona lumbar apoyada todo el recorrido', 'No bloquear las rodillas arriba'],
  },
  {
    id: 'smith_squat', name: 'Sentadilla en máquina Smith', primary: ['quads'], secondary: ['glutes', 'adductors'],
    category: 'machine', pattern: 'squat', equipment: 'smith', increment: 2.5, failureSafe: true, fatigue: 2,
    repRange: [8, 12],
    cues: ['Pies ligeramente adelantados', 'Profundidad completa con control'],
  },
  {
    id: 'bulgarian_split_squat', name: 'Sentadilla búlgara', primary: ['quads'], secondary: ['glutes', 'adductors'],
    category: 'compound', pattern: 'lunge', equipment: 'dumbbell', increment: 2, failureSafe: false, fatigue: 2, lengthened: true,
    repRange: [8, 12], loadNote: 'kg por mancuerna',
    cues: ['Torso ligeramente inclinado', 'Bajar vertical, rodilla delantera estable'],
  },
  {
    id: 'goblet_squat', name: 'Sentadilla goblet', primary: ['quads'], secondary: ['glutes', 'adductors'],
    category: 'compound', pattern: 'squat', equipment: 'dumbbell', increment: 2, failureSafe: true, fatigue: 1, difficulty: 1, loadLimited: true,
    repRange: [10, 15],
    cues: ['Mancuerna pegada al pecho', 'Codos entre las rodillas abajo'],
  },
  {
    id: 'leg_extension', name: 'Extensión de cuádriceps', primary: ['quads'], secondary: [],
    category: 'isolation', pattern: 'knee_extension', equipment: 'machine', increment: 5, failureSafe: true, fatigue: 1,
    repRange: [10, 15],
    cues: ['Rodilla alineada con el eje de la máquina', 'Pausa breve arriba'],
  },

  // Isquiotibiales y glúteos
  {
    id: 'rdl', name: 'Peso muerto rumano con barra', primary: ['hamstrings'], secondary: ['glutes', 'adductors'],
    category: 'compound', pattern: 'hinge', equipment: 'barbell', increment: 2.5, failureSafe: false, fatigue: 3, lengthened: true,
    repRange: [6, 10],
    cues: ['Cadera atrás, rodillas semiflexionadas', 'Barra pegada a las piernas', 'Bajar hasta el estiramiento sin redondear'],
  },
  {
    id: 'deadlift', name: 'Peso muerto convencional con barra', primary: ['glutes', 'hamstrings'], secondary: ['quads', 'adductors', 'back', 'traps'],
    category: 'compound', pattern: 'hinge', equipment: 'barbell', increment: 2.5, failureSafe: false, fatigue: 3,
    repRange: [5, 8],
    cues: ['Barra sobre la mitad del pie y espinillas cerca', 'Espalda neutra y bracing antes de despegar', 'Empujar el suelo y extender cadera y rodillas a la vez'],
  },
  {
    id: 'db_rdl', name: 'Peso muerto rumano con mancuernas', primary: ['hamstrings'], secondary: ['glutes', 'adductors'],
    category: 'compound', pattern: 'hinge', equipment: 'dumbbell', increment: 2, failureSafe: false, fatigue: 2, lengthened: true, loadLimited: true,
    repRange: [8, 12], loadNote: 'kg por mancuerna',
    cues: ['Cadera atrás', 'Espalda neutra'],
  },
  {
    id: 'lying_leg_curl', name: 'Curl femoral tumbado', primary: ['hamstrings'], secondary: [],
    category: 'isolation', pattern: 'knee_flexion', equipment: 'machine', increment: 5, failureSafe: true, fatigue: 1,
    repRange: [8, 12],
    cues: ['Cadera pegada al banco', 'Bajar lento'],
  },
  {
    id: 'seated_leg_curl', name: 'Curl femoral sentado', primary: ['hamstrings'], secondary: [],
    category: 'isolation', pattern: 'knee_flexion', equipment: 'machine', increment: 5, failureSafe: true, fatigue: 1, lengthened: true,
    repRange: [10, 15],
    cues: ['Inclinar el torso hacia delante para más estiramiento', 'Recorrido completo'],
  },
  {
    id: 'hip_thrust', name: 'Hip thrust con barra', primary: ['glutes'], secondary: ['hamstrings'],
    category: 'machine', pattern: 'hip_thrust', equipment: 'barbell', increment: 2.5, failureSafe: true, fatigue: 2,
    repRange: [8, 12],
    cues: ['Mentón recogido', 'Extensión completa de cadera sin arquear la lumbar'],
  },
  {
    id: 'hip_abduction', name: 'Abducción de cadera en máquina', primary: ['glutes'], secondary: [],
    category: 'isolation', pattern: 'hip_abduction', equipment: 'machine', increment: 5, failureSafe: true, fatigue: 1,
    repRange: [12, 20],
    cues: ['Torso ligeramente inclinado hacia delante', 'Controlar el regreso'],
  },

  // Pantorrillas
  {
    id: 'standing_calf_raise', name: 'Elevación de talones de pie', primary: ['calves'], secondary: [],
    category: 'isolation', pattern: 'calf_raise', equipment: 'machine', increment: 5, failureSafe: true, fatigue: 1,
    repRange: [8, 12],
    cues: ['Pausa de 1–2 s abajo en estiramiento', 'Subir completamente sobre los dedos'],
  },
  {
    id: 'seated_calf_raise', name: 'Elevación de talones sentado', primary: ['calves'], secondary: [],
    category: 'isolation', pattern: 'calf_raise', equipment: 'machine', increment: 5, failureSafe: true, fatigue: 1,
    repRange: [15, 20],
    cues: ['Pausa abajo', 'Recorrido completo'],
  },
  {
    id: 'leg_press_calf', name: 'Elevación de talones en prensa', primary: ['calves'], secondary: [],
    category: 'isolation', pattern: 'calf_raise', equipment: 'machine', increment: 5, failureSafe: true, fatigue: 1,
    repRange: [12, 20],
    cues: ['Rodillas casi extendidas', 'Pausa en el estiramiento'],
  },
  {
    id: 'db_calf_raise', name: 'Elevación de talón a una pierna con mancuerna', primary: ['calves'], secondary: [],
    category: 'isolation', pattern: 'calf_raise', equipment: 'dumbbell', increment: 2, failureSafe: true, fatigue: 1,
    repRange: [10, 15],
    cues: ['Sobre un escalón para ganar recorrido', 'Pausa abajo'],
  },

  // Abdomen
  {
    id: 'cable_crunch', name: 'Crunch en polea', primary: ['abs'], secondary: [],
    category: 'isolation', pattern: 'trunk_flexion', equipment: 'cable', increment: 2.5, failureSafe: true, fatigue: 1, trunkFlexion: true,
    repRange: [10, 15],
    cues: ['Flexionar la columna, no la cadera', 'Exhalar al contraer'],
  },
  {
    id: 'hanging_leg_raise', name: 'Elevación de piernas colgado', primary: ['abs'], secondary: [],
    category: 'isolation', pattern: 'trunk_flexion', equipment: 'pullup_bar', increment: 0, failureSafe: true, fatigue: 1, difficulty: 3, trunkFlexion: true,
    repRange: [10, 15],
    cues: ['Enrollar la pelvis hacia arriba', 'Sin balanceo'],
  },
  // Glúteo, aductores e isquiotibiales: opciones específicas y para casa.
  {
    id: 'machine_hip_thrust', name: 'Hip thrust en máquina', primary: ['glutes'], secondary: ['hamstrings'],
    category: 'compound', pattern: 'hip_thrust', equipment: 'machine', increment: 5, failureSafe: true, fatigue: 1,
    repRange: [8, 12],
    cues: ['Espalda apoyada a la altura de las escápulas', 'Extensión completa de cadera con pausa arriba'],
  },
  {
    id: 'smith_hip_thrust', name: 'Hip thrust en máquina Smith', primary: ['glutes'], secondary: ['hamstrings'],
    category: 'compound', pattern: 'hip_thrust', equipment: 'smith', increment: 2.5, failureSafe: true, fatigue: 2,
    repRange: [8, 12],
    cues: ['Barra sobre la cadera con protector', 'Mentón recogido y pausa arriba'],
  },
  {
    id: 'db_hip_thrust', name: 'Hip thrust con mancuerna', primary: ['glutes'], secondary: ['hamstrings'],
    category: 'compound', pattern: 'hip_thrust', equipment: 'dumbbell', increment: 2, failureSafe: true, fatigue: 1,
    repRange: [10, 15], loadNote: 'kg de la mancuerna sobre la cadera',
    cues: ['Espalda alta apoyada en un banco o sofá', 'Pausa de 1–2 s arriba apretando glúteos'],
  },
  {
    id: 'single_leg_glute_bridge', name: 'Puente de glúteo a una pierna', primary: ['glutes'], secondary: ['hamstrings'],
    category: 'isolation', pattern: 'hip_thrust', equipment: 'bodyweight', increment: 0, failureSafe: true, fatigue: 1,
    repRange: [10, 20], loadNote: 'Sin carga externa: progresa con pausas o elevando el pie de apoyo',
    progressionHint: 'pausas más largas, pie de apoyo elevado o una mancuerna sobre la cadera',
    cues: ['Empujar con el talón', 'Cadera nivelada, sin rotar'],
  },
  {
    id: 'cable_kickback', name: 'Patada de glúteo en polea', primary: ['glutes'], secondary: [],
    category: 'isolation', pattern: 'hip_extension', equipment: 'cable', increment: 2.5, failureSafe: true, fatigue: 1,
    repRange: [12, 20],
    cues: ['Torso inclinado y estable', 'Llevar la pierna atrás sin arquear la zona lumbar'],
  },
  {
    id: 'back_extension_glute', name: 'Hiperextensión 45° enfocada en glúteo', primary: ['glutes'], secondary: ['hamstrings'],
    category: 'machine', pattern: 'hinge', equipment: 'machine', increment: 2.5, failureSafe: true, fatigue: 1, lengthened: true,
    repRange: [10, 15], loadNote: 'lastre en kg (0 = sin peso)',
    cues: ['Espalda alta redondeada y pies hacia fuera', 'Subir apretando glúteos, sin hiperextender la lumbar'],
  },
  {
    id: 'cable_pull_through', name: 'Pull-through en polea', primary: ['glutes'], secondary: ['hamstrings'],
    category: 'machine', pattern: 'hinge', equipment: 'cable', increment: 5, failureSafe: true, fatigue: 1, lengthened: true,
    repRange: [10, 15],
    cues: ['Cuerda entre las piernas, polea baja', 'Cadera atrás y extensión completa arriba'],
  },
  {
    id: 'step_up', name: 'Subida al cajón con mancuernas', primary: ['glutes', 'quads'], secondary: ['adductors'],
    category: 'compound', pattern: 'lunge', equipment: 'dumbbell', increment: 2, failureSafe: false, fatigue: 2,
    repRange: [8, 12], loadNote: 'kg por mancuerna',
    cues: ['Cajón a la altura de la rodilla', 'Subir empujando con la pierna de arriba, sin impulso de la de abajo'],
  },
  {
    id: 'reverse_lunge', name: 'Zancada atrás con mancuernas', primary: ['glutes', 'quads'], secondary: ['adductors', 'hamstrings'],
    category: 'compound', pattern: 'lunge', equipment: 'dumbbell', increment: 2, failureSafe: false, fatigue: 2,
    repRange: [8, 12], loadNote: 'kg por mancuerna',
    cues: ['Paso largo hacia atrás', 'Torso ligeramente inclinado para cargar el glúteo'],
  },
  {
    id: 'hip_adduction', name: 'Aducción de cadera en máquina', primary: ['adductors'], secondary: [],
    category: 'isolation', pattern: 'hip_adduction', equipment: 'machine', increment: 5, failureSafe: true, fatigue: 1,
    repRange: [12, 20],
    cues: ['Rango completo, apertura cómoda', 'Controlar el regreso'],
  },
  {
    id: 'cable_adduction', name: 'Aducción en polea', primary: ['adductors'], secondary: [],
    category: 'isolation', pattern: 'hip_adduction', equipment: 'cable', increment: 2.5, failureSafe: true, fatigue: 1,
    repRange: [12, 20],
    cues: ['Tobillera en la pierna cercana a la polea', 'Cruzar por delante con control'],
  },
  {
    id: 'sumo_squat', name: 'Sentadilla sumo con mancuerna', primary: ['quads', 'adductors'], secondary: ['glutes'],
    category: 'compound', pattern: 'squat', equipment: 'dumbbell', increment: 2, failureSafe: true, fatigue: 1,
    repRange: [10, 15], loadNote: 'kg de la mancuerna',
    cues: ['Pies más abiertos que los hombros, puntas hacia fuera', 'Rodillas en la dirección de los pies'],
  },
  {
    id: 'single_leg_rdl', name: 'Peso muerto rumano a una pierna con mancuerna', primary: ['hamstrings'], secondary: ['glutes', 'adductors'],
    category: 'compound', pattern: 'hinge', equipment: 'dumbbell', increment: 2, failureSafe: false, fatigue: 1, lengthened: true, loadLimited: true,
    repRange: [8, 12], loadNote: 'kg de la mancuerna',
    cues: ['Cadera nivelada', 'Bajar hasta sentir estiramiento en el femoral de apoyo'],
  },
  {
    id: 'nordic_curl', name: 'Curl nórdico', primary: ['hamstrings'], secondary: [],
    category: 'isolation', pattern: 'knee_flexion', equipment: 'bodyweight', increment: 0, failureSafe: false, fatigue: 2, difficulty: 3, lengthened: true,
    repRange: [4, 8], loadNote: 'Sin carga externa: progresa bajando más lento o con menos ayuda de las manos',
    progressionHint: 'bajada más lenta o menos ayuda de las manos',
    cues: ['Tobillos sujetos y cadera extendida', 'Frenar la bajada todo lo posible'],
  },
  {
    id: 'assisted_pull_up', name: 'Dominadas asistidas en máquina', primary: ['back'], secondary: ['biceps'],
    category: 'machine', pattern: 'vertical_pull', equipment: 'machine', increment: 5, failureSafe: true, fatigue: 1, difficulty: 1, assisted: true,
    repRange: [6, 12], loadNote: 'kg de asistencia: menos asistencia = más difícil',
    progressionHint: 'menos kilos de asistencia',
    cues: ['Partir desde brazos extendidos', 'Llevar el pecho hacia la barra'],
  },
  {
    id: 'inverted_row', name: 'Remo invertido (barra o Smith)', primary: ['back'], secondary: ['biceps', 'delts_rear'],
    category: 'compound', pattern: 'horizontal_pull', equipment: 'barbell', increment: 0, failureSafe: true, fatigue: 1,
    repRange: [8, 15], loadNote: 'Sin carga externa: barra más baja = más difícil',
    progressionHint: 'barra más baja o pies elevados',
    cues: ['Cuerpo rígido como una plancha', 'Pecho hacia la barra'],
  },
  {
    id: 'floor_crunch', name: 'Crunch en el suelo', primary: ['abs'], secondary: [],
    category: 'isolation', pattern: 'trunk_flexion', equipment: 'bodyweight', increment: 0, failureSafe: true, fatigue: 1, trunkFlexion: true,
    repRange: [12, 20], loadNote: 'Sin carga externa: puedes sostener un disco o mancuerna',
    progressionHint: 'sostener un peso en el pecho o hacer una pausa arriba',
    cues: ['Enrollar la columna, no tirar del cuello', 'Exhalar al subir'],
  },
  {
    id: 'ab_wheel', name: 'Rueda abdominal (o toalla deslizando en el suelo)', primary: ['abs'], secondary: [],
    category: 'isolation', pattern: 'anti_extension', equipment: 'household', increment: 0, failureSafe: false, fatigue: 1, difficulty: 3,
    repRange: [6, 12], loadNote: 'Sin carga externa: progresa alargando el recorrido',
    progressionHint: 'más recorrido o desde los pies en lugar de las rodillas',
    cues: ['Pelvis en retroversión todo el recorrido', 'Avanzar solo hasta donde la lumbar no se arquee'],
  },

  // Casa sin implementos: peso corporal y objetos fáciles de conseguir. Progresiones de menor a mayor dificultad.
  {
    id: 'incline_push_up', name: 'Flexiones inclinadas (manos en mesa, encimera o pared)', primary: ['chest'], secondary: ['triceps', 'delts_front'],
    category: 'compound', pattern: 'horizontal_press', equipment: 'bodyweight', increment: 0, failureSafe: true, fatigue: 1, difficulty: 1,
    repRange: [8, 20], loadNote: 'Sin carga externa: cuanto más bajo el apoyo, más difícil',
    progressionHint: 'apoyo más bajo: pared → encimera → mesa → silla → suelo',
    cues: ['Cuerpo recto de cabeza a talones', 'Pecho hacia el borde del apoyo', 'Codos a unos 45° del cuerpo'],
  },
  {
    id: 'knee_push_up', name: 'Flexiones con rodillas apoyadas', primary: ['chest'], secondary: ['triceps', 'delts_front'],
    category: 'compound', pattern: 'horizontal_press', equipment: 'bodyweight', increment: 0, failureSafe: true, fatigue: 1, difficulty: 1,
    repRange: [8, 20], loadNote: 'Sin carga externa',
    progressionHint: 'más lento al bajar o pasar a flexiones completas',
    cues: ['Rodillas, cadera y hombros alineados', 'Bajar hasta casi tocar el suelo con el pecho'],
  },
  {
    id: 'pike_push_up', name: 'Flexiones en pica (hombros)', primary: ['delts_front'], secondary: ['triceps', 'delts_side'],
    category: 'compound', pattern: 'vertical_press', equipment: 'bodyweight', increment: 0, failureSafe: true, fatigue: 1, difficulty: 3,
    repRange: [6, 15], loadNote: 'Sin carga externa',
    progressionHint: 'pies elevados en una silla o escalón',
    cues: ['Cadera alta formando una V invertida', 'Bajar la cabeza entre las manos'],
  },
  {
    id: 'chair_dips', name: 'Fondos en silla', primary: ['triceps'], secondary: ['chest', 'delts_front'],
    category: 'compound', pattern: 'dip', equipment: 'household', increment: 0, failureSafe: false, fatigue: 1,
    repRange: [8, 20], loadNote: 'Silla firme contra la pared; sin carga externa',
    progressionHint: 'piernas más estiradas o pies sobre otra silla',
    cues: ['Silla apoyada contra la pared para que no se mueva', 'Bajar solo hasta donde el hombro esté cómodo', 'Codos hacia atrás, no abiertos'],
  },
  {
    id: 'table_row', name: 'Remo invertido bajo una mesa firme', primary: ['back'], secondary: ['biceps', 'delts_rear'],
    category: 'compound', pattern: 'horizontal_pull', equipment: 'household', increment: 0, failureSafe: true, fatigue: 1,
    repRange: [6, 15], loadNote: 'Solo con una mesa muy estable; sin carga externa',
    progressionHint: 'piernas estiradas en lugar de rodillas flexionadas',
    cues: ['Comprueba que la mesa no se vuelque con tu peso', 'Cuerpo rígido, pecho hacia el borde', 'Bajar con control'],
  },
  {
    id: 'towel_row', name: 'Remo con toalla en una puerta', primary: ['back'], secondary: ['biceps', 'delts_rear'],
    category: 'compound', pattern: 'horizontal_pull', equipment: 'household', increment: 0, failureSafe: true, fatigue: 1, difficulty: 1,
    repRange: [8, 15], loadNote: 'Toalla alrededor de los dos pomos; sin carga externa',
    progressionHint: 'pies más cerca de la puerta (cuerpo más inclinado)',
    cues: ['Puerta cerrada y tirando hacia el lado en que se abre hacia ti', 'Cuerpo recto, codos hacia las costillas'],
  },
  {
    id: 'backpack_row', name: 'Remo inclinado con mochila', primary: ['back'], secondary: ['biceps', 'delts_rear'],
    category: 'compound', pattern: 'horizontal_pull', equipment: 'household', increment: 1, failureSafe: true, fatigue: 1, difficulty: 1,
    repRange: [10, 20], loadNote: 'kg aproximados de la mochila (libros o botellas)',
    cues: ['Inclinado con la espalda recta, rodillas un poco flexionadas', 'Llevar la mochila hacia el ombligo'],
  },
  {
    id: 'chair_squat', name: 'Sentarse y levantarse de una silla', primary: ['quads'], secondary: ['glutes', 'adductors'],
    category: 'compound', pattern: 'squat', equipment: 'household', increment: 0, failureSafe: true, fatigue: 1, difficulty: 1,
    repRange: [8, 15], loadNote: 'Sin carga externa',
    progressionHint: 'sin usar las manos, más lento al bajar o silla más baja; luego sentadilla libre',
    cues: ['Pies a la anchura de la cadera', 'Rozar la silla sin dejarse caer', 'Levantarse empujando el suelo'],
  },
  {
    id: 'bw_squat', name: 'Sentadilla con peso corporal', primary: ['quads'], secondary: ['glutes', 'adductors'],
    category: 'compound', pattern: 'squat', equipment: 'bodyweight', increment: 0, failureSafe: true, fatigue: 1,
    repRange: [12, 25], loadNote: 'Sin carga externa',
    progressionHint: 'bajada de 3 s y pausa abajo, o pasar a sentadilla búlgara',
    cues: ['Rodillas en la dirección de los pies', 'Bajar tanto como permita la espalda neutra'],
  },
  {
    id: 'backpack_squat', name: 'Sentadilla abrazando una mochila', primary: ['quads'], secondary: ['glutes', 'adductors'],
    category: 'compound', pattern: 'squat', equipment: 'household', increment: 1, failureSafe: true, fatigue: 1, difficulty: 1,
    repRange: [10, 20], loadNote: 'kg aproximados de la mochila',
    cues: ['Mochila pegada al pecho', 'Torso erguido y bajada controlada'],
  },
  {
    id: 'split_squat_bw', name: 'Zancada estática (sentadilla dividida)', primary: ['quads'], secondary: ['glutes', 'adductors'],
    category: 'compound', pattern: 'lunge', equipment: 'bodyweight', increment: 0, failureSafe: true, fatigue: 1,
    repRange: [8, 15], loadNote: 'Sin carga externa (repeticiones por pierna)',
    progressionHint: 'sujetar una mochila o pasar a sentadilla búlgara con el pie en una silla',
    cues: ['Paso largo y bajar en vertical', 'Rodilla trasera cerca del suelo'],
  },
  {
    id: 'chair_bulgarian', name: 'Sentadilla búlgara con pie en una silla', primary: ['quads'], secondary: ['glutes', 'adductors'],
    category: 'compound', pattern: 'lunge', equipment: 'household', increment: 0, failureSafe: false, fatigue: 2, lengthened: true,
    repRange: [8, 15], loadNote: 'Sin carga externa (repeticiones por pierna)',
    progressionHint: 'bajada más lenta o sostener una mochila',
    cues: ['Silla firme detrás', 'Torso un poco inclinado hacia delante', 'Bajar vertical'],
  },
  {
    id: 'stair_step_up', name: 'Subida a escalón o silla firme', primary: ['glutes', 'quads'], secondary: ['adductors'],
    category: 'compound', pattern: 'lunge', equipment: 'bodyweight', increment: 0, failureSafe: false, fatigue: 1,
    repRange: [8, 15], loadNote: 'Sin carga externa (repeticiones por pierna)',
    progressionHint: 'escalón más alto o sostener una mochila',
    cues: ['Empujar con la pierna de arriba', 'Bajar despacio, sin dejarse caer'],
  },
  {
    id: 'glute_bridge', name: 'Puente de glúteo en el suelo', primary: ['glutes'], secondary: ['hamstrings'],
    category: 'isolation', pattern: 'hip_thrust', equipment: 'bodyweight', increment: 0, failureSafe: true, fatigue: 1, difficulty: 1,
    repRange: [12, 25], loadNote: 'Sin carga externa',
    progressionHint: 'pausa de 2 s arriba, mochila sobre la cadera o a una pierna',
    cues: ['Talones cerca de la cadera', 'Subir apretando glúteos sin arquear la zona lumbar'],
  },
  {
    id: 'backpack_rdl', name: 'Peso muerto rumano con mochila o garrafas', primary: ['hamstrings'], secondary: ['glutes', 'adductors'],
    category: 'compound', pattern: 'hinge', equipment: 'household', increment: 1, failureSafe: false, fatigue: 1, lengthened: true,
    repRange: [10, 20], loadNote: 'kg aproximados de la mochila o garrafas',
    cues: ['Cadera hacia atrás con la espalda recta', 'Bajar hasta sentir el estiramiento detrás del muslo'],
  },
  {
    id: 'jug_lateral_raise', name: 'Elevaciones laterales con garrafas o botellas', primary: ['delts_side'], secondary: [],
    category: 'isolation', pattern: 'lateral_raise', equipment: 'household', increment: 0.5, failureSafe: true, fatigue: 1,
    repRange: [12, 25], loadNote: 'kg por mano (una botella de 1,5 L ≈ 1,5 kg)',
    cues: ['Subir hacia los lados hasta la altura de los hombros', 'Sin impulso, bajar lento'],
  },
  {
    id: 'jug_curl', name: 'Curl de bíceps con garrafas o mochila', primary: ['biceps'], secondary: [],
    category: 'isolation', pattern: 'curl', equipment: 'household', increment: 0.5, failureSafe: true, fatigue: 1,
    repRange: [10, 20], loadNote: 'kg por mano',
    cues: ['Codos pegados al cuerpo', 'Bajar hasta estirar el brazo'],
  },
  {
    id: 'jug_shrug', name: 'Encogimientos con garrafas o mochila', primary: ['traps'], secondary: [],
    category: 'isolation', pattern: 'shrug', equipment: 'household', increment: 0.5, failureSafe: true, fatigue: 1,
    repRange: [12, 25], loadNote: 'kg totales',
    cues: ['Subir los hombros hacia las orejas', 'Pausa de 1 s arriba'],
  },
  {
    id: 'prone_y_raise', name: 'Elevación en Y boca abajo (hombro posterior)', primary: ['delts_rear'], secondary: ['traps'],
    category: 'isolation', pattern: 'rear_fly', equipment: 'bodyweight', increment: 0, failureSafe: true, fatigue: 1,
    repRange: [10, 20], loadNote: 'Sin carga externa',
    progressionHint: 'pausa de 2 s arriba o una botella pequeña en cada mano',
    cues: ['Tumbado boca abajo, brazos en Y con los pulgares arriba', 'Elevar los brazos sin arquear la zona lumbar'],
  },

  {
    id: 'sliding_leg_curl', name: 'Curl femoral deslizando los talones (toalla o calcetines)', primary: ['hamstrings'], secondary: ['glutes'],
    category: 'isolation', pattern: 'knee_flexion', equipment: 'household', increment: 0, failureSafe: true, fatigue: 1,
    repRange: [8, 15], loadNote: 'Suelo liso y toalla o calcetines bajo los talones; sin carga externa',
    progressionHint: 'cadera más alta, bajada más lenta o a una pierna',
    cues: ['Tumbado boca arriba con la cadera elevada', 'Llevar los talones hacia los glúteos y estirar despacio'],
  },
  {
    id: 'decline_push_up', name: 'Flexiones con pies elevados (silla o escalón)', primary: ['chest'], secondary: ['triceps', 'delts_front'],
    category: 'compound', pattern: 'incline_press', equipment: 'bodyweight', increment: 0, failureSafe: true, fatigue: 1, difficulty: 3,
    repRange: [6, 15], loadNote: 'Sin carga externa: cuanto más altos los pies, más difícil',
    progressionHint: 'pies más altos, bajada de 3 s o una mochila en la espalda',
    cues: ['Cuerpo recto, sin hundir la cadera', 'Bajar hasta casi tocar el suelo con el pecho'],
  },
  // TRX / suspensión: sin carga externa, la dificultad se ajusta con el ángulo del cuerpo.
  {
    id: 'trx_chest_press', name: 'Press de pecho en TRX', primary: ['chest'], secondary: ['triceps', 'delts_front'],
    category: 'compound', pattern: 'horizontal_press', equipment: 'suspension', increment: 0, failureSafe: true, fatigue: 1,
    repRange: [8, 15], loadNote: TRX_NOTE,
    cues: ['Cuerpo rígido como una plancha', 'Más inclinado = más difícil', 'No dejar caer la cadera'],
  },
  {
    id: 'trx_fly', name: 'Aperturas en TRX', primary: ['chest'], secondary: [],
    category: 'isolation', pattern: 'chest_fly', equipment: 'suspension', increment: 0, failureSafe: false, fatigue: 1,
    repRange: [10, 15], loadNote: TRX_NOTE,
    cues: ['Codos ligeramente flexionados y fijos', 'Bajar solo hasta donde el hombro lo tolere'],
  },
  {
    id: 'trx_row', name: 'Remo en TRX', primary: ['back'], secondary: ['biceps', 'delts_rear'],
    category: 'compound', pattern: 'horizontal_pull', equipment: 'suspension', increment: 0, failureSafe: true, fatigue: 1,
    repRange: [8, 15], loadNote: TRX_NOTE,
    cues: ['Cuerpo en línea recta', 'Pies más adelante = más difícil', 'Llevar los codos hacia las costillas'],
  },
  {
    id: 'trx_y_raise', name: 'Elevación en Y en TRX', primary: ['delts_side'], secondary: ['traps', 'delts_rear'],
    category: 'isolation', pattern: 'lateral_raise', equipment: 'suspension', increment: 0, failureSafe: true, fatigue: 1,
    repRange: [10, 20], loadNote: TRX_NOTE,
    cues: ['Brazos extendidos formando una Y', 'Subir con los hombros, sin arquear la espalda'],
  },
  {
    id: 'trx_rear_fly', name: 'Aperturas posteriores en TRX (T)', primary: ['delts_rear'], secondary: ['traps'],
    category: 'isolation', pattern: 'rear_fly', equipment: 'suspension', increment: 0, failureSafe: true, fatigue: 1,
    repRange: [10, 20], loadNote: TRX_NOTE,
    cues: ['Abrir los brazos en T', 'Controlar la bajada'],
  },
  {
    id: 'trx_biceps_curl', name: 'Curl de bíceps en TRX', primary: ['biceps'], secondary: [],
    category: 'isolation', pattern: 'curl', equipment: 'suspension', increment: 0, failureSafe: true, fatigue: 1,
    repRange: [10, 15], loadNote: TRX_NOTE,
    cues: ['Codos altos y fijos', 'Llevar las manos hacia la frente'],
  },
  {
    id: 'trx_triceps_ext', name: 'Extensión de tríceps en TRX', primary: ['triceps'], secondary: [],
    category: 'isolation', pattern: 'overhead_extension', equipment: 'suspension', increment: 0, failureSafe: true, fatigue: 1,
    repRange: [10, 15], loadNote: TRX_NOTE,
    cues: ['Codos apuntando al frente', 'Cuerpo rígido; solo se mueven los antebrazos'],
  },
  {
    id: 'trx_split_squat', name: 'Sentadilla búlgara con pie en TRX', primary: ['quads'], secondary: ['glutes', 'adductors'],
    category: 'compound', pattern: 'lunge', equipment: 'suspension', increment: 2, failureSafe: false, fatigue: 2,
    repRange: [8, 15], loadNote: 'Puedes sumar mancuernas: kg por mancuerna (0 = sin carga)',
    cues: ['Pie trasero en el estribo', 'Bajar vertical, rodilla delantera estable'],
  },
  {
    id: 'trx_pistol', name: 'Sentadilla a una pierna asistida en TRX', primary: ['quads'], secondary: ['glutes'],
    category: 'compound', pattern: 'squat', equipment: 'suspension', increment: 0, failureSafe: true, fatigue: 1, difficulty: 3,
    repRange: [6, 12], loadNote: TRX_NOTE,
    cues: ['Usar las manos solo lo necesario', 'Bajar controlado y profundo'],
  },
  {
    id: 'trx_hamstring_curl', name: 'Curl femoral en TRX', primary: ['hamstrings'], secondary: ['glutes'],
    category: 'isolation', pattern: 'knee_flexion', equipment: 'suspension', increment: 0, failureSafe: true, fatigue: 1, lengthened: true,
    repRange: [8, 15], loadNote: TRX_NOTE,
    cues: ['Talones en los estribos, cadera alta', 'A una pierna = más difícil'],
  },
  {
    id: 'trx_knee_tuck', name: 'Rodillas al pecho en TRX', primary: ['abs'], secondary: [],
    category: 'isolation', pattern: 'trunk_flexion', equipment: 'suspension', increment: 0, failureSafe: true, fatigue: 1, trunkFlexion: true,
    repRange: [10, 15], loadNote: TRX_NOTE,
    cues: ['Posición de plancha con pies en los estribos', 'Llevar las rodillas al pecho sin hundir la cadera'],
  },
  {
    id: 'bw_calf_raise', name: 'Elevación de talón a una pierna (peso corporal)', primary: ['calves'], secondary: [],
    category: 'isolation', pattern: 'calf_raise', equipment: 'bodyweight', increment: 0, failureSafe: true, fatigue: 1,
    repRange: [12, 20], loadNote: 'Sin carga externa: progresa con pausas y repeticiones',
    cues: ['Sobre un escalón para ganar recorrido', 'Pausa de 2 s abajo'],
  },
  // --- Bandas elásticas: carga suave y progresiva, útil en casa y con articulaciones sensibles ---
  {
    id: 'band_row', name: 'Remo sentado con banda', primary: ['back'], secondary: ['biceps', 'delts_rear'],
    category: 'compound', pattern: 'horizontal_pull', equipment: 'bands', increment: 0, failureSafe: true, fatigue: 1, difficulty: 1,
    repRange: [10, 15], loadNote: 'Sin carga medible: anota la banda que usas',
    progressionHint: 'una banda más fuerte o agarrarla más corto',
    cues: ['Sentada con las piernas estiradas y la banda en la planta de los pies', 'Espalda recta; llevar los codos atrás pegados al cuerpo', 'Volver despacio'],
  },
  {
    id: 'band_pulldown', name: 'Jalón con banda anclada arriba', primary: ['back'], secondary: ['biceps'],
    category: 'compound', pattern: 'vertical_pull', equipment: 'bands', increment: 0, failureSafe: true, fatigue: 1, difficulty: 1,
    repRange: [10, 15], loadNote: 'Sin carga medible: anota la banda que usas',
    progressionHint: 'una banda más fuerte o alejarse un poco del anclaje',
    cues: ['Banda anclada en lo alto de la puerta', 'De rodillas o sentada, llevar los codos hacia las costillas', 'Hombros lejos de las orejas'],
  },
  {
    id: 'band_chest_press', name: 'Press de pecho con banda', primary: ['chest'], secondary: ['triceps', 'delts_front'],
    category: 'compound', pattern: 'horizontal_press', equipment: 'bands', increment: 0, failureSafe: true, fatigue: 1, difficulty: 1,
    repRange: [10, 15], loadNote: 'Sin carga medible: anota la banda que usas',
    progressionHint: 'una banda más fuerte o un paso más lejos del anclaje',
    cues: ['Banda anclada a la altura del pecho, de espaldas a la puerta', 'Empujar al frente sin bloquear los codos', 'Volver despacio'],
  },
  {
    id: 'band_shoulder_press', name: 'Press de hombros sentado con banda', primary: ['delts_front'], secondary: ['triceps', 'delts_side'],
    category: 'compound', pattern: 'vertical_press', equipment: 'bands', increment: 0, failureSafe: true, fatigue: 1,
    repRange: [10, 15], loadNote: 'Sin carga medible: anota la banda que usas',
    progressionHint: 'una banda más fuerte',
    cues: ['Sentada sobre la banda', 'Empujar hacia arriba sin arquear la espalda', 'Si duele el hombro, sube solo hasta donde no moleste'],
  },
  {
    id: 'band_lateral_raise', name: 'Elevaciones laterales con banda', primary: ['delts_side'], secondary: [],
    category: 'isolation', pattern: 'lateral_raise', equipment: 'bands', increment: 0, failureSafe: true, fatigue: 1, difficulty: 1,
    repRange: [12, 20], loadNote: 'Sin carga medible: anota la banda que usas',
    progressionHint: 'una banda más fuerte o pisarla con los pies más separados',
    cues: ['Pisar la banda', 'Subir los brazos de lado hasta la altura de los hombros, codos un poco flexionados'],
  },
  {
    id: 'band_pull_apart', name: 'Aperturas con banda (pull-apart)', primary: ['delts_rear'], secondary: ['traps', 'back'],
    category: 'isolation', pattern: 'rear_fly', equipment: 'bands', increment: 0, failureSafe: true, fatigue: 1, difficulty: 1,
    repRange: [12, 20], loadNote: 'Sin carga medible: anota la banda que usas',
    progressionHint: 'una banda más fuerte o agarrarla más corto',
    cues: ['Brazos al frente a la altura del pecho', 'Separar las manos juntando los omóplatos', 'Volver despacio'],
  },
  {
    id: 'band_curl', name: 'Curl de bíceps con banda', primary: ['biceps'], secondary: [],
    category: 'isolation', pattern: 'curl', equipment: 'bands', increment: 0, failureSafe: true, fatigue: 1, difficulty: 1,
    repRange: [12, 20], loadNote: 'Sin carga medible: anota la banda que usas',
    progressionHint: 'una banda más fuerte',
    cues: ['Pisar la banda', 'Codos pegados al cuerpo', 'Si las muñecas o los dedos duelen, sujeta la banda con la mano abierta o usa asas'],
  },
  {
    id: 'band_triceps', name: 'Extensión de tríceps con banda anclada arriba', primary: ['triceps'], secondary: [],
    category: 'isolation', pattern: 'elbow_extension', equipment: 'bands', increment: 0, failureSafe: true, fatigue: 1, difficulty: 1,
    repRange: [12, 20], loadNote: 'Sin carga medible: anota la banda que usas',
    progressionHint: 'una banda más fuerte',
    cues: ['Banda anclada arriba', 'Codos quietos junto al cuerpo; estirar los brazos hacia abajo'],
  },
  {
    id: 'band_leg_press', name: 'Prensa de pierna acostada con banda', primary: ['quads'], secondary: ['glutes'],
    category: 'compound', pattern: 'leg_press', equipment: 'bands', increment: 0, failureSafe: true, fatigue: 1, difficulty: 1,
    repRange: [12, 20], loadNote: 'Sin carga medible (repeticiones por pierna)',
    progressionHint: 'una banda más fuerte o una pausa con la pierna estirada',
    cues: ['Boca arriba, banda en la planta de un pie y extremos en las manos', 'Estirar la pierna empujando la banda; volver despacio', 'Sin peso del cuerpo sobre la rodilla: útil si la rodilla molesta'],
  },
  {
    id: 'band_knee_extension', name: 'Extensión de rodilla sentada con banda', primary: ['quads'], secondary: [],
    category: 'isolation', pattern: 'knee_extension', equipment: 'bands', increment: 0, failureSafe: true, fatigue: 1, difficulty: 1,
    repRange: [12, 20], loadNote: 'Sin carga medible (repeticiones por pierna)',
    progressionHint: 'una banda más fuerte o una pausa de 2 s con la pierna estirada',
    cues: ['Sentada en una silla firme, banda del tobillo a la pata de la silla', 'Estirar la rodilla por completo y bajar despacio'],
  },
  {
    id: 'band_leg_curl', name: 'Curl femoral con banda', primary: ['hamstrings'], secondary: [],
    category: 'isolation', pattern: 'knee_flexion', equipment: 'bands', increment: 0, failureSafe: true, fatigue: 1, difficulty: 1,
    repRange: [12, 20], loadNote: 'Sin carga medible (repeticiones por pierna)',
    progressionHint: 'una banda más fuerte',
    cues: ['Sentada, banda anclada al frente y alrededor del tobillo', 'Llevar el talón hacia la silla y volver despacio'],
  },
  {
    id: 'band_hinge', name: 'Bisagra de cadera con banda (peso muerto rumano)', primary: ['hamstrings', 'glutes'], secondary: ['back'],
    category: 'compound', pattern: 'hinge', equipment: 'bands', increment: 0, failureSafe: true, fatigue: 1, lengthened: true,
    repRange: [10, 15], loadNote: 'Sin carga medible: anota la banda que usas',
    progressionHint: 'una banda más fuerte o agarrarla más corto',
    cues: ['Pisar la banda; rodillas un poco flexionadas', 'Llevar la cadera atrás con la espalda recta', 'Subir apretando los glúteos'],
  },
  {
    id: 'band_glute_bridge', name: 'Puente de glúteo con banda en las rodillas', primary: ['glutes'], secondary: ['hamstrings'],
    category: 'isolation', pattern: 'hip_thrust', equipment: 'bands', increment: 0, failureSafe: true, fatigue: 1, difficulty: 1,
    repRange: [12, 20], loadNote: 'Sin carga medible',
    progressionHint: 'una banda más fuerte, pausa arriba o a una pierna',
    cues: ['Boca arriba, banda sobre las rodillas', 'Empujar las rodillas hacia fuera y subir la cadera', 'Bajar despacio'],
  },
  {
    id: 'band_hip_abduction', name: 'Abducción de cadera sentada con banda', primary: ['glutes'], secondary: [],
    category: 'isolation', pattern: 'hip_abduction', equipment: 'bands', increment: 0, failureSafe: true, fatigue: 1, difficulty: 1,
    repRange: [15, 25], loadNote: 'Sin carga medible',
    progressionHint: 'una banda más fuerte o hacerla de lado acostada',
    cues: ['Sentada, banda justo encima de las rodillas', 'Abrir las rodillas contra la banda y volver despacio'],
  },
  {
    id: 'band_pallof', name: 'Pallof press con banda', primary: ['abs'], secondary: [],
    category: 'isolation', pattern: 'anti_rotation', equipment: 'bands', increment: 0, failureSafe: true, fatigue: 1, difficulty: 1,
    repRange: [10, 15], loadNote: 'Sin carga medible (repeticiones por lado)',
    progressionHint: 'una banda más fuerte o un paso más lejos del anclaje',
    cues: ['De lado al anclaje, banda a la altura del pecho', 'Estirar los brazos al frente sin dejar que el tronco gire'],
  },
]

const EXERCISE_MAP = new Map(EXERCISES.map((e) => [e.id, e]))

export function getExercise(id: string): Exercise {
  const ex = EXERCISE_MAP.get(id)
  if (!ex) throw new Error(`Ejercicio desconocido: ${id}`)
  return ex
}

export function isAvailable(ex: Exercise, equipment: Equipment[]): boolean {
  // El peso corporal siempre está disponible: no requiere nada.
  return ex.equipment === 'bodyweight' || equipment.includes(ex.equipment)
}

/** Ejercicio sin carga externa medible: progresa por ángulo, variante o repeticiones. */
export function isLoadless(ex: Exercise): boolean {
  return ex.increment === 0 || !!ex.assisted
}

/** Cómo aumentar la dificultad en un ejercicio sin carga medible. */
export function progressionHint(ex: Exercise): string {
  return ex.progressionHint ?? 'más inclinación, una pierna o pausas'
}

const DEFAULT_REP_RANGE: Record<ExerciseCategory, [number, number]> = {
  compound: [6, 10],
  machine: [8, 12],
  isolation: [10, 15],
}

const LOW_REPS: Record<ExerciseCategory, [number, number]> = { compound: [5, 8], machine: [6, 10], isolation: [8, 12] }
const HIGH_REPS: Record<ExerciseCategory, [number, number]> = { compound: [8, 12], machine: [12, 15], isolation: [15, 20] }

/**
 * Rango de repeticiones según el ejercicio y la preferencia de la persona. Los ejercicios que
 * ya trabajan en rangos altos (deltoides, pantorrillas) y los que no tienen carga externa se ajustan menos.
 */
export function repRangeFor(ex: Exercise, pref: RepPreference = 'mixed'): [number, number] {
  const base = ex.repRange ?? DEFAULT_REP_RANGE[ex.category]
  if (pref === 'mixed' || ex.increment === 0) return base
  const highByNature = base[0] >= 12
  if (pref === 'low') return highByNature ? [10, 15] : LOW_REPS[ex.category]
  return highByNature ? [15, 25] : HIGH_REPS[ex.category]
}

const DEFAULT_REST: Record<ExerciseCategory, number> = {
  compound: 150,
  machine: 120,
  isolation: 90,
}

/** Descanso entre series; quien empieza mueve cargas menores y recupera antes (30 s menos, mínimo 60 s). */
export function restFor(ex: Exercise, experience?: Experience): number {
  // Sin carga externa (peso corporal), el esfuerzo por serie es menor: basta el descanso de un aislamiento.
  const rest = ex.increment === 0 ? DEFAULT_REST.isolation : DEFAULT_REST[ex.category]
  return experience === 'beginner' ? Math.max(60, rest - 30) : rest
}

/** Alternativas que entrenan el mismo músculo principal con el equipamiento disponible. */
export function substitutesFor(
  exerciseId: string,
  equipment: Equipment[],
  avoid: string[] = [],
): Exercise[] {
  const ex = getExercise(exerciseId)
  const main = ex.primary[0]
  return EXERCISES.filter(
    (e) => e.id !== ex.id && e.primary.includes(main) && isAvailable(e, equipment) && !avoid.includes(e.id),
  ).sort((a, b) => Number(b.pattern === ex.pattern) - Number(a.pattern === ex.pattern))
}
