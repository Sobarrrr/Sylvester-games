"use strict";

const SAVE_KEY = "schluckspiel.v1"; // old name, kept so that saved games still load
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 20;
const CARDS_PER_DARE = 7; // one dare for this many other cards, spread out evenly
const KIND_LABEL = {
  question: "Frage", task: "Aufgabe", rule: "Regel", dare: "Mutprobe",
  duel: "Duell", group: "Alle zusammen", special: "Besondere Karte",
};
const AWARDS = [
  { title: "Der Schwamm", hint: "meiste Schlucke", value: p => p.sips },
  { title: "Die Maschine", hint: "meiste Aufgaben", value: p => p.tasks },
  { title: "Das offene Buch", hint: "meiste Antworten", value: p => p.questions },
  { title: "Die Wildkatze", hint: "meiste Mutproben", value: p => p.dares },
  { title: "Der Chaosfaktor", hint: "meiste Patzer", value: p => p.slips },
  { title: "Das Angsthäschen", hint: "am öftesten freigetrunken", value: p => p.bought },
];

const cardById = new Map(CARDS.map(c => [c.id, c]));
const sipWord = n => `${n} ${n === 1 ? "Schluck" : "Schlucke"}`;
const randomInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const other = i => game.players.map((_, k) => k).filter(k => k !== i);

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- State ----------
// setup: input before the start. game: the running game. history: snapshots for undo.
let setup = { screen: "start", count: 8, names: [], dares: true };
let game = null;
let history = [];

function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ setup, game, history }));
  } catch { /* The game still works without storage. */ }
}

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!data) return;
    // A save from an older version may contain cards that were removed since.
    const cardsExist = [data.game, ...data.history.map(h => JSON.parse(h))].every(g => !g ||
      [g.card?.id, ...g.deck, ...g.rules.map(r => r.id)].every(id => !id || cardById.has(id)));
    setup = data.setup;
    if (cardsExist) { game = data.game; history = data.history; }
  } catch { /* Broken save: start fresh. */ }
}

// Every action goes through here: remember the old state, change, save, render.
function act(change) {
  history.push(JSON.stringify(game));
  if (history.length > 30) history.shift();
  change();
  save();
  render();
}

// Only switches the screen, so there is nothing to undo.
function show(screen) {
  game.screen = screen;
  save();
  render();
}

function undo() {
  if (!history.length) return;
  game = JSON.parse(history.pop());
  save();
  render();
}

// ---------- Game rules ----------
function newDeck() {
  const cards = shuffle(CARDS.filter(c => !c.when && c.kind !== "dare"
    && (setup.count > 2 || !c.text.includes("{C}"))));
  // Avoid two cards of the same kind in a row where possible.
  const deck = [];
  while (cards.length) {
    const last = deck.length ? cardById.get(deck[deck.length - 1]).kind : null;
    const k = cards.findIndex(c => c.kind !== last);
    deck.push(cards.splice(Math.max(k, 0), 1)[0].id);
  }
  if (!setup.dares) return deck;
  // One dare per section of the deck, never near its edges, so dares stay well apart.
  const dares = shuffle(CARDS.filter(c => c.kind === "dare"))
    .slice(0, Math.max(1, Math.round(deck.length / CARDS_PER_DARE)));
  const section = deck.length / dares.length;
  for (let i = dares.length - 1; i >= 0; i--) {
    const offset = randomInt(2, Math.max(2, Math.floor(section) - 2));
    deck.splice(Math.floor(i * section) + offset, 0, dares[i].id);
  }
  return deck;
}

function startGame() {
  game = {
    players: setup.names.map(name => ({
      name, sips: 0, tasks: 0, questions: 0, dares: 0, slips: 0, bought: 0, picked: 0,
    })),
    deck: newDeck(), queue: [], rules: [], resetIn: null, lastResetSingle: false,
    midnightDone: new Date().getHours() < 12, // the card only appears if the game started before midnight
    card: null, screen: "card", picks: [], finished: false,
  };
  history = [];
  nextCard();
  save();
  render();
}

// Takes the next player from the queue, or the next one that matches the filter.
// Returns undefined if nobody left in this round matches.
function nextPlayer(matches = () => true) {
  const last = game.card?.a;
  if (!game.queue.length) {
    game.queue = shuffle(game.players.map((_, i) => i));
    if (game.queue[0] === last) game.queue.push(game.queue.shift());
  }
  const k = game.queue.findIndex(matches);
  return k < 0 ? undefined : game.queue.splice(k, 1)[0];
}

