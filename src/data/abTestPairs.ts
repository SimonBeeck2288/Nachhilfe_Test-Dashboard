import type { AbTwinPair } from '../types/abTest';

export const AB_TWIN_PAIRS: AbTwinPair[] = [
  // ==========================================
  // LEVEL 1: Grundstufe (Klasse 1–2)
  // ==========================================

  // Math L1 - Addition bis 20
  {
    pairId: 'ab_math_l1_add',
    topic: 'Addition',
    subject: 'math',
    level: 1,
    conceptDescription: 'Addition zweier Zahlen bis 20',
    standard: {
      id: 'ab_m_l1_add_std',
      variant: 'standard',
      storyContext: 'Tim und Anna sammeln bunte Glasmurmeln auf dem Schulhof.',
      text: 'Tim hat 7 rote Murmeln. Anna schenkt ihm 6 blaue Murmeln dazu. Wie viele Murmeln hat Tim jetzt insgesamt?',
      type: 'input',
      correctAnswer: '13',
      timeLimit: 45,
    },
    direct: {
      id: 'ab_m_l1_add_dir',
      variant: 'direct',
      text: 'Berechne: 8 + 5 = ?',
      type: 'input',
      correctAnswer: '13',
      timeLimit: 30,
    },
  },

  // Math L1 - Subtraktion bis 20
  {
    pairId: 'ab_math_l1_sub',
    topic: 'Subtraktion',
    subject: 'math',
    level: 1,
    conceptDescription: 'Subtraktion bis 20',
    standard: {
      id: 'ab_m_l1_sub_std',
      variant: 'standard',
      storyContext: 'In der Schulbäckerei liegen frische Schokokekse auf einem Blech.',
      text: 'Auf dem Blech liegen 18 Kekse. In der Pause kaufen Kinder 9 Kekse. Wie viele Kekse bleiben übrig?',
      type: 'input',
      correctAnswer: '9',
      timeLimit: 45,
    },
    direct: {
      id: 'ab_m_l1_sub_dir',
      variant: 'direct',
      text: 'Berechne: 17 - 8 = ?',
      type: 'input',
      correctAnswer: '9',
      timeLimit: 30,
    },
  },

  // Math L1 - Verdoppeln bis 20
  {
    pairId: 'ab_math_l1_double',
    topic: 'Verdoppeln',
    subject: 'math',
    level: 1,
    conceptDescription: 'Zahlen verdoppeln im Bereich bis 20',
    standard: {
      id: 'ab_m_l1_double_std',
      variant: 'standard',
      storyContext: 'Leo und Noah haben jeweils eine Schachtel mit Buntstiften.',
      text: 'Leo hat 6 Buntstifte. Noah hat genau doppelt so viele Buntstifte wie Leo. Wie viele Stifte hat Noah?',
      type: 'input',
      correctAnswer: '12',
      timeLimit: 45,
    },
    direct: {
      id: 'ab_m_l1_double_dir',
      variant: 'direct',
      text: 'Verdopple die Zahl 7 (7 * 2 = ?):',
      type: 'input',
      correctAnswer: '14',
      timeLimit: 30,
    },
  },

  // Math L1 - Kleines Geld (Münzen)
  {
    pairId: 'ab_math_l1_coins',
    topic: 'Geld & Münzen',
    subject: 'math',
    level: 1,
    conceptDescription: 'Einfaches Abziehen von Beträgen bis 10 Euro',
    standard: {
      id: 'ab_m_l1_coins_std',
      variant: 'standard',
      storyContext: 'Mia hat 10 Euro Taschengeld in ihrem Geldbeutel.',
      text: 'Mia kauft sich im Kiosk ein Eis für 4 Euro. Wie viel Euro hat sie danach noch übrig?',
      type: 'input',
      correctAnswer: '6',
      timeLimit: 45,
    },
    direct: {
      id: 'ab_m_l1_coins_dir',
      variant: 'direct',
      text: 'Berechne: 10 - 3 = ?',
      type: 'input',
      correctAnswer: '7',
      timeLimit: 30,
    },
  },

  // English L1 - Vokabeln Gegenstände
  {
    pairId: 'ab_eng_l1_voc',
    topic: 'Vokabeln',
    subject: 'english',
    level: 1,
    conceptDescription: 'Englische Alltagsbegriffe (Klassenzimmer)',
    standard: {
      id: 'ab_e_l1_voc_std',
      variant: 'standard',
      storyContext: 'Im Englischunterricht fragt die Lehrerin nach Dingen im Klassenzimmer.',
      text: 'Wenn du im Englischunterricht auf deinen Holztisch zeigen möchtest: Was heißt das deutsche Wort "Tisch" auf Englisch?',
      type: 'input',
      correctAnswer: 'table',
      timeLimit: 45,
    },
    direct: {
      id: 'ab_e_l1_voc_dir',
      variant: 'direct',
      text: 'Englisch für: Stuhl',
      type: 'input',
      correctAnswer: 'chair',
      timeLimit: 30,
    },
  },

  // English L1 - Verb to be
  {
    pairId: 'ab_eng_l1_tobe',
    topic: 'Grammatik',
    subject: 'english',
    level: 1,
    conceptDescription: 'Formen von "to be" (are / is / am)',
    standard: {
      id: 'ab_e_l1_tobe_std',
      variant: 'standard',
      storyContext: 'Zwei Schüler unterhalten sich auf dem Pausenhof über ihre Freunde.',
      text: 'Wähle die passende Form des Verbs "to be" für den Satz: "They ___ pupils."',
      type: 'multiple-choice',
      options: ['are', 'is', 'am'],
      correctAnswer: 'are',
      timeLimit: 45,
    },
    direct: {
      id: 'ab_e_l1_tobe_dir',
      variant: 'direct',
      text: 'We ___ happy.',
      type: 'multiple-choice',
      options: ['are', 'is', 'am'],
      correctAnswer: 'are',
      timeLimit: 30,
    },
  },

  // ==========================================
  // LEVEL 2: Grundlagen (Klasse 3–4)
  // ==========================================

  // Math L2 - Einmaleins Multiplikation
  {
    pairId: 'ab_math_l2_mul',
    topic: 'Multiplikation',
    subject: 'math',
    level: 2,
    conceptDescription: 'Einmaleins Multiplikation',
    standard: {
      id: 'ab_m_l2_mul_std',
      variant: 'standard',
      storyContext: 'Lisa betreibt einen Limonadenstand im Stadtpark.',
      text: 'Lisa verkauft 6 Gläser Limonade für je 4 Euro pro Glas. Wie viel Euro nimmt sie insgesamt ein?',
      type: 'input',
      correctAnswer: '24',
      timeLimit: 45,
    },
    direct: {
      id: 'ab_m_l2_mul_dir',
      variant: 'direct',
      text: 'Berechne: 7 * 4 = ?',
      type: 'input',
      correctAnswer: '28',
      timeLimit: 30,
    },
  },

  // Math L2 - Einmaleins Division
  {
    pairId: 'ab_math_l2_div',
    topic: 'Division',
    subject: 'math',
    level: 2,
    conceptDescription: 'Gleichmäßiges Aufteilen / Division',
    standard: {
      id: 'ab_m_l2_div_std',
      variant: 'standard',
      storyContext: 'Auf einer Geburtstagsfeier wird eine große Blechpizza serviert.',
      text: 'Die Pizza ist in 28 Stücke geschnitten. Es sind 7 Kinder am Tisch. Wie viele Stücke bekommt jedes Kind, wenn alle gleich viele erhalten?',
      type: 'input',
      correctAnswer: '4',
      timeLimit: 45,
    },
    direct: {
      id: 'ab_m_l2_div_dir',
      variant: 'direct',
      text: 'Berechne: 36 / 9 = ?',
      type: 'input',
      correctAnswer: '4',
      timeLimit: 30,
    },
  },

  // Math L2 - Umfang Quadrat
  {
    pairId: 'ab_math_l2_geo',
    topic: 'Geometrie',
    subject: 'math',
    level: 2,
    conceptDescription: 'Umfang eines Quadrats berechnen',
    standard: {
      id: 'ab_m_l2_geo_std',
      variant: 'standard',
      storyContext: 'Der Hausmeister baut einen Zaun um ein quadratisches Blumenbeet im Schulgarten.',
      text: 'Das quadratische Blumenbeet hat an jeder der vier Seiten eine Länge von 8 Metern. Wie viele Meter Zaun werden für den gesamten Umfang benötigt?',
      type: 'input',
      correctAnswer: '32',
      timeLimit: 45,
    },
    direct: {
      id: 'ab_m_l2_geo_dir',
      variant: 'direct',
      text: 'Berechne den Umfang eines Quadrats mit Seitenlänge a = 6 cm (in cm):',
      type: 'input',
      correctAnswer: '24',
      timeLimit: 30,
    },
  },

  // Math L2 - Mehrstufige Addition
  {
    pairId: 'ab_math_l2_twostep',
    topic: 'Addition',
    subject: 'math',
    level: 2,
    conceptDescription: 'Mehrstufige Addition von 3 Summanden',
    standard: {
      id: 'ab_m_l2_twostep_std',
      variant: 'standard',
      storyContext: 'Jonas packt seinen Rucksack für einen Wandertag.',
      text: 'Er packt 12 Äpfel, 15 Müsliriegel und 8 Trinkpäckchen ein. Wie viele Snacks hat er insgesamt eingepackt?',
      type: 'input',
      correctAnswer: '35',
      timeLimit: 50,
    },
    direct: {
      id: 'ab_m_l2_twostep_dir',
      variant: 'direct',
      text: 'Berechne: 14 + 16 + 7 = ?',
      type: 'input',
      correctAnswer: '37',
      timeLimit: 30,
    },
  },

  // English L2 - Simple Past Irregular
  {
    pairId: 'ab_eng_l2_past',
    topic: 'Zeiten',
    subject: 'english',
    level: 2,
    conceptDescription: 'Simple Past unregelmäßige Verben',
    standard: {
      id: 'ab_e_l2_past_std',
      variant: 'standard',
      storyContext: 'Tom erzählt, was er gestern Nachmittag unternommen hat.',
      text: 'Welche Form des Verbs "go" verwendet man im Simple Past, um zu sagen, dass man gestern gegangen ist?',
      type: 'multiple-choice',
      options: ['went', 'goed', 'gone'],
      correctAnswer: 'went',
      timeLimit: 45,
    },
    direct: {
      id: 'ab_e_l2_past_dir',
      variant: 'direct',
      text: 'Simple Past von "see":',
      type: 'multiple-choice',
      options: ['saw', 'seed', 'seen'],
      correctAnswer: 'saw',
      timeLimit: 30,
    },
  },

  // English L2 - Präpositionen
  {
    pairId: 'ab_eng_l2_prep',
    topic: 'Präpositionen',
    subject: 'english',
    level: 2,
    conceptDescription: 'Ortspräpositionen on / in / at',
    standard: {
      id: 'ab_e_l2_prep_std',
      variant: 'standard',
      storyContext: 'Emma sucht ihr Buch im Zimmer.',
      text: 'Welche Präposition passt in die Lücke, wenn das Buch auf der Tischplatte liegt? "The book is ___ the table."',
      type: 'multiple-choice',
      options: ['on', 'in', 'at'],
      correctAnswer: 'on',
      timeLimit: 45,
    },
    direct: {
      id: 'ab_e_l2_prep_dir',
      variant: 'direct',
      text: 'The cat is ___ the chair. (auf dem Stuhl)',
      type: 'multiple-choice',
      options: ['on', 'in', 'under'],
      correctAnswer: 'on',
      timeLimit: 30,
    },
  },

  // ==========================================
  // LEVEL 3: Mittelstufe 1 (Klasse 5–6)
  // ==========================================

  // Math L3 - Bruchrechnung zu Dezimal
  {
    pairId: 'ab_math_l3_frac',
    topic: 'Bruchrechnung',
    subject: 'math',
    level: 3,
    conceptDescription: 'Bruch in Dezimalzahl umwandeln',
    standard: {
      id: 'ab_m_l3_frac_std',
      variant: 'standard',
      storyContext: 'Auf dem Schulfest teilt die Klasse einen Kuchen in 4 gleich große Stücke.',
      text: 'Am Ende sind noch 3 dieser 4 Stücke übrig (also 3/4 des Kuchens). Welcher Dezimalzahl entspricht dieser Anteil?',
      type: 'input',
      correctAnswer: ['0,75', '0.75'],
      timeLimit: 45,
    },
    direct: {
      id: 'ab_m_l3_frac_dir',
      variant: 'direct',
      text: 'Wandle den Bruch 1/4 in eine Dezimalzahl um:',
      type: 'input',
      correctAnswer: ['0,25', '0.25'],
      timeLimit: 30,
    },
  },

  // Math L3 - Rückgeld berechnen
  {
    pairId: 'ab_math_l3_money',
    topic: 'Sachrechnen',
    subject: 'math',
    level: 3,
    conceptDescription: 'Kommazahlen subtrahieren (Rückgeld)',
    standard: {
      id: 'ab_m_l3_money_std',
      variant: 'standard',
      storyContext: 'Maximilian kauft im Schreibwarenladen einen neuen Füller.',
      text: 'Der Füller kostet 13,50 Euro. Maximilian bezahlt mit einem 20-Euro-Schein. Wie viel Euro Rückgeld bekommt er?',
      type: 'input',
      correctAnswer: ['6,50', '6.50', '6,5', '6.5'],
      timeLimit: 50,
    },
    direct: {
      id: 'ab_m_l3_money_dir',
      variant: 'direct',
      text: 'Berechne: 20 - 14,50 = ?',
      type: 'input',
      correctAnswer: ['5,50', '5.50', '5,5', '5.5'],
      timeLimit: 30,
    },
  },

  // Math L3 - Zweistellige Multiplikation
  {
    pairId: 'ab_math_l3_mul2',
    topic: 'Multiplikation',
    subject: 'math',
    level: 3,
    conceptDescription: 'Zweistellige Multiplikation',
    standard: {
      id: 'ab_m_l3_mul2_std',
      variant: 'standard',
      storyContext: 'In einem Kinosaal gibt es 12 Sitzreihen.',
      text: 'In jeder der 12 Reihen befinden sich genau 5 Sitzplätze. Wie viele Sitzplätze hat der Kinosaal insgesamt?',
      type: 'input',
      correctAnswer: '60',
      timeLimit: 45,
    },
    direct: {
      id: 'ab_m_l3_mul2_dir',
      variant: 'direct',
      text: 'Berechne: 15 * 4 = ?',
      type: 'input',
      correctAnswer: '60',
      timeLimit: 30,
    },
  },

  // English L3 - Gegenteile (Antonyme)
  {
    pairId: 'ab_eng_l3_opp',
    topic: 'Vokabeln',
    subject: 'english',
    level: 3,
    conceptDescription: 'Antonyme / Gegenteile',
    standard: {
      id: 'ab_e_l3_opp_std',
      variant: 'standard',
      storyContext: 'Im Bekleidungsgeschäft vergleicht Sarah zwei Jacken.',
      text: 'Sarah sucht nach einer preiswerten Jacke. Was ist das englische Gegenteil des Wortes "expensive"?',
      type: 'input',
      correctAnswer: 'cheap',
      timeLimit: 45,
    },
    direct: {
      id: 'ab_e_l3_opp_dir',
      variant: 'direct',
      text: 'Gegenteil von "easy":',
      type: 'input',
      correctAnswer: ['difficult', 'hard'],
      timeLimit: 30,
    },
  },

  // English L3 - Steigerung (Komparativ)
  {
    pairId: 'ab_eng_l3_comp',
    topic: 'Steigerung',
    subject: 'english',
    level: 3,
    conceptDescription: 'Komparativ bilden (fast -> faster)',
    standard: {
      id: 'ab_e_l3_comp_std',
      variant: 'standard',
      storyContext: 'Im Sportunterricht vergleichen zwei Läufer ihre Zeiten.',
      text: 'Wie lautet die Steigerungsform (Komparativ) des Adjektivs "fast" in der Reihe: fast -> ___ -> fastest?',
      type: 'input',
      correctAnswer: 'faster',
      timeLimit: 45,
    },
    direct: {
      id: 'ab_e_l3_comp_dir',
      variant: 'direct',
      text: 'Komparativ: big -> ___ -> biggest',
      type: 'input',
      correctAnswer: 'bigger',
      timeLimit: 30,
    },
  },

  // ==========================================
  // LEVEL 4: Mittelstufe 2 (Klasse 7–8)
  // ==========================================

  // Math L4 - Prozentwert berechnen
  {
    pairId: 'ab_math_l4_perc',
    topic: 'Prozentrechnung',
    subject: 'math',
    level: 4,
    conceptDescription: 'Prozentwert berechnen (Rabatt)',
    standard: {
      id: 'ab_m_l4_perc_std',
      variant: 'standard',
      storyContext: 'Ein Sportgeschäft veranstaltet einen Sommerschlussverkauf.',
      text: 'Ein Paar Schuhe kostet regulär 80 Euro. Heute gibt es 20 Prozent Rabatt. Wie viel Euro beträgt der Rabatt?',
      type: 'input',
      correctAnswer: '16',
      timeLimit: 50,
    },
    direct: {
      id: 'ab_m_l4_perc_dir',
      variant: 'direct',
      text: 'Berechne 10% von 90 € (in Euro):',
      type: 'input',
      correctAnswer: '9',
      timeLimit: 35,
    },
  },

  // Math L4 - Lineare Gleichung 1-stufig
  {
    pairId: 'ab_math_l4_eq',
    topic: 'Gleichungen',
    subject: 'math',
    level: 4,
    conceptDescription: 'Lineare Gleichung lösen (5x = 35)',
    standard: {
      id: 'ab_m_l4_eq_std',
      variant: 'standard',
      storyContext: 'Fünf identische Packungen Sammelkarten kosten zusammen 35 Euro.',
      text: 'Wenn jede Packung x Euro kostet und 5 Packungen zusammen 35 Euro kosten: Wie viel Euro kostet eine einzelne Packung?',
      type: 'input',
      correctAnswer: '7',
      timeLimit: 50,
    },
    direct: {
      id: 'ab_m_l4_eq_dir',
      variant: 'direct',
      text: 'Löse die Gleichung nach x auf: 6x = 42',
      type: 'input',
      correctAnswer: '7',
      timeLimit: 35,
    },
  },

  // Math L4 - Dreisatz proportional
  {
    pairId: 'ab_math_l4_ruleofthree',
    topic: 'Dreisatz',
    subject: 'math',
    level: 4,
    conceptDescription: 'Proportionaler Dreisatz',
    standard: {
      id: 'ab_m_l4_ruleofthree_std',
      variant: 'standard',
      storyContext: 'Für die Schulklasse werden Arbeitshefte bestellt.',
      text: '3 Arbeitshefte kosten zusammen 6 Euro. Wie viel Euro kosten 5 dieser Arbeitshefte?',
      type: 'input',
      correctAnswer: '10',
      timeLimit: 50,
    },
    direct: {
      id: 'ab_m_l4_ruleofthree_dir',
      variant: 'direct',
      text: '2 Hefte kosten 4 €. Wie viel kosten 6 Hefte (in €)?',
      type: 'input',
      correctAnswer: '12',
      timeLimit: 35,
    },
  },

  // English L4 - Conditionals Type 1
  {
    pairId: 'ab_eng_l4_cond1',
    topic: 'Conditionals',
    subject: 'english',
    level: 4,
    conceptDescription: 'Conditional Clause Type 1 (If + Present, will + Verb)',
    standard: {
      id: 'ab_e_l4_cond1_std',
      variant: 'standard',
      storyContext: 'Zwei Schüler planen einen Ausflug am Wochenende.',
      text: 'Wähle die passende Verbform für den Conditional-Satz Typ 1: "If it rains tomorrow, we ___ at home."',
      type: 'multiple-choice',
      options: ['will stay', 'stay', 'stayed'],
      correctAnswer: 'will stay',
      timeLimit: 45,
    },
    direct: {
      id: 'ab_e_l4_cond1_dir',
      variant: 'direct',
      text: 'If she comes, I ___ happy.',
      type: 'multiple-choice',
      options: ['will be', 'am', 'was'],
      correctAnswer: 'will be',
      timeLimit: 30,
    },
  },

  // English L4 - Relativsätze (who / which)
  {
    pairId: 'ab_eng_l4_rel',
    topic: 'Grammatik',
    subject: 'english',
    level: 4,
    conceptDescription: 'Relativpronomen who / which',
    standard: {
      id: 'ab_e_l4_rel_std',
      variant: 'standard',
      storyContext: 'Lukas beschreibt seinen neuen Mitschüler.',
      text: 'Welches Relativpronomen bezieht sich auf Personen: "This is the boy ___ plays football with me."?',
      type: 'multiple-choice',
      options: ['who', 'which', 'where'],
      correctAnswer: 'who',
      timeLimit: 45,
    },
    direct: {
      id: 'ab_e_l4_rel_dir',
      variant: 'direct',
      text: 'The book ___ I read was exciting.',
      type: 'multiple-choice',
      options: ['which', 'who', 'where'],
      correctAnswer: 'which',
      timeLimit: 30,
    },
  },

  // ==========================================
  // LEVEL 5: Oberstufe 1 (Klasse 9–10)
  // ==========================================

  // Math L5 - Dreiecksfläche
  {
    pairId: 'ab_math_l5_area',
    topic: 'Flächenberechnung',
    subject: 'math',
    level: 5,
    conceptDescription: 'Dreiecksfläche berechnen (g * h / 2)',
    standard: {
      id: 'ab_m_l5_area_std',
      variant: 'standard',
      storyContext: 'Ein Segelboot erhält ein neues dreieckiges Segel.',
      text: 'Das Segel hat eine Grundkante von 10 Metern und eine Höhe von 6 Metern. Wie groß ist die Fläche des Segels in Quadratmetern?',
      type: 'input',
      correctAnswer: '30',
      timeLimit: 50,
    },
    direct: {
      id: 'ab_m_l5_area_dir',
      variant: 'direct',
      text: 'Fläche eines Dreiecks mit g = 8 cm und h = 5 cm (in cm²):',
      type: 'input',
      correctAnswer: '20',
      timeLimit: 35,
    },
  },

  // Math L5 - Negative Zahlen Addition
  {
    pairId: 'ab_math_l5_neg',
    topic: 'Negative Zahlen',
    subject: 'math',
    level: 5,
    conceptDescription: 'Rechnen mit negativen Zahlen',
    standard: {
      id: 'ab_m_l5_neg_std',
      variant: 'standard',
      storyContext: 'Eine Bergstation misst Temperaturveränderungen.',
      text: 'In der Nacht sinkt das Thermometer auf minus 12 Grad Celsius (-12 °C). Bis zum Mittag erwärmt sich die Luft um 7 Grad. Welche Temperatur in °C wird gemessen?',
      type: 'input',
      correctAnswer: '-5',
      timeLimit: 50,
    },
    direct: {
      id: 'ab_m_l5_neg_dir',
      variant: 'direct',
      text: 'Berechne: (-15) + 6 = ?',
      type: 'input',
      correctAnswer: '-9',
      timeLimit: 30,
    },
  },

  // Math L5 - Zweistufige lineare Gleichung
  {
    pairId: 'ab_math_l5_eq2',
    topic: 'Gleichungen',
    subject: 'math',
    level: 5,
    conceptDescription: 'Gleichung lösen: ax + b = c',
    standard: {
      id: 'ab_m_l5_eq2_std',
      variant: 'standard',
      storyContext: 'Ein Taxi-Unternehmen berechnet 4 Euro Grundgebühr plus 3 Euro pro gefahrenem Kilometer x.',
      text: 'Herr Meyer bezahlt für seine Taxifahrt insgesamt 19 Euro (3x + 4 = 19). Wie viele Kilometer x ist er gefahren?',
      type: 'input',
      correctAnswer: '5',
      timeLimit: 55,
    },
    direct: {
      id: 'ab_m_l5_eq2_dir',
      variant: 'direct',
      text: 'Löse nach x auf: 4x + 2 = 18',
      type: 'input',
      correctAnswer: '4',
      timeLimit: 35,
    },
  },

  // English L5 - Passiv
  {
    pairId: 'ab_eng_l5_pass',
    topic: 'Passiv',
    subject: 'english',
    level: 5,
    conceptDescription: 'Passiv im Simple Present',
    standard: {
      id: 'ab_e_l5_pass_std',
      variant: 'standard',
      storyContext: 'Ein Hotelmanager erklärt den Tagesablauf des Personals.',
      text: 'Welches Verb vervollständigt den Passivsatz: "The hotel room ___ every day by our staff."?',
      type: 'multiple-choice',
      options: ['is cleaned', 'was cleaned', 'cleans'],
      correctAnswer: 'is cleaned',
      timeLimit: 45,
    },
    direct: {
      id: 'ab_e_l5_pass_dir',
      variant: 'direct',
      text: 'The cars ___ (wash) every Saturday.',
      type: 'multiple-choice',
      options: ['are washed', 'is washed', 'was washed'],
      correctAnswer: 'are washed',
      timeLimit: 30,
    },
  },

  // English L5 - Conditionals Type 2
  {
    pairId: 'ab_eng_l5_cond2',
    topic: 'Conditionals',
    subject: 'english',
    level: 5,
    conceptDescription: 'Conditional Clause Type 2 (If + Simple Past, would + Verb)',
    standard: {
      id: 'ab_e_l5_cond2_std',
      variant: 'standard',
      storyContext: 'Zwei Freunde sprechen über hypothetische Wünsche.',
      text: 'Wähle die passende Verbform im Conditional Satz Typ 2: "If I had enough time, I ___ you."',
      type: 'multiple-choice',
      options: ['would help', 'will help', 'helped'],
      correctAnswer: 'would help',
      timeLimit: 45,
    },
    direct: {
      id: 'ab_e_l5_cond2_dir',
      variant: 'direct',
      text: 'If I knew the answer, I ___ it.',
      type: 'multiple-choice',
      options: ['would tell', 'will tell', 'told'],
      correctAnswer: 'would tell',
      timeLimit: 30,
    },
  },

  // ==========================================
  // LEVEL 6: Fortgeschritten (Klasse 10+)
  // ==========================================

  // Math L6 - Potenzen
  {
    pairId: 'ab_math_l6_pow',
    topic: 'Potenzen',
    subject: 'math',
    level: 6,
    conceptDescription: 'Potenzrechnung',
    standard: {
      id: 'ab_m_l6_pow_std',
      variant: 'standard',
      storyContext: 'In einem Biologie-Experiment verdoppelt sich eine Bakterienkultur in jeder Stunde.',
      text: 'Zu Beginn gibt es 1 Bakterium. Nach 4 Stunden hat sich die Anzahl 4-mal verdoppelt (2 hoch 4 = 2^4). Wie viele Bakterien sind es?',
      type: 'input',
      correctAnswer: '16',
      timeLimit: 45,
    },
    direct: {
      id: 'ab_m_l6_pow_dir',
      variant: 'direct',
      text: 'Berechne: 3^3 = ?',
      type: 'input',
      correctAnswer: '27',
      timeLimit: 30,
    },
  },

  // Math L6 - Satz des Pythagoras
  {
    pairId: 'ab_math_l6_pyth',
    topic: 'Geometrie',
    subject: 'math',
    level: 6,
    conceptDescription: 'Satz des Pythagoras (a^2 + b^2 = c^2)',
    standard: {
      id: 'ab_m_l6_pyth_std',
      variant: 'standard',
      storyContext: 'Ein Handwerker lehnt eine Leiter an eine Hauswand.',
      text: 'Die Leiter steht 3 Meter von der Wand entfernt und reicht 4 Meter hoch (rechtwinkliges Dreieck: 3^2 + 4^2 = c^2). Wie lang in Metern ist die Leiter c?',
      type: 'input',
      correctAnswer: '5',
      timeLimit: 55,
    },
    direct: {
      id: 'ab_m_l6_pyth_dir',
      variant: 'direct',
      text: 'Berechne die Hypotenuse c mit Katheten a = 6 cm und b = 8 cm (in cm):',
      type: 'input',
      correctAnswer: '10',
      timeLimit: 35,
    },
  },

  // English L6 - Conditionals Type 3
  {
    pairId: 'ab_eng_l6_cond3',
    topic: 'Conditionals',
    subject: 'english',
    level: 6,
    conceptDescription: 'Conditional Clause Type 3 (If + Past Perfect, would have + 3. Form)',
    standard: {
      id: 'ab_e_l6_cond3_std',
      variant: 'standard',
      storyContext: 'David blickt auf die vergangene Klassenarbeit zurück.',
      text: 'Welche Verbform passt im Conditional Satz Typ 3: "If I had studied harder, I ___ passed the exam."?',
      type: 'multiple-choice',
      options: ['would have', 'will have', 'had'],
      correctAnswer: 'would have',
      timeLimit: 45,
    },
    direct: {
      id: 'ab_e_l6_cond3_dir',
      variant: 'direct',
      text: 'If we had left earlier, we ___ arrived on time.',
      type: 'multiple-choice',
      options: ['would have', 'will have', 'had'],
      correctAnswer: 'would have',
      timeLimit: 30,
    },
  },
];

/**
 * Storage helpers for A/B Test Sessions
 */
const AB_STORAGE_KEY = 'nachhilfe_ab_test_sessions';

export function getSavedAbTestSessions(): AbTestSessionRecord[] {
  try {
    const raw = localStorage.getItem(AB_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAbTestSession(record: AbTestSessionRecord): void {
  try {
    const list = getSavedAbTestSessions();
    list.unshift(record);
    // Keep last 30
    localStorage.setItem(AB_STORAGE_KEY, JSON.stringify(list.slice(0, 30)));
  } catch (err) {
    console.error('Failed to save A/B test session:', err);
  }
}
