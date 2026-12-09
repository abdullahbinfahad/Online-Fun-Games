(() => {
  "use strict";
  // [question, correct answer, wrong, wrong, wrong]
  const BANK = {
    general: ["🌍 General", [
      ["What is the capital of France?", "Paris", "London", "Berlin", "Madrid"],
      ["How many continents are there?", "7", "5", "6", "8"],
      ["How many days are in a leap year?", "366", "365", "364", "367"],
      ["What colour do you get by mixing blue and yellow?", "Green", "Purple", "Orange", "Brown"],
      ["How many sides does a hexagon have?", "6", "5", "7", "8"],
      ["Who painted the Mona Lisa?", "Leonardo da Vinci", "Pablo Picasso", "Vincent van Gogh", "Michelangelo"],
      ["What is the hardest natural substance?", "Diamond", "Gold", "Iron", "Quartz"],
      ["How many minutes are in a day?", "1,440", "1,200", "2,400", "1,140"],
      ["What is the tallest mountain above sea level?", "Mount Everest", "K2", "Kilimanjaro", "Mont Blanc"],
      ["Which language has the most native speakers?", "Mandarin Chinese", "English", "Spanish", "Hindi"],
      ["How many players does a football (soccer) team have on the field?", "11", "9", "10", "12"],
      ["Which is the largest ocean on Earth?", "Pacific Ocean", "Atlantic Ocean", "Indian Ocean", "Arctic Ocean"],
      ["Which country was the first to grant women the right to vote?", "New Zealand", "United States", "France", "United Kingdom"],
      ["What is the only letter that does not appear in any US state name?", "Q", "Z", "X", "J"],
      ["Who painted \"The Persistence of Memory\"?", "Salvador Dalí", "René Magritte", "Pablo Picasso", "Joan Miró"],
      ["In which year were the first modern Olympic Games held?", "1896", "1900", "1888", "1924"],
      ["Which country has the most natural lakes?", "Canada", "Russia", "Finland", "United States"],
      ["Who wrote 'One Hundred Years of Solitude'?", "Gabriel García Márquez", "Jorge Luis Borges", "Pablo Neruda", "Julio Cortázar"],
      ["What is the capital of Kazakhstan?", "Astana", "Almaty", "Tashkent", "Bishkek"],
      ["How many symphonies did Beethoven compose?", "9", "7", "10", "5"]]],
    science: ["🔬 Science", [
      ["What is the chemical symbol for gold?", "Au", "Ag", "Gd", "Go"],
      ["At sea level, water boils at what temperature?", "100 °C", "90 °C", "120 °C", "80 °C"],
      ["Which gas do plants absorb from the air for photosynthesis?", "Carbon dioxide", "Oxygen", "Nitrogen", "Helium"],
      ["Which part of the cell is called its powerhouse?", "Mitochondria", "Nucleus", "Ribosome", "Cell wall"],
      ["How many bones are in an adult human body?", "206", "186", "212", "250"],
      ["Which gas makes up most of Earth's atmosphere?", "Nitrogen", "Oxygen", "Carbon dioxide", "Argon"],
      ["Which element has atomic number 1?", "Hydrogen", "Helium", "Oxygen", "Carbon"],
      ["How many chambers does the human heart have?", "4", "2", "3", "6"],
      ["What is H₂O more commonly called?", "Water", "Salt", "Hydrogen peroxide", "Ammonia"],
      ["Roughly how fast does light travel in a vacuum?", "300,000 km per second", "30,000 km per second", "3,000 km per second", "3 million km per second"],
      ["What is the basic unit of all living things?", "The cell", "The atom", "The organ", "The tissue"],
      ["Which force keeps us on the ground?", "Gravity", "Magnetism", "Friction", "Electricity"],
      ["What is the SI unit of electric capacitance?", "Farad", "Ohm", "Volt", "Tesla"],
      ["Which organ in the human body produces insulin?", "Pancreas", "Liver", "Kidney", "Spleen"],
      ["Which metal is liquid at room temperature?", "Mercury", "Lead", "Iron", "Copper"],
      ["Roughly how fast does sound travel in air at 20°C?", "343 metres per second", "300 metres per second", "400 metres per second", "250 metres per second"],
      ["What is the pH of pure water at 25°C?", "7", "6", "8", "5"],
      ["Which planet has the shortest day?", "Jupiter", "Mercury", "Venus", "Mars"],
      ["What force holds the nucleus of an atom together?", "Strong nuclear force", "Gravity", "Electromagnetism", "Weak nuclear force"],
      ["How many chromosomes do humans have?", "46", "44", "48", "23"]]],
    geo: ["🗺️ Geography", [
      ["Which is the largest country by area?", "Russia", "Canada", "China", "United States"],
      ["What is the capital of Japan?", "Tokyo", "Osaka", "Kyoto", "Seoul"],
      ["What is the capital of Australia?", "Canberra", "Sydney", "Melbourne", "Perth"],
      ["What is the largest hot desert in the world?", "Sahara", "Gobi", "Kalahari", "Arabian Desert"],
      ["What is the capital of Canada?", "Ottawa", "Toronto", "Vancouver", "Montreal"],
      ["Mount Kilimanjaro is in which country?", "Tanzania", "Kenya", "Uganda", "Ethiopia"],
      ["What is the capital of Pakistan?", "Islamabad", "Karachi", "Lahore", "Peshawar"],
      ["What is the smallest country in the world?", "Vatican City", "Monaco", "San Marino", "Malta"],
      ["Which ocean lies between Africa and Australia?", "Indian Ocean", "Pacific Ocean", "Atlantic Ocean", "Southern Ocean"],
      ["What is the capital of Brazil?", "Brasília", "Rio de Janeiro", "São Paulo", "Salvador"],
      ["Egypt is on which continent?", "Africa", "Asia", "Europe", "South America"],
      ["Which country has the largest population (as of 2023)?", "India", "China", "United States", "Indonesia"],
      ["What is the capital of Mongolia?", "Ulaanbaatar", "Astana", "Bishkek", "Dushanbe"],
      ["Which African country was formerly known as Rhodesia?", "Zimbabwe", "Zambia", "Malawi", "Botswana"],
      ["What is the capital of Iceland?", "Reykjavik", "Oslo", "Helsinki", "Bergen"],
      ["Which river flows through Paris?", "Seine", "Loire", "Rhône", "Thames"],
      ["Which country has the longest coastline?", "Canada", "Russia", "Australia", "United States"],
      ["Mount Everest lies on the border of Nepal and which country?", "China", "India", "Bhutan", "Pakistan"],
      ["What is the largest island in the world?", "Greenland", "New Guinea", "Borneo", "Madagascar"],
      ["In which country is the city of Timbuktu?", "Mali", "Niger", "Chad", "Sudan"]]],
    space: ["🚀 Space", [
      ["What is the closest star to Earth?", "The Sun", "Proxima Centauri", "Sirius", "Polaris"],
      ["How many planets are in our Solar System?", "8", "9", "7", "10"],
      ["Which is the largest planet in our Solar System?", "Jupiter", "Saturn", "Neptune", "Earth"],
      ["Who was the first person to walk on the Moon?", "Neil Armstrong", "Buzz Aldrin", "Yuri Gagarin", "Michael Collins"],
      ["In which year did humans first land on the Moon?", "1969", "1959", "1972", "1965"],
      ["Which planet is known as the Red Planet?", "Mars", "Venus", "Jupiter", "Mercury"],
      ["What is the name of our galaxy?", "The Milky Way", "Andromeda", "Triangulum", "Whirlpool"],
      ["Which planet is the hottest?", "Venus", "Mercury", "Mars", "Jupiter"],
      ["Which planet is closest to the Sun?", "Mercury", "Venus", "Earth", "Mars"],
      ["A light-year is a unit of…", "Distance", "Time", "Speed", "Brightness"],
      ["Which planet is famous for its bright, wide rings?", "Saturn", "Mars", "Venus", "Mercury"],
      ["Who was the first human in space?", "Yuri Gagarin", "Neil Armstrong", "John Glenn", "Alan Shepard"],
      ["Which planet has the most moons?", "Saturn", "Jupiter", "Uranus", "Neptune"],
      ["What is the closest galaxy to the Milky Way?", "Andromeda", "Triangulum", "Whirlpool", "Sombrero"],
      ["What was the first artificial satellite?", "Sputnik 1", "Explorer 1", "Vanguard 1", "Telstar"],
      ["What was the first space station?", "Salyut 1", "Skylab", "Mir", "International Space Station"],
      ["How long does light from the Sun take to reach Earth?", "About 8 minutes", "About 8 seconds", "About 8 hours", "About 80 minutes"],
      ["What is the largest moon in the Solar System?", "Ganymede", "Titan", "Earth's Moon", "Europa"],
      ["Which telescope was launched in 1990?", "Hubble Space Telescope", "James Webb Space Telescope", "Kepler", "Chandra"],
      ["Which planet rotates on its side?", "Uranus", "Neptune", "Venus", "Saturn"]]],
    animals: ["🦁 Animals", [
      ["What is the largest mammal?", "Blue whale", "African elephant", "Giraffe", "Hippopotamus"],
      ["What is the fastest land animal?", "Cheetah", "Lion", "Horse", "Greyhound"],
      ["How many legs does a spider have?", "8", "6", "10", "12"],
      ["What is a baby kangaroo called?", "Joey", "Cub", "Kid", "Pup"],
      ["How many hearts does an octopus have?", "3", "1", "2", "8"],
      ["What is the tallest animal?", "Giraffe", "Elephant", "Ostrich", "Camel"],
      ["Which mammal can truly fly?", "Bat", "Flying squirrel", "Sugar glider", "Colugo"],
      ["What is a group of lions called?", "A pride", "A pack", "A herd", "A flock"],
      ["Which of these birds cannot fly?", "Penguin", "Eagle", "Parrot", "Owl"],
      ["What do pandas mostly eat?", "Bamboo", "Fish", "Insects", "Berries"],
      ["Which animal is known for changing colour to blend in?", "Chameleon", "Iguana", "Gecko", "Komodo dragon"],
      ["What is the largest living bird?", "Ostrich", "Emu", "Albatross", "Condor"],
      ["Which mammal lays eggs?", "Platypus", "Bat", "Dolphin", "Kangaroo"],
      ["How many eyes does a honeybee have?", "5", "2", "4", "8"],
      ["What is the largest species of shark?", "Whale shark", "Great white shark", "Tiger shark", "Hammerhead shark"],
      ["What is the fastest bird in a dive?", "Peregrine falcon", "Golden eagle", "Common swift", "Albatross"],
      ["Which bird can fly backwards?", "Hummingbird", "Kingfisher", "Woodpecker", "Owl"],
      ["Which big cat cannot roar?", "Cheetah", "Leopard", "Jaguar", "Snow leopard"],
      ["Which of these animals has blue blood?", "Octopus", "Shark", "Penguin", "Frog"],
      ["What is the heaviest land animal?", "African elephant", "Hippopotamus", "Giraffe", "White rhinoceros"]]],
    tech: ["💻 Tech", [
      ["What does CPU stand for?", "Central Processing Unit", "Computer Personal Unit", "Central Program Utility", "Core Processing Unit"],
      ["What does HTML stand for?", "HyperText Markup Language", "High Tech Modern Language", "HyperTool Multi Language", "Home Text Making Language"],
      ["Who co-founded Microsoft with Paul Allen?", "Bill Gates", "Steve Jobs", "Mark Zuckerberg", "Elon Musk"],
      ["What does \"www\" stand for?", "World Wide Web", "World Web Window", "Wide World Web", "Web World Wide"],
      ["Which digits does binary use?", "0 and 1", "1 and 2", "0 to 9", "0 to 7"],
      ["How many bits are in a byte?", "8", "4", "16", "10"],
      ["Which company makes the iPhone?", "Apple", "Samsung", "Google", "Nokia"],
      ["What does URL stand for?", "Uniform Resource Locator", "Universal Record Link", "Unified Routing Line", "User Resource Locator"],
      ["What does AI stand for?", "Artificial Intelligence", "Automatic Internet", "Advanced Interface", "Applied Information"],
      ["Which of these is a programming language?", "Python", "Cobra", "Viper", "Mamba"],
      ["What does RAM stand for?", "Random Access Memory", "Read And Modify", "Rapid Action Memory", "Run Access Mode"],
      ["Which key combination usually copies on Windows?", "Ctrl + C", "Ctrl + V", "Ctrl + X", "Ctrl + Z"],
      ["Who is considered the first computer programmer?", "Ada Lovelace", "Alan Turing", "Charles Babbage", "Grace Hopper"],
      ["In which year was the first iPhone released?", "2007", "2005", "2009", "2010"],
      ["What does \"HTTP\" stand for?", "HyperText Transfer Protocol", "HyperText Transmission Process", "High Transfer Text Protocol", "Hyperlink Transfer Protocol"],
      ["Who founded Apple together with Steve Jobs?", "Steve Wozniak", "Tim Cook", "Bill Gates", "Jeff Bezos"],
      ["What is the binary representation of 10?", "1010", "1001", "1100", "101"],
      ["What does \"SQL\" stand for?", "Structured Query Language", "Standard Query Logic", "Sequential Query Language", "System Query Language"],
      ["In computing, what does \"bit\" stand for?", "Binary digit", "Binary integer", "Byte in transit", "Basic information token"],
      ["Which of these is a version control system?", "Git", "Docker", "Linux", "Node.js"]]]
  };
  const Q_PER_ROUND = 10;
  const $ = id => document.getElementById(id);
  let cat, qs, qi, score, streak, timeLeft, maxTime, timer, locked, life, round = AK.store.get("quiz.round", 1), correct;

  AK.bar({ title: "Trivia Mastermind", stats: [["score", "💎", 0], ["streak", "🔥", 0], ["round", "🎓 Rd", round]] });
  function pickCat() {
    AK.show({ icon: "🧠", title: "Trivia Mastermind", html: `Round ${round}: ${Q_PER_ROUND} questions · ${15 - Math.min(round - 1, 7)}s each · answer fast for bonus points, keep a streak for x2!`,
      opts: `<div class="cats">${Object.entries(BANK).map(([k, v]) => `<button data-c="${k}">${v[0]}</button>`).join("")}<button data-c="mix">🎲 Mixed</button></div>`, buttons: [],
      onRender: ov => ov.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { AK.hide(); startRound(b.dataset.c); }) });
  }
  function startRound(c) {
    cat = c;
    const pool = c === "mix" ? Object.entries(BANK).flatMap(([k, v]) => v[1].map(q => [...q, v[0]])) : BANK[c][1].map(q => [...q, BANK[c][0]]);
    qs = AK.shuffle(pool.slice()).slice(0, Q_PER_ROUND);
    qi = 0; score = 0; streak = 0; correct = 0; life = { half: true, time: true, skip: true };
    maxTime = (15 - Math.min(round - 1, 7)) * 1000;
    ["l50", "lTime", "lSkip"].forEach(id => $(id).disabled = false);
    show();
  }
  function show() {
    const q = qs[qi];
    $("qnum").textContent = `Question ${qi + 1}/${qs.length}`; $("qcat").textContent = q[5];
    $("question").textContent = q[0];
    const opts = AK.shuffle([q[1], q[2], q[3], q[4]]);
    $("answers").innerHTML = opts.map((o, i) => `<button data-a="${encodeURIComponent(o)}" style="--i:${i}"><span>${"ABCD"[i]}</span>${o}</button>`).join("");
    locked = false; timeLeft = maxTime; clearInterval(timer);
    timer = setInterval(() => { timeLeft -= 100; $("timeBar").style.width = Math.max(0, timeLeft / maxTime * 100) + "%"; if (timeLeft <= 3000 && timeLeft % 1000 === 0) AK.beep(900, .03); if (timeLeft <= 0) answer(null); }, 100);
    hud();
  }
  function answer(btn) {
    if (locked) return; locked = true; clearInterval(timer);
    const q = qs[qi], right = q[1];
    [...$("answers").children].forEach(b => { b.disabled = true; if (decodeURIComponent(b.dataset.a) === right) b.classList.add("right"); });
    if (btn && decodeURIComponent(btn.dataset.a) === right) {
      streak++; correct++;
      const pts = Math.round((100 + timeLeft / maxTime * 100) * (streak >= 3 ? 2 : 1));
      score += pts; const r = btn.getBoundingClientRect(); AK.float(r.right - 60, r.top, `+${pts}${streak >= 3 ? " 🔥x2" : ""}`, "#4ade80");
      AK.beep(880, .1, "triangle");
    } else {
      if (btn) btn.classList.add("wrong");
      streak = 0; AK.beep(200, .15); AK.vibrate(50);
      if (!btn) AK.toast("⏰ Time's up!", 900);
    }
    hud(true);
    setTimeout(next, 1300);
  }
  function next() { qi++; if (qi >= qs.length) return end(); show(); }
  function end() {
    const stars = correct >= 9 ? 3 : correct >= 7 ? 2 : correct >= 5 ? 1 : 0;
    const passed = correct >= 6;
    AK.best("quiz", score);
    if (passed) { round++; AK.store.set("quiz.round", round); AK.chord(); if (stars === 3) AK.confetti(); }
    else AK.chord(false);
    AK.award(correct * 3 + (passed ? 10 : 0), "trivia");
    AK.show({ icon: correct === qs.length ? "🏆" : passed ? "🎓" : "📚", title: correct === qs.length ? "Perfect score!" : passed ? `Round passed!` : "Keep learning!", stars: passed ? stars : null,
      html: `<b>${correct}/${qs.length}</b> correct · ${score} pts · best ${AK.getBest("quiz")}<br>${passed ? `Round ${round} unlocked — less time per question!` : "Get 6 or more right to reach the next round."}`,
      buttons: [{ label: "▶ Play again", onClick: pickCat }] });
    hud();
  }
  function hud(b) { AK.set("score", score || 0, b); AK.set("streak", streak || 0, b); AK.set("round", round); }
  $("answers").addEventListener("click", e => { const b = e.target.closest("button"); if (b) answer(b); });
  document.addEventListener("keydown", e => { if (AK.isShown() || locked) return; const i = "abcd".indexOf(e.key.toLowerCase()); const i2 = "1234".indexOf(e.key); const k = i >= 0 ? i : i2; if (k >= 0 && $("answers").children[k] && !$("answers").children[k].classList.contains("gone")) answer($("answers").children[k]); });
  $("l50").onclick = () => {
    if (locked || !life.half) return; life.half = false; $("l50").disabled = true;
    const right = qs[qi][1];
    AK.shuffle([...$("answers").children].filter(b => decodeURIComponent(b.dataset.a) !== right)).slice(0, 2).forEach(b => { b.classList.add("gone"); b.disabled = true; });
    AK.beep(700, .08);
  };
  $("lTime").onclick = () => { if (locked || !life.time) return; life.time = false; $("lTime").disabled = true; timeLeft = Math.min(maxTime, timeLeft + 10000); AK.beep(700, .08); };
  $("lSkip").onclick = () => { if (locked || !life.skip) return; life.skip = false; $("lSkip").disabled = true; locked = true; clearInterval(timer); AK.beep(700, .08); next(); };
  hud(); pickCat();
})();