// A second or third player: whoever was picked least so far, random on a tie.
function pickPartner(a, taken = null) {
  const people = shuffle(other(a)).filter(i => i !== taken);
  const least = Math.min(...people.map(i => game.players[i].picked));
  const b = people.find(i => game.players[i].picked === least);
  game.players[b].picked++;
  return b;
}

// Players with a rule of their own. A rule for the whole group belongs to nobody.
const ruleOwners = () => [...new Set(game.rules.filter(r => cardById.get(r.id).ruleFor !== "all").map(r => r.a))];

// Half of the resets free only one person. The next reset after that frees everyone,
// so no rule can last forever.
function pickReset() {
  const owners = ruleOwners();
  const cards = frees => CARDS.filter(c => c.when === "reset" && c.frees === frees);
  let options = cards("all");
  if (!game.lastResetSingle && owners.length && Math.random() < 0.5) {
    // Choosing a person only makes sense if there is a choice.
    const single = owners.length > 1 ? [...cards("self"), ...cards("pick")] : cards("self");
    const ownerIsUp = !game.queue.length || game.queue.some(i => owners.includes(i));
    options = ownerIsUp ? single : single.filter(c => c.frees === "pick");
    if (!options.length) options = cards("all");
  }
  return shuffle(options)[0]?.id;
}

function endRules(isEnded, single) {
  game.rules = game.rules.filter(r => !isEnded(r));
  game.lastResetSingle = single && game.rules.length > 0;
  game.resetIn = game.rules.length ? randomInt(4, 7) : null;
}
// Rules from other card kinds (such as an invented group rule) cost 1 sip per slip.
const slipSips = r => (cardById.get(r.id).kind === "rule" ? cardById.get(r.id).sips : 1);
const freePerson = i => endRules(r => r.a === i && cardById.get(r.id).ruleFor !== "all", true);

function nextCard() {
  game.screen = "card";
  game.picks = [];
  if (game.resetIn !== null) game.resetIn--;

  let id;
  if (!game.midnightDone && new Date().getHours() < 12) {
    game.midnightDone = true;
    id = CARDS.find(c => c.when === "midnight")?.id;
  }
  if (!id && game.resetIn !== null && game.resetIn <= 0) {
    id = pickReset();
  }
  if (!id) id = game.deck.shift();
  if (!id) { game.screen = "score"; game.finished = true; return; }

  const card = cardById.get(id);
  const owners = ruleOwners();
  const a = nextPlayer(card.frees === "self" ? i => owners.includes(i) : undefined);
  const b = card.text.includes("{B}") ? pickPartner(a) : null;
  const c = card.text.includes("{C}") ? pickPartner(a, b) : null;
  game.card = { id, a, b, c };
  if (card.frees === "all") endRules(() => true, false);
  if (card.frees === "self") freePerson(a);
  if (card.frees === "pick") endRules(() => false, true); // the person is chosen afterwards
}

// Adds sips. A drinking partner drinks along.
function drink(entries) {
  const total = new Map();
  const add = (i, n) => total.set(i, (total.get(i) || 0) + n);
  for (const [i, n] of entries) {
    add(i, n);
    for (const r of game.rules) if (r.partner !== undefined && r.a === i) add(r.partner, n);
  }
  for (const [i, n] of total) game.players[i].sips += n;
  if (total.size) toast([...total].map(([i, n]) => `${game.players[i].name} +${n}`).join(", "));
}

function addRule(card, a, extra = {}) {
  game.rules.push({ id: card.id, a, ...extra });
  // A new rule lasts at least a few cards, even if a reset was about to come.
  game.resetIn = game.resetIn === null ? randomInt(8, 12) : Math.max(game.resetIn, 4);
}

function done() {
  const card = cardById.get(game.card.id);
  const player = game.players[game.card.a];
  if (card.kind === "question") player.questions++;
  else if (card.kind === "dare") player.dares++;
  else if (card.kind !== "rule") player.tasks++; // rules are mandatory, so they earn nothing

  if (card.ask || card.give || card.ruleFor === "partner" || card.frees === "pick") {
    game.screen = "people";
    game.picks = game.players.map(() => 0);
    return;
  }
  if (card.rule) addRule(card, game.card.a, game.card.b === null ? {} : { b: game.card.b });
  nextCard();
}

