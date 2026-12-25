// All cards of the game. Edit this file to change, remove or add cards.
// The card texts are in German because the players read them.
//
// text:   shown after the player's name. {B} becomes a second, random player.
// sips:   the price for buying your way out.
// Optional:
//   both: true      both players drink (cards with {B})
//   rule: "..."     short name of a rule that lasts until the reset card
//   ruleFor: "all"  the rule applies to the whole group
//   ruleFor: "partner"  the app asks for a player who always drinks along
//   ask: "drank"    the app asks afterwards who drank
//   give: 3         this many sips are handed out afterwards
//   when: "reset" / "midnight"  not drawn at random, appears at the right moment
const CARDS = [
  // Questions
  { id: "Q1", kind: "question", sips: 2, text: "was war dein peinlichster Moment dieses Jahr?" },
  { id: "Q2", kind: "question", sips: 2, text: "welchen Neujahrsvorsatz hast du als Erstes gebrochen?" },
  { id: "Q3", kind: "question", sips: 2, text: "wer hier würde in einem Zombiefilm als Erstes sterben, und warum?" },
  { id: "Q4", kind: "question", sips: 2, text: "was ist das schlimmste Geschenk, das du je bekommen hast?" },
  { id: "Q5", kind: "question", sips: 2, text: "was war dein unnötigster Kauf dieses Jahr?" },
  { id: "Q6", kind: "question", sips: 2, text: "was war deine letzte Lüge?" },
  { id: "Q7", kind: "question", sips: 2, text: "wen hier würdest du nachts um drei anrufen?" },
  { id: "Q8", kind: "question", sips: 2, text: "was hast du als Kind viel zu lange geglaubt?" },
  { id: "Q9", kind: "question", sips: 2, text: "was ist deine unbeliebteste Meinung?" },
  { id: "Q10", kind: "question", sips: 2, text: "wer hier hat sich dieses Jahr am meisten verändert, und wie?" },
  { id: "Q11", kind: "question", sips: 3, text: "lies die letzte Nachricht vor, die du verschickt hast." },
  { id: "Q12", kind: "question", sips: 3, text: "was ist das Seltsamste, das du diesen Monat gegoogelt hast?" },
  { id: "Q13", kind: "question", sips: 3, text: "was war dein schlimmstes Date?" },
  { id: "Q14", kind: "question", sips: 2, text: "wer war dein erster Schwarm?" },
  { id: "Q15", kind: "question", sips: 3, text: "was weiß hier noch niemand über dich?" },

  // Tasks
  { id: "T1", kind: "task", sips: 2, text: "mach 5 Liegestütze." },
  { id: "T2", kind: "task", sips: 3, text: "steh auf einem Bein, bis du wieder dran bist." },
  { id: "T3", kind: "task", sips: 2, text: "mach jemanden aus der Runde nach, bis die anderen es erraten." },
  { id: "T4", kind: "task", sips: 2, text: "sag das Alphabet rückwärts auf, von M bis A." },
  { id: "T5", kind: "task", sips: 3, text: "sing den Refrain eines Liedes, das die Gruppe aussucht." },
  { id: "T7", kind: "task", sips: 2, text: "halte 20 Sekunden lang eine Neujahrsansprache wie im Fernsehen." },
  { id: "T8", kind: "task", sips: 2, text: "halte 30 Sekunden lang eine Plank." },
  { id: "T9", kind: "task", sips: 2, text: "bring {B} in 30 Sekunden zum Lachen, ohne Berührung." },
  { id: "T10", kind: "task", sips: 3, text: "tanz 20 Sekunden ohne Musik." },
  { id: "T11", kind: "task", sips: 2, text: "nenn in 20 Sekunden 7 Länder mit S." },
  { id: "T12", kind: "task", sips: 2, text: "mach allen im Raum ein Kompliment." },
  { id: "T13", kind: "task", sips: 2, text: "spiel eine Silvesterrakete nach, mit Ton und Bewegung." },
  { id: "T14", kind: "task", sips: 3, rule: "Frisur bleibt", text: "lass dir von der Gruppe eine Frisur machen. Sie bleibt bis zur Reset-Karte." },
  { id: "T15", kind: "task", sips: 3, text: "sing jemandem aus deinen Kontakten „Frohes neues Jahr“ als Sprachnachricht." },
  { id: "T16", kind: "task", sips: 2, text: "nenn in 20 Sekunden 7 Länder mit A." },
  { id: "T17", kind: "task", sips: 2, text: "nenn in 20 Sekunden 7 Länder mit K." },
  { id: "T18", kind: "task", sips: 2, text: "nenn in 20 Sekunden 7 Länder mit M." },

  // Rules that last until the reset card
  { id: "R1", kind: "rule", sips: 3, rule: "dritte Person", text: "bis zur Reset-Karte: Sprich von dir nur in der dritten Person." },
  { id: "R2", kind: "rule", sips: 3, rule: "alle siezen", text: "bis zur Reset-Karte: Sieze alle." },
  { id: "R3", kind: "rule", sips: 3, rule: "keine Verben", text: "bis zur Reset-Karte: Benutze keine Verben." },
  { id: "R4", kind: "rule", sips: 3, rule: "keine Namen", text: "bis zur Reset-Karte: Sag keine Namen." },
  { id: "R5", kind: "rule", sips: 3, rule: "kein Ja, kein Nein", text: "bis zur Reset-Karte: Sag weder „Ja“ noch „Nein“." },
  { id: "R6", kind: "rule", sips: 3, rule: "schwächere Hand", text: "bis zur Reset-Karte: Trink nur mit deiner schwächeren Hand." },
  { id: "R7", kind: "rule", sips: 3, rule: "„mein Kapitän“", text: "bis zur Reset-Karte: Beende jeden Satz mit „mein Kapitän“." },
  { id: "R8", kind: "rule", sips: 3, rule: "Gegenfragen", text: "bis zur Reset-Karte: Beantworte jede Frage mit einer Gegenfrage." },
  { id: "R9", kind: "rule", sips: 3, rule: "flüstern", text: "bis zur Reset-Karte: Flüstere alles, was du sagst." },
  { id: "R10", kind: "rule", sips: 3, rule: "klatschen", text: "bis zur Reset-Karte: Klatsche jedes Mal, wenn jemand trinkt." },

  // Dares
  { id: "D1", kind: "dare", sips: 5, text: "zieh ein Kleidungsstück aus. Socken zählen auch." },
  { id: "D2", kind: "dare", sips: 5, both: true, text: "küss {B}." },
  { id: "D3", kind: "dare", sips: 3, both: true, text: "gib {B} einen Kuss auf die Wange." },
  { id: "D4", kind: "dare", sips: 5, both: true, text: "tausch ein Kleidungsstück mit {B}." },
  { id: "D5", kind: "dare", sips: 3, both: true, text: "flüstere {B} deinen besten Anmachspruch ins Ohr." },
  { id: "D6", kind: "dare", sips: 2, both: true, text: "schau {B} 30 Sekunden in die Augen, ohne zu lachen." },
  { id: "D7", kind: "dare", sips: 3, both: true, text: "küss {B} auf die Stirn." },
  { id: "D13", kind: "dare", sips: 2, both: true, text: "massier {B} 30 Sekunden die Schultern." },
  { id: "D14", kind: "dare", sips: 2, both: true, text: "halte Händchen mit {B}, bis du wieder dran bist." },
  { id: "D15", kind: "dare", sips: 2, both: true, text: "gib {B} einen Handkuss wie am Königshof." },
  { id: "D17", kind: "dare", sips: 3, both: true, text: "flüstere {B} ein Geheimnis ins Ohr, das hier sonst niemand kennt." },
  { id: "D18", kind: "dare", sips: 3, both: true, text: "verrate, was du an {B} am attraktivsten findest." },
  { id: "D19", kind: "dare", sips: 2, both: true, text: "füttere {B} mit einem Snack. {B} hat dabei die Augen zu." },
  { id: "D20", kind: "dare", sips: 2, both: true, text: "mach {B} einen Heiratsantrag, auf Knien." },
  { id: "D21", kind: "dare", sips: 2, both: true, text: "umarme {B} 20 Sekunden lang." },

  // Duels
  { id: "U1", kind: "duel", sips: 2, both: true, ask: "drank", text: "spiel Schere, Stein, Papier gegen {B}. Wer zuerst zwei Runden gewinnt, siegt." },
  { id: "U2", kind: "duel", sips: 2, both: true, ask: "drank", text: "starr {B} an. Wer zuerst blinzelt, verliert." },
  { id: "U3", kind: "duel", sips: 3, both: true, ask: "drank", text: "mach Armdrücken gegen {B}." },
  { id: "U4", kind: "duel", sips: 2, both: true, ask: "drank", text: "nenn abwechselnd mit {B} Biermarken, bis jemandem nichts mehr einfällt." },
  { id: "U5", kind: "duel", sips: 2, both: true, ask: "drank", text: "sing gleichzeitig mit {B} einen Ton. Wer länger durchhält, gewinnt." },

  // Group cards
  { id: "G1", kind: "group", sips: 1, ask: "drank", text: "sag einen Satz mit „Ich hab noch nie ...“. Alle, die es schon getan haben, trinken." },
  { id: "G2", kind: "group", sips: 2, ask: "drank", text: "nenn eine Kategorie. Reihum nennt jeder etwas Passendes. Wer nichts mehr weiß, trinkt." },
  { id: "G3", kind: "group", sips: 2, ask: "drank", text: "zähl bis drei. Alle zeigen auf die Person, die Mitternacht am ehesten verschläft. Sie trinkt." },
  { id: "G4", kind: "group", sips: 2, ask: "drank", text: "sag ein Wort. Reihum wird gereimt. Wem nichts einfällt, der trinkt." },
  { id: "G5", kind: "group", sips: 2, ask: "drank", text: "zähl bis drei. Alle berühren den Boden. Wer zuletzt unten ist, trinkt." },
  { id: "G6", kind: "group", sips: 1, ask: "drank", text: "erzähl zwei Wahrheiten und eine Lüge. Wer falsch tippt, trinkt." },
  { id: "G7", kind: "group", sips: 2, rule: "trinkt immer mit", ruleFor: "partner", text: "such dir jemanden zum Mittrinken aus. Bis zur Reset-Karte trinkt diese Person immer mit dir." },
  { id: "G8", kind: "group", sips: 2, rule: "erfundene Regel", ruleFor: "all", text: "erfinde eine Regel für alle. Sie gilt bis zur Reset-Karte." },

  // Special cards
  { id: "S1", kind: "special", sips: 2, when: "reset", title: "Reset!", text: "alle Regeln sind vorbei. Sprich einen Toast aus." },
  { id: "S2", kind: "special", sips: 2, text: "trink ein Glas Wasser." },
  { id: "S3", kind: "special", sips: 1, give: 3, text: "verteil 3 Schlucke an andere." },
  { id: "S4", kind: "special", sips: 2, when: "midnight", title: "Mitternacht!", text: "umarme alle hier." },
];
