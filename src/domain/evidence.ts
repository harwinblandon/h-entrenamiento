import type { Confidence } from './types'

export interface EvidenceSource {
  id: string
  citation: string
  type: 'Metaanálisis' | 'Revisión sistemática' | 'Revisión narrativa' | 'Ensayo controlado' | 'Ecuación validada' | 'Instrumento validado' | 'Guía de práctica clínica'
  topic: string
  finding: string
  appliesTo: string
  confidence: Confidence
  limitations: string
}

/** Fecha de la última revisión de esta biblioteca. */
export const EVIDENCE_REVIEWED = '2026-12-16'

export const EVIDENCE: EvidenceSource[] = [
  {
    id: 'schoenfeld2017volume',
    citation:
      'Schoenfeld BJ, Ogborn D, Krieger JW. Dose-response relationship between weekly resistance training volume and increases in muscle mass: a systematic review and meta-analysis. J Sports Sci. 2017;35(11):1073-1082.',
    type: 'Metaanálisis',
    topic: 'Volumen semanal',
    finding: 'Más series semanales por músculo se asocian con mayor hipertrofia, con rendimientos decrecientes.',
    appliesTo: 'Rangos iniciales de series por músculo y aumentos graduales de volumen.',
    confidence: 'moderada',
    limitations: 'Pocos estudios con volúmenes muy altos; la respuesta individual varía mucho.',
  },
  {
    id: 'schoenfeld2016frequency',
    citation:
      'Schoenfeld BJ, Ogborn D, Krieger JW. Effects of resistance training frequency on measures of muscle hypertrophy: a systematic review and meta-analysis. Sports Med. 2016;46(11):1689-1697.',
    type: 'Metaanálisis',
    topic: 'Frecuencia',
    finding: 'Entrenar cada músculo al menos dos veces por semana parece favorecer la hipertrofia frente a una vez.',
    appliesTo: 'Distribución de dos estímulos semanales por músculo.',
    confidence: 'moderada',
    limitations: 'Cuando el volumen se iguala, el efecto de la frecuencia parece pequeño; sirve sobre todo para repartir volumen.',
  },
  {
    id: 'schoenfeld2021loading',
    citation:
      'Schoenfeld BJ, Grgic J, Van Every DW, Plotkin DL. Loading recommendations for muscle strength, hypertrophy, and local endurance: a re-examination of the repetition continuum. Sports. 2021;9(2):32.',
    type: 'Revisión narrativa',
    topic: 'Rangos de repeticiones',
    finding: 'La hipertrofia es similar en un amplio rango de cargas (~6–30 repeticiones) si las series se acercan al fallo.',
    appliesTo: 'Rangos de 6–10, 8–12, 10–15 y 12–20 según el ejercicio.',
    confidence: 'moderada',
    limitations: 'Las cargas muy ligeras exigen más esfuerzo percibido y pueden ser menos prácticas.',
  },
  {
    id: 'refalo2023failure',
    citation:
      'Refalo MC, Helms ER, Trexler ET, Hamilton DL, Fyfe JJ. Influence of resistance training proximity-to-failure on skeletal muscle hypertrophy: a systematic review with meta-analysis. Sports Med. 2023;53(3):649-665.',
    type: 'Metaanálisis',
    topic: 'Proximidad al fallo',
    finding: 'Entrenar al fallo no muestra una ventaja clara frente a quedarse cerca del fallo cuando el volumen es similar.',
    appliesTo: 'RIR objetivo de 1–3 y fallo solo en ejercicios seguros.',
    confidence: 'moderada',
    limitations: 'La proximidad al fallo es difícil de medir con precisión en los estudios.',
  },
  {
    id: 'zourdos2016rir',
    citation:
      'Zourdos MC, Klemp A, Dolan C, et al. Novel resistance training-specific rating of perceived exertion scale measuring repetitions in reserve. J Strength Cond Res. 2016;30(1):267-275.',
    type: 'Ensayo controlado',
    topic: 'Escala RIR',
    finding: 'La escala de repeticiones en reserva es útil y más precisa en personas con experiencia.',
    appliesTo: 'Registro de RIR después de cada serie.',
    confidence: 'moderada',
    limitations: 'Muestra pequeña; los principiantes tienden a subestimar las repeticiones que les quedan.',
  },
  {
    id: 'halperin2022rir',
    citation:
      'Halperin I, Malleron T, Har-Nir I, et al. Accuracy in predicting repetitions to task failure in resistance exercise: a scoping review and exploratory meta-analysis. Sports Med. 2022;52(2):377-390.',
    type: 'Metaanálisis',
    topic: 'Precisión del RIR',
    finding: 'Las personas suelen subestimar cuántas repeticiones les quedan; la precisión mejora cerca del fallo.',
    appliesTo: 'Semana de calibración y ajustes de la sugerencia de carga.',
    confidence: 'moderada',
    limitations: 'Estudios heterogéneos; análisis exploratorio.',
  },
  {
    id: 'schoenfeld2016rest',
    citation:
      'Schoenfeld BJ, Pope ZK, Benik FM, et al. Longer interset rest periods enhance muscle strength and hypertrophy in resistance-trained men. J Strength Cond Res. 2016;30(7):1805-1812.',
    type: 'Ensayo controlado',
    topic: 'Descanso entre series',
    finding: 'Descansos de ~3 minutos produjeron más hipertrofia que 1 minuto en hombres entrenados.',
    appliesTo: 'Descansos de 2–3 min en compuestos.',
    confidence: 'baja',
    limitations: 'Un solo ensayo, muestra pequeña, solo hombres.',
  },
  {
    id: 'mcnulty2020cycle',
    citation:
      'McNulty KL, Elliott-Sale KJ, Dolan E, et al. The effects of menstrual cycle phase on exercise performance in eumenorrheic women: a systematic review and meta-analysis. Sports Med. 2020;50(10):1813-1827.',
    type: 'Metaanálisis',
    topic: 'Ciclo menstrual',
    finding: 'El efecto de la fase del ciclo sobre el rendimiento es trivial en promedio y muy variable entre personas.',
    appliesTo: 'No modificar el entrenamiento automáticamente por fase; usar síntomas y rendimiento.',
    confidence: 'baja',
    limitations: 'Calidad metodológica de los estudios incluidos mayormente baja.',
  },
  {
    id: 'mifflin1990',
    citation:
      'Mifflin MD, St Jeor ST, Hill LA, Scott BJ, Daugherty SA, Koh YO. A new predictive equation for resting energy expenditure in healthy individuals. Am J Clin Nutr. 1990;51(2):241-247.',
    type: 'Ecuación validada',
    topic: 'Metabolismo basal',
    finding: 'Ecuación para estimar el gasto energético en reposo a partir de peso, estatura, edad y sexo.',
    appliesTo: 'Estimación inicial de calorías cuando no se conoce el porcentaje de grasa.',
    confidence: 'moderada',
    limitations: 'Error individual de ±10 % o más; no considera la composición corporal.',
  },
  {
    id: 'ainsworth2011met',
    citation:
      'Ainsworth BE, Haskell WL, Herrmann SD, et al. 2011 Compendium of Physical Activities: a second update of codes and MET values. Med Sci Sports Exerc. 2011;43(8):1575-1581.',
    type: 'Instrumento validado',
    topic: 'Gasto del cardio',
    finding: 'Asigna a cada actividad un valor MET (múltiplo del gasto en reposo) para estimar su costo energético.',
    appliesTo: 'Calorías que suma el cardio según modalidad, días y minutos.',
    confidence: 'moderada',
    limitations: 'Valores promedio; el gasto real varía con la intensidad, la técnica y la eficiencia de cada persona.',
  },
  {
    id: 'morton2018protein',
    citation:
      'Morton RW, Murphy KT, McKellar SR, et al. A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults. Br J Sports Med. 2018;52(6):376-384.',
    type: 'Metaanálisis',
    topic: 'Proteína',
    finding: 'Los beneficios de la proteína sobre la masa muscular se estabilizan alrededor de 1.6 g/kg/día (IC hasta ~2.2).',
    appliesTo: 'Proteína de 1.6–2.2 g/kg en aumento y mantenimiento.',
    confidence: 'alta',
    limitations: 'Principalmente con suplementos; en déficit las necesidades pueden ser mayores.',
  },
  {
    id: 'helms2014contestprep',
    citation:
      'Helms ER, Aragon AA, Fitschen PJ. Evidence-based recommendations for natural bodybuilding contest preparation: nutrition and supplementation. J Int Soc Sports Nutr. 2014;11:20.',
    type: 'Revisión narrativa',
    topic: 'Definición',
    finding: 'En déficit, ritmos de pérdida de ~0.5–1 % del peso por semana y proteína elevada ayudan a conservar masa muscular.',
    appliesTo: 'Déficit y proteína en la fase de definición.',
    confidence: 'moderada',
    limitations: 'Basada en población de culturismo natural; extrapolación a otras poblaciones.',
  },
  {
    id: 'iraki2019offseason',
    citation:
      'Iraki J, Fitschen P, Espinar S, Helms E. Nutrition recommendations for bodybuilders in the off-season: a narrative review. Sports. 2019;7(7):154.',
    type: 'Revisión narrativa',
    topic: 'Aumento',
    finding: 'Superávit moderado y ganancias de peso lentas (~0.25–0.5 %/semana) para limitar la ganancia de grasa.',
    appliesTo: 'Superávit y ritmos de ganancia según experiencia.',
    confidence: 'moderada',
    limitations: 'Pocos ensayos directos; las recomendaciones combinan evidencia y práctica.',
  },
  {
    id: 'warburton2011parq',
    citation:
      'Warburton DER, Jamnik VK, Bredin SSD, Gledhill N. The Physical Activity Readiness Questionnaire for Everyone (PAR-Q+) and electronic Physical Activity Readiness Medical Examination (ePARmed-X+). Health Fit J Can. 2011;4(2):3-23.',
    type: 'Instrumento validado',
    topic: 'Seguridad',
    finding: 'Cuestionario de preparación para la actividad física que identifica cuándo derivar a valoración profesional.',
    appliesTo: 'Evaluación de seguridad antes de generar el plan.',
    confidence: 'alta',
    limitations: 'La app usa preguntas inspiradas en él, no el instrumento completo.',
  },
  {
    id: 'who2020',
    citation:
      'Bull FC, Al-Ansari SS, Biddle S, et al. World Health Organization 2020 guidelines on physical activity and sedentary behaviour. Br J Sports Med. 2020;54(24):1451-1462.',
    type: 'Revisión sistemática',
    topic: 'Actividad física para la salud',
    finding: 'Adultos: 150–300 min semanales de actividad aeróbica moderada (o 75–150 vigorosa) y fortalecimiento muscular al menos 2 días por semana; cualquier cantidad es mejor que nada.',
    appliesTo: 'Meta semanal de caminata o cardio y recomendación de fuerza 2–3 días.',
    confidence: 'alta',
    limitations: 'Recomendaciones poblacionales: las necesidades individuales varían.',
  },
  {
    id: 'paluch2022steps',
    citation:
      'Paluch AE, Bajpai S, Bassett DR, et al. Daily steps and all-cause mortality: a meta-analysis of 15 international cohorts. Lancet Public Health. 2022;7(3):e219-e228.',
    type: 'Metaanálisis',
    topic: 'Pasos diarios',
    finding: 'Más pasos diarios se asocian con menor mortalidad; el beneficio se estabiliza en torno a 6.000–8.000 pasos en mayores de 60 años y 8.000–10.000 en menores.',
    appliesTo: 'Meta orientativa de pasos en el Panel.',
    confidence: 'moderada',
    limitations: 'Estudios observacionales: muestran asociación, no causalidad.',
  },
  {
    id: 'acsm2009progression',
    citation:
      'American College of Sports Medicine. American College of Sports Medicine position stand. Progression models in resistance training for healthy adults. Med Sci Sports Exerc. 2009;41(3):687-708.',
    type: 'Revisión narrativa',
    topic: 'Principiantes',
    finding: 'Para empezar: 2–3 días por semana de cuerpo completo, ejercicios multiarticulares, 1–3 series de 8–12 repeticiones y progresión gradual.',
    appliesTo: 'Planes para principiantes: cuerpo completo, multiarticulares y pocas series de aislamiento.',
    confidence: 'moderada',
    limitations: 'Posicionamiento de 2009; la evidencia posterior amplía los rangos de repeticiones útiles.',
  },
  {
    id: 'kikuchi2017pushup',
    citation:
      'Kikuchi N, Nakazato K. Low-load bench press and push-up induce similar muscle hypertrophy and strength gain. J Exerc Sci Fit. 2017;15(1):37-42.',
    type: 'Ensayo controlado',
    topic: 'Peso corporal',
    finding: 'Las flexiones llevadas cerca del fallo produjeron un crecimiento muscular similar al press de banca con carga baja.',
    appliesTo: 'Planes en casa con peso corporal y objetos: efectivos si cada serie se acerca al fallo.',
    confidence: 'moderada',
    limitations: 'Muestra pequeña de hombres jóvenes sin entrenamiento previo.',
  },
  {
    id: 'coleman2024deload',
    citation:
      'Coleman M, Burke R, Augustin F, et al. Gaining more from doing less? The effects of a one-week deload period during supervised resistance training on muscular adaptations. PeerJ. 2024;12:e16777.',
    type: 'Ensayo controlado',
    topic: 'Descarga',
    finding: 'Una semana sin entrenar a mitad del programa no perjudicó la hipertrofia; algunas medidas de fuerza mejoraron algo menos.',
    appliesTo: 'Semana de descarga opcional entre mesociclos, sugerida cuando se acumulan señales de fatiga.',
    confidence: 'baja',
    limitations: 'Estudió una pausa total, no una descarga con volumen reducido; la utilidad de la descarga se apoya sobre todo en la práctica.',
  },
  {
    id: 'maeo2021hamstrings',
    citation:
      'Maeo S, Huang M, Wu Y, et al. Greater hamstrings muscle hypertrophy but similar damage protection after training at long versus short muscle lengths. Med Sci Sports Exerc. 2021;53(4):825-837.',
    type: 'Ensayo controlado',
    topic: 'Ejercicios en posición estirada',
    finding: 'El curl femoral sentado (músculo más estirado) produjo más hipertrofia de isquiotibiales que el curl tumbado.',
    appliesTo: 'Preferencia por ejercicios que cargan el músculo estirado al elegir ejercicios.',
    confidence: 'moderada',
    limitations: 'Muestra pequeña, diseño intrasujeto y un solo grupo muscular.',
  },
  {
    id: 'maeo2023triceps',
    citation:
      'Maeo S, Wu Y, Huang M, et al. Triceps brachii hypertrophy is substantially greater after elbow extension training performed in the overhead versus neutral arm position. Eur J Sport Sci. 2023;23(7):1240-1250.',
    type: 'Ensayo controlado',
    topic: 'Extensión de tríceps sobre la cabeza',
    finding: 'La extensión de tríceps con el brazo por encima de la cabeza generó más hipertrofia que con el brazo en posición neutra.',
    appliesTo: 'Preferencia por extensiones sobre la cabeza para el tríceps.',
    confidence: 'moderada',
    limitations: 'Muestra pequeña de personas sin entrenamiento previo.',
  },
  {
    id: 'plotkin2023glutes',
    citation:
      'Plotkin DL, Rodas MA, Vigotsky AD, et al. Hip thrust and back squat training elicit similar gluteus muscle hypertrophy and transfer similarly to the deadlift. Front Physiol. 2023;14:1279170.',
    type: 'Ensayo controlado',
    topic: 'Glúteo',
    finding: 'La sentadilla y el hip thrust produjeron una hipertrofia de glúteo similar.',
    appliesTo: 'El glúteo cuenta trabajo de sentadillas y zancadas, y recibe trabajo directo cuando es prioritario.',
    confidence: 'moderada',
    limitations: 'Personas sin entrenamiento previo y duración de 9 semanas.',
  },
  {
    id: 'acog2020pregnancy',
    citation:
      'American College of Obstetricians and Gynecologists. Physical activity and exercise during pregnancy and the postpartum period. ACOG Committee Opinion No. 804. Obstet Gynecol. 2020;135(4):e178-e188.',
    type: 'Revisión narrativa',
    topic: 'Embarazo y posparto',
    finding: 'El ejercicio, incluido el de fuerza, es recomendable en embarazos sin complicaciones, con valoración previa y adaptaciones.',
    appliesTo: 'Autorización profesional, sin trabajo directo de abdomen y menor fatiga en embarazo y posparto.',
    confidence: 'alta',
    limitations: 'Guía general: cada embarazo y posparto requiere indicaciones individuales.',
  },
  {
    id: 'watson2018liftmor',
    citation:
      'Watson SL, Weeks BK, Weis LJ, et al. High-intensity resistance and impact training improves bone mineral density and physical function in postmenopausal women with osteopenia and osteoporosis: the LIFTMOR randomized controlled trial. J Bone Miner Res. 2018;33(2):211-220.',
    type: 'Ensayo controlado',
    topic: 'Menopausia y hueso',
    finding: 'El entrenamiento de fuerza de alta intensidad supervisado mejoró la densidad ósea y la función física, sin lesiones relevantes.',
    appliesTo: 'Recomendación de fuerza progresiva en perimenopausia y menopausia.',
    confidence: 'moderada',
    limitations: 'Entrenamiento supervisado; muestra moderada.',
  },
  {
    id: 'kolasinski2020oa',
    citation:
      'Kolasinski SL, Neogi T, Hochberg MC, et al. 2019 American College of Rheumatology/Arthritis Foundation Guideline for the Management of Osteoarthritis of the Hand, Hip, and Knee. Arthritis Care Res (Hoboken). 2020;72(2):149-162.',
    type: 'Guía de práctica clínica',
    topic: 'Artrosis',
    finding:
      'Recomienda con fuerza el ejercicio (fuerza, aeróbico, tai chi) para artrosis de rodilla, cadera y mano, y bajar de peso (≥5 %) con sobrepeso en rodilla y cadera.',
    appliesTo: 'Plan con fuerza y caminata como parte del tratamiento, y déficit moderado con sobrepeso.',
    confidence: 'alta',
    limitations: 'Guía para artrosis; en artritis inflamatoria se complementa con la de EULAR.',
  },
  {
    id: 'rauschosthoff2018eular',
    citation:
      'Rausch Osthoff AK, Niedermann K, Braun J, et al. 2018 EULAR recommendations for physical activity in people with inflammatory arthritis and osteoarthritis. Ann Rheum Dis. 2018;77(9):1251-1260.',
    type: 'Guía de práctica clínica',
    topic: 'Artritis y actividad física',
    finding:
      'La actividad física (aeróbica, fuerza, flexibilidad y equilibrio) es segura y eficaz en artritis inflamatoria y artrosis, con las mismas metas generales que la población, adaptadas a cada persona.',
    appliesTo: 'Fuerza progresiva de baja exigencia articular, caminata gradual y ajuste en los brotes.',
    confidence: 'alta',
    limitations: 'Recomendaciones generales: la dosis exacta se individualiza.',
  },
  {
    id: 'messier2013idea',
    citation:
      'Messier SP, Mihalko SL, Legault C, et al. Effects of intensive diet and exercise on knee joint loads, inflammation, and clinical outcomes among overweight and obese adults with knee osteoarthritis: the IDEA randomized clinical trial. JAMA. 2013;310(12):1263-1273.',
    type: 'Ensayo controlado',
    topic: 'Artrosis y pérdida de peso',
    finding: 'Dieta más ejercicio, con ~10 % de pérdida de peso en 18 meses, redujo más el dolor y mejoró más la función que cada uno por separado.',
    appliesTo: 'Déficit moderado junto con el ejercicio en artritis con sobrepeso.',
    confidence: 'alta',
    limitations: 'Artrosis de rodilla; personas de 55 años o más con sobrepeso u obesidad.',
  },
  {
    id: 'bauer2013protage',
    citation:
      'Bauer J, Biolo G, Cederholm T, et al. Evidence-based recommendations for optimal dietary protein intake in older people: a position paper from the PROT-AGE Study Group. J Am Med Dir Assoc. 2013;14(8):542-559.',
    type: 'Revisión narrativa',
    topic: 'Proteína en mayores',
    finding: 'Los mayores necesitan 1,0–1,2 g/kg de proteína al día, ≥1,2 si hacen ejercicio y 1,2–1,5 con enfermedades crónicas (salvo enfermedad renal).',
    appliesTo: 'Proteína de 1,2–1,6 g/kg en mayores de 50 que empiezan y en artritis.',
    confidence: 'moderada',
    limitations: 'Consenso de expertos basado en estudios de distinta calidad.',
  },
  {
    id: 'gwinnutt2023eular',
    citation:
      'Gwinnutt JM, Wieczorek M, Balanescu A, et al. 2021 EULAR recommendations regarding lifestyle behaviours and work participation to prevent progression of rheumatic and musculoskeletal diseases. Ann Rheum Dis. 2023;82(1):48-56.',
    type: 'Guía de práctica clínica',
    topic: 'Estilo de vida y enfermedades reumáticas',
    finding:
      'Recomienda ejercicio, mantener un peso saludable, una dieta sana y no fumar; ninguna dieta específica mostró efectos grandes sobre la enfermedad.',
    appliesTo: 'Guía de alimentación tipo mediterránea, sin promesas de dietas «antiinflamatorias» milagrosas.',
    confidence: 'moderada',
    limitations: 'La evidencia sobre dietas concretas es de baja calidad.',
  },
  {
    id: 'humphrey2023gioc',
    citation:
      'Humphrey MB, Russell L, Danila MI, et al. 2022 American College of Rheumatology Guideline for the Prevention and Treatment of Glucocorticoid-Induced Osteoporosis. Arthritis Rheumatol. 2023;75(12):2088-2102.',
    type: 'Guía de práctica clínica',
    topic: 'Corticoides y hueso',
    finding: 'Quien toma corticoides de forma prolongada debe asegurar calcio y vitamina D y valorar su riesgo de fractura.',
    appliesTo: 'Recordatorio de calcio y vitamina D si toma corticoides.',
    confidence: 'moderada',
    limitations: 'Las dosis y la medicación las define el médico.',
  },
  {
    id: 'who2015sugars',
    citation: 'World Health Organization. Guideline: Sugars intake for adults and children. Geneva: WHO; 2015.',
    type: 'Guía de práctica clínica',
    topic: 'Azúcar',
    finding:
      'Recomienda que los azúcares libres (añadidos, miel, jarabes y jugos) sean menos del 10 % de las calorías, e idealmente menos del 5 %. El azúcar de la fruta entera y de la leche no cuenta.',
    appliesTo: 'Aviso en el registro cuando los dulces pasan del 10 % de las calorías del día.',
    confidence: 'alta',
    limitations: 'La recomendación del 5 % es condicional (evidencia de menor calidad).',
  },
  {
    id: 'temorenga2013sugars',
    citation:
      'Te Morenga L, Mallard S, Mann J. Dietary sugars and body weight: systematic review and meta-analyses of randomised controlled trials and cohort studies. BMJ. 2013;346:e7492.',
    type: 'Metaanálisis',
    topic: 'Azúcar y peso',
    finding: 'Comer más azúcar aumenta el peso, y comer menos lo reduce; el efecto se explica por las calorías extra que aporta.',
    appliesTo: 'Reducir el azúcar libre como forma sencilla de bajar calorías.',
    confidence: 'moderada',
    limitations: 'Con las mismas calorías, cambiar azúcar por otros carbohidratos no cambió el peso.',
  },
  {
    id: 'reynolds2019carbquality',
    citation:
      'Reynolds A, Mann J, Cummings J, Winter N, Mete E, Te Morenga L. Carbohydrate quality and human health: a series of systematic reviews and meta-analyses. Lancet. 2019;393(10170):434-445.',
    type: 'Metaanálisis',
    topic: 'Fibra y granos integrales',
    finding: 'Más fibra y granos integrales se asocian a menos mortalidad, enfermedad cardiovascular, diabetes tipo 2 y cáncer colorrectal.',
    appliesTo: 'Preferir carbohidratos con fibra: fruta entera, leguminosas, avena y verduras.',
    confidence: 'moderada',
    limitations: 'Sobre todo estudios observacionales.',
  },
  {
    id: 'gardner2018dietfits',
    citation:
      'Gardner CD, Trepanowski JF, Del Gobbo LC, et al. Effect of low-fat vs low-carbohydrate diet on 12-month weight loss in overweight adults and the association with genotype pattern or insulin secretion: the DIETFITS randomized clinical trial. JAMA. 2018;319(7):667-679.',
    type: 'Ensayo controlado',
    topic: 'Dieta baja en carbohidratos frente a baja en grasa',
    finding: 'Con alimentos de calidad, bajar carbohidratos o bajar grasa produjo una pérdida de peso similar a 12 meses.',
    appliesTo: 'No hace falta eliminar los carbohidratos: importa la calidad y el total de calorías.',
    confidence: 'alta',
    limitations: 'Adultos de 18 a 50 años sin diabetes.',
  },
  {
    id: 'uspstf2021diabetes',
    citation:
      'US Preventive Services Task Force. Screening for prediabetes and type 2 diabetes: US Preventive Services Task Force recommendation statement. JAMA. 2021;326(8):736-743.',
    type: 'Guía de práctica clínica',
    topic: 'Diabetes',
    finding: 'Recomienda medir la glucosa en adultos de 35 a 70 años con sobrepeso u obesidad, y repetir cada 3 años si es normal.',
    appliesTo: 'Sugerencia de revisar la glucosa en mayores de 35 con sobrepeso que empiezan.',
    confidence: 'alta',
    limitations: 'Guía de Estados Unidos; en Colombia se pide con el médico general.',
  },
]

export function getSource(id: string): EvidenceSource | undefined {
  return EVIDENCE.find((s) => s.id === id)
}