function buyOut() {
  const card = cardById.get(game.card.id);
  const { a, b } = game.card;
  game.players[a].bought++;
  drink([a, ...(card.both ? [b] : [])].map(i => [i, card.sips]));
  nextCard();
}

function finishPeople() {
  const card = cardById.get(game.card.id);
  if (card.ruleFor === "partner") {
    addRule(card, game.card.a, { partner: game.picks.indexOf(1) });
  } else if (card.frees === "pick") {
    freePerson(game.picks.indexOf(1));
  } else {
    drink(game.picks.map((n, i) => [i, card.give ? n : n * card.sips]).filter(([, n]) => n));
  }
  nextCard();
}

function slip(i, sips) {
  game.players[i].slips++;
  drink([[i, sips]]);
}

// ---------- Screens ----------
const app = document.getElementById("app");

// Small element builder: el("button", { class: "main", onclick: f }, "Text")
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else if (value === true) node.setAttribute(key, "");
    else if (value !== false && value != null) node.setAttribute(key, value);
  }
  node.append(...children.flat().filter(c => c != null));
  return node;
}
const button = (label, onclick, cls = "", props = {}) =>
  el("button", { type: "button", class: cls, onclick, ...props }, label);

let toastTimer;
function toast(text) {
  const box = document.getElementById("toast");
  box.textContent = text;
  box.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove("show"), 1800);
}

let shown = "";
function render() {
  const name = game ? game.screen : setup.screen;
  const screens = {
    start: startScreen, names: namesScreen, card: cardScreen,
    people: peopleScreen, rules: rulesScreen, score: scoreScreen,
  };
  app.replaceChildren(...screens[name]());
  if (shown !== name) window.scrollTo(0, 0);
  shown = name;
}

function startScreen() {
  const change = d => {
    setup.count = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, setup.count + d));
    save();
    render();
  };
  return [
    el("h1", {}, "Picolo"),
    el("div", { class: "grow center" },
      el("h2", { style: "text-align:center" }, "Wie viele spielen mit?"),
      el("div", { class: "count" },
        button("−", () => change(-1), "", { "aria-label": "Weniger", disabled: setup.count <= MIN_PLAYERS }),
        el("output", {}, String(setup.count)),
        button("+", () => change(1), "", { "aria-label": "Mehr", disabled: setup.count >= MAX_PLAYERS }))),
    el("button", {
      type: "button", class: "switch", role: "switch", "aria-checked": String(setup.dares),
      onclick: () => { setup.dares = !setup.dares; save(); render(); },
    }, el("span", {}, "Mutproben"), el("b", {}, setup.dares ? "an" : "aus")),
    button("Weiter", () => { setup.screen = "names"; save(); render(); }, "main"),
  ];
}

function namesScreen() {
  const error = el("p", { class: "error", role: "alert" });
  const inputs = Array.from({ length: setup.count }, (_, i) => {
    const input = el("input", {
      id: `name-${i}`, placeholder: `Name ${i + 1}`, "aria-label": `Name ${i + 1}`,
      maxlength: 20, autocomplete: "off", autocapitalize: "words", spellcheck: "false",
      enterkeyhint: i < setup.count - 1 ? "next" : "done",
      oninput: () => { setup.names[i] = input.value; input.classList.remove("bad"); error.textContent = ""; save(); },
      onkeydown: e => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        if (inputs[i + 1]) inputs[i + 1].focus(); else input.blur();
      },
    });
    input.value = setup.names[i] || "";
    return input;
  });
  const start = () => {
    const names = inputs.map(i => i.value.trim());
    const bad = names.map((n, i) => !n || names.findIndex(m => m.toLowerCase() === n.toLowerCase()) !== i);
    inputs.forEach((input, i) => input.classList.toggle("bad", bad[i]));
    if (bad.includes(true)) {
      error.textContent = names.includes("") ? "Da fehlt noch ein Name." : "Zwei Namen sind gleich.";
      inputs[bad.indexOf(true)].focus();
      return;
    }
    setup.names = names;
    startGame();
  };
  return [
    el("h1", {}, "Wer spielt mit?"),
    el("div", { class: "names" }, inputs),
    el("div", { class: "grow" }, error),
    button("Spiel starten", start, "main"),
    button("Zurück", () => { setup.screen = "start"; save(); render(); }, "link"),
  ];
}

function ruleText(r) {
  const card = cardById.get(r.id);
  if (r.partner !== undefined) return `${game.players[r.partner].name} trinkt mit ${game.players[r.a].name}`;
  if (card.ruleFor === "all") return `Alle: Regel von ${game.players[r.a].name}`;
  return `${game.players[r.a].name}: ${ruleName(r)}`;
}
// {B} is the second player of the rule, if it has one.
function ruleName(r) {
  return cardById.get(r.id).rule.replaceAll("{B}", () => game.players[r.b].name);
}

// Puts the names into the card text.
function cardText({ id, b, c }) {
  return cardById.get(id).text
    .replaceAll("{B}", () => game.players[b].name)
    .replaceAll("{C}", () => game.players[c].name);
}

function cardScreen() {
  const card = cardById.get(game.card.id);
  const { a } = game.card;
  const cost = card.ask === "named"
    ? `Wer genannt wird, trinkt ${sipWord(card.sips)}. Oder trink selbst ${sipWord(card.sips)}.`
    : card.kind === "rule" ? `Jeder Patzer kostet ${sipWord(card.sips)}.`
    : `${card.both ? "Oder trinkt beide" : "Oder trink"} ${sipWord(card.sips)}.`;
  const buttons = card.kind === "rule" ? [button("Verstanden", () => act(done), "main")] : [
    button("Geschafft", () => act(done), "main"),
    button(card.both ? `Beide ${sipWord(card.sips)}` : sipWord(card.sips), () => act(buyOut)),
  ];
  // Locked for a moment so that a double tap does not skip a card.
  buttons.forEach(x => { x.disabled = true; });
  setTimeout(() => buttons.forEach(x => { x.disabled = false; }), 400);
  return [
    game.rules.length
      ? el("button", { type: "button", class: "rules", onclick: () => show("rules") },
        el("span", {}, game.rules.map(ruleText).join(" · ")), el("b", {}, "Patzer?"))
      : null,
    el("section", { class: `card ${card.kind}`, "data-sips": card.sips },
      el("p", { class: "label" }, card.title || KIND_LABEL[card.kind]),
      el("h1", {}, `${game.players[a].name},`),
      el("p", { class: "text" }, cardText(game.card)),
      el("p", { class: "cost" }, cost)),
    el("div", { class: "choice" }, buttons),
    el("div", { class: "row" },
      button("Rückgängig", undo, "link", { disabled: !history.length }),
      button("Spiel beenden", () => act(() => { game.screen = "score"; }), "link")),
  ].filter(Boolean);
}

function peopleScreen() {
  const card = cardById.get(game.card.id);
  const { a, b, c } = game.card;
  const partner = card.ruleFor === "partner";
  const pickOne = partner || card.frees === "pick" || card.ask === "named";
  const total = game.picks.reduce((s, n) => s + n, 0);
  let title = "Wer hat getrunken?";
  let hint = `Alle antippen, die getrunken haben. Das macht je ${sipWord(card.sips)}.`;
  let people = card.kind === "duel" ? [a, b] : game.players.map((_, i) => i);
  if (card.kind === "duel") hint = `Wer hat verloren? Das macht ${sipWord(card.sips)}.`;
  if (card.give) {
    title = "Wer trinkt?";
    hint = `Noch ${sipWord(card.give - total)} zu verteilen. Mehrmals tippen geht.`;
    people = other(a);
  }
  if (partner) {
    title = "Wer trinkt mit?";
    hint = `${game.players[a].name} sucht eine Person aus.`;
    people = other(a);
  }
  if (card.ask === "named") {
    title = "Wer wurde genannt?";
    hint = `Diese Person trinkt ${sipWord(card.sips)}.`;
    people = card.text.includes("{C}") ? [b, c] : other(a);
  }
  if (card.frees === "pick") {
    title = "Wer wird befreit?";
    hint = "Alle Regeln dieser Person sind dann vorbei.";
    people = ruleOwners();
  }
  const tap = i => {
    if (pickOne) game.picks = game.picks.map((_, k) => (k === i ? 1 : 0));
    else if (card.give) { if (total < card.give) game.picks[i]++; }
    else game.picks[i] = game.picks[i] ? 0 : 1;
    save();
    render();
  };
  const ready = pickOne ? total === 1 : card.give ? total === card.give : true;
  return [
    el("h1", {}, title),
    el("p", { class: "quiet" }, hint),
    el("div", { class: "people" }, people.map(i =>
      button(card.give && game.picks[i] ? `${game.players[i].name} +${game.picks[i]}` : game.players[i].name,
        () => tap(i), "", { "aria-pressed": String(game.picks[i] > 0) }))),
    el("div", { class: "grow" }),
    button(!ready || pickOne || total ? "Nächste Karte" : "Niemand, nächste Karte",
      () => act(finishPeople), "main", { disabled: !ready }),
    button("Zurück zur Karte", undo, "link"),
  ];
}

function rulesScreen() {
  const slipped = history.length && JSON.parse(history[history.length - 1]).screen === "rules";
  const plus = (i, r, label = "") => button(`${label}+${slipSips(r)}`, () => act(() => slip(i, slipSips(r))));
  return [
    el("h1", {}, "Wer hat gepatzt?"),
    el("p", { class: "quiet" }, "Auf dem Knopf steht, wie viele Schlucke ein Patzer kostet."),
    el("div", { class: "list" }, game.rules.map(r => {
      const card = cardById.get(r.id);
      if (r.partner !== undefined) {
        return el("div", { class: "item" }, el("div", {}, `${ruleText(r)}. Das zählt die App selbst.`));
      }
      if (card.ruleFor === "all") {
        return el("div", { class: "item" }, el("div", {}, ruleText(r)),
          el("div", { class: "chips" }, game.players.map((p, i) => plus(i, r, `${p.name} `))));
      }
      return el("div", { class: "item" }, el("div", { class: "row" },
        el("div", {}, el("b", {}, game.players[r.a].name), el("br"), el("span", { class: "quiet" }, ruleName(r))),
        plus(r.a, r)));
    })),
    el("div", { class: "grow" }),
    button("Zurück zur Karte", () => show("card"), "main"),
    slipped ? button("Letzten Patzer zurücknehmen", undo, "link") : null,
  ].filter(Boolean);
}

function scoreScreen() {
  const names = list => list.map(p => p.name).join(" & ");
  const awards = AWARDS.map(a => {
    const best = Math.max(...game.players.map(a.value));
    return best > 0 && { ...a, best, winners: names(game.players.filter(p => a.value(p) === best)) };
  }).filter(Boolean);
  const least = Math.min(...game.players.map(p => p.sips));
  if (game.players.some(p => p.sips > least)) {
    awards.push({ title: "Die Fahrbereitschaft", hint: "wenigste Schlucke", best: least,
      winners: names(game.players.filter(p => p.sips === least)) });
  }
  let sure = false;
  const restart = button("Neues Spiel", () => {
    if (!sure) { sure = true; restart.textContent = "Sicher? Der Stand wird gelöscht."; return; }
    game = null;
    history = [];
    setup.screen = "start";
    save();
    render();
  }, "link");
  return [
    el("h1", {}, "Der Abend in Schlucken"),
    el("div", { class: "awards" }, awards.map(a =>
      el("div", { class: "award" }, el("span", {}, a.title), el("strong", {}, a.winners),
        el("span", { class: "quiet" }, `${a.hint}: ${a.best}`)))),
    el("table", {},
      el("thead", {}, el("tr", {}, ["", "Schlucke", "Aufg.", "Fragen", "Mut", "Patzer"].map(t => el("th", {}, t)))),
      el("tbody", {}, [...game.players].sort((x, y) => y.sips - x.sips).map(p =>
        el("tr", {}, [p.name, p.sips, p.tasks, p.questions, p.dares, p.slips].map(v => el("td", {}, String(v))))))),
    el("div", { class: "grow" }),
    button("Weiterspielen", () => act(() => {
      if (!game.deck.length) game.deck = newDeck();
      // Ended early: the same card is still open. Otherwise draw a new one.
      if (game.finished) nextCard(); else game.screen = "card";
      game.finished = false;
    }), "main"),
    restart,
  ];
}

// ---------- Start ----------
// Keep the screen on while the game is visible (not every phone supports this).
async function keepAwake() {
  try { if (document.visibilityState === "visible") await navigator.wakeLock?.request("screen"); } catch { /* not supported */ }
}
document.addEventListener("visibilitychange", keepAwake);
document.addEventListener("click", keepAwake, { once: true });

// Store a copy for playing offline. Only works over https.
if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

load();
render();
