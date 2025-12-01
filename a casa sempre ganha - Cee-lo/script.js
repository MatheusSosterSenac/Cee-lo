// ==== AUTENTICAÇÃO ====
function register() {
  const user = username.value.trim();
  const pass = password.value.trim();
  if (!user || !pass) return msg("Preencha todos os campos.");
  if (localStorage.getItem(user)) return msg("Usuário já existe!");
  
  localStorage.setItem(user, JSON.stringify({
    password: pass,
    coins: 50,
    baseCoins: 50, // usado pra calcular lucro
    stats: { wins: 0, losses: 0, profit: 0 }
  }));

  msg("Registrado com sucesso! Faça login.", "green");
}

function login() {
  const user = username.value.trim();
  const pass = password.value.trim();
  const data = JSON.parse(localStorage.getItem(user));
  if (!data) return msg("Usuário não encontrado.");
  if (data.password !== pass) return msg("Senha incorreta.");
  localStorage.setItem("loggedUser", user);
  loadDashboard();
}

function msg(text, color="red") {
  authMsg.style.color = color;
  authMsg.textContent = text;
}

function loadDashboard() {
  auth.style.display = "none";
  game.style.display = "none";
  dashboard.style.display = "block";

  const user = localStorage.getItem("loggedUser");
  const data = JSON.parse(localStorage.getItem(user));

  userDisplay.textContent = user;
  coins.textContent = data.coins;

  if (data.stats) {
    wins.textContent = data.stats.wins;
    losses.textContent = data.stats.losses;
    const profitValue = data.coins - (data.baseCoins || 50);
    profit.textContent = profitValue >= 0 ? `+${profitValue}` : profitValue;
  }
}

function logout() {
  localStorage.removeItem("loggedUser");
  dashboard.style.display = "none";
  game.style.display = "none";
  auth.style.display = "block";
  username.value = "";
  password.value = "";
  msg("");
}

// ==== JOGO ====
let round = 1;
let playerPoints = 0;
let housePoints = 0;
let fixedBet = null;
const scoreData = { 1: "-", 2: "-", 3: "-" };

function startGame() {
  dashboard.style.display = "none";
  game.style.display = "block";
  round = 1;
  playerPoints = 0;
  housePoints = 0;
  fixedBet = null;

  const user = localStorage.getItem("loggedUser");
  const data = JSON.parse(localStorage.getItem(user));
  gameCoins.textContent = data.coins;
  round.textContent = 1;
  finalResult.classList.add("hidden");
  roundResult.textContent = "";
  bet.disabled = false;
  rollBtn.disabled = true;
  bet.value = "";
  updateScoreboard();
}

function confirmBet() {
  const betValue = parseInt(bet.value);
  const user = localStorage.getItem("loggedUser");
  const data = JSON.parse(localStorage.getItem(user));

  if (isNaN(betValue) || betValue < 10) return alert("Aposta mínima é 10.");
  if (betValue > data.coins) return alert("Você não tem moedas suficientes.");

  if (fixedBet === null) {
    fixedBet = betValue;
    alert(`Aposta de ${fixedBet} moedas confirmada!`);
  } else if (betValue < fixedBet) {
    return alert(`Você não pode apostar menos que ${fixedBet}!`);
  } else {
    fixedBet = betValue;
    alert(`Nova aposta de ${fixedBet} confirmada!`);
  }

  bet.value = fixedBet;
  bet.disabled = true;
  rollBtn.disabled = false;
}

function rollDice() {
  const betValue = fixedBet;
  const user = localStorage.getItem("loggedUser");
  const data = JSON.parse(localStorage.getItem(user));

  animateDice("d");
  animateDice("hd");

  setTimeout(() => {
    const playerRoll = rollSet("d1","d2","d3");
    const houseRoll = rollSet("hd1","hd2","hd3");
    const playerVal = getValue(playerRoll);
    const houseVal = getValue(houseRoll);

    playerResult.textContent = playerVal.name;
    houseResult.textContent = houseVal.name;

    let result = "";
    if (playerVal.score > houseVal.score) {
      result = "Você venceu esta rodada!";
      data.coins += betValue;
      playerPoints++;
      scoreData[round] = "🧑 +1";
    } else if (playerVal.score < houseVal.score) {
      result = "A casa venceu esta rodada!";
      data.coins -= betValue;
      housePoints++;
      scoreData[round] = "🏠 +1";
    } else {
      result = "Empate!";
      scoreData[round] = "🤝";
    }

    updateScoreboard();
    roundResult.textContent = result;
    gameCoins.textContent = data.coins;
    localStorage.setItem(user, JSON.stringify(data));

    if (round >= 3) {
      setTimeout(() => endGame(data), 1200);
    } else {
      round++;
      document.getElementById('round').textContent = round;
      bet.disabled = false;
      rollBtn.disabled = true;
    }
  }, 1000);
}

function animateDice(prefix) {
  for (let i=1;i<=3;i++) {
    document.getElementById(prefix+i).textContent = "🎲";
  }
}

function rollSet(a,b,c) {
  const r1 = roll(), r2 = roll(), r3 = roll();
  document.getElementById(a).textContent = r1;
  document.getElementById(b).textContent = r2;
  document.getElementById(c).textContent = r3;
  return [r1, r2, r3];
}

function roll() { return Math.floor(Math.random()*6)+1; }

function getValue(rolls) {
  rolls.sort((a,b)=>a-b);
  const [a,b,c] = rolls;
  if (a===b && b===c) return { name:`Trinca de ${a}`, score:100+a };
  if (rolls.includes(4)&&rolls.includes(5)&&rolls.includes(6))
    return { name:"4-5-6", score:90 };
  if (rolls.includes(1)&&rolls.includes(2)&&rolls.includes(3))
    return { name:"1-2-3", score:0 };
  if (a===b) return { name:`Ponto ${c}`, score:10+c };
  if (b===c) return { name:`Ponto ${a}`, score:10+a };
  if (a===c) return { name:`Ponto ${b}`, score:10+b };
  return { name:"Sem ponto", score:5 };
}

function updateScoreboard() {
  let html = "";
  for (let i=1;i<=3;i++) {
    html += `Rodada ${i}: ${scoreData[i]}<br>`;
  }
  document.getElementById("scoreRounds").innerHTML = html;
}

function endGame(data) {
  const resultEl = finalResult;
  resultEl.classList.remove("hidden");

  const user = localStorage.getItem("loggedUser");
  const playerWon = playerPoints > housePoints;
  const houseWon = housePoints > playerPoints;

  if (!data.stats) data.stats = { wins: 0, losses: 0, profit: 0 };

  if (playerWon) {
    resultEl.textContent = `🏆 Você venceu o jogo! (${playerPoints}x${housePoints})`;
    data.stats.wins++;
  } else if (houseWon) {
    resultEl.textContent = `💀 A casa venceu! (${housePoints}x${playerPoints})`;
    data.stats.losses++;
  } else {
    resultEl.textContent = `🤝 Empate final! (${playerPoints}x${housePoints})`;
  }

  // Atualiza lucro
  data.stats.profit = (data.coins - (data.baseCoins || 50)) - (data.stats.bonusCoins || 0);

  localStorage.setItem(user, JSON.stringify(data));

  setTimeout(() => {
    game.style.display = "none";
    loadDashboard();
  }, 3000);
}

function rollHouse(playerScore) {
    // chance de vitória da casa: 52%
    const chance = Math.random();

    if (chance < 0.52) {
        // gerar um resultado que vence o jogador
        return generateWinningRoll(playerScore);
    } else {
        // gerar um resultado aleatório normal
        return rollSet("hd1", "hd2", "hd3");
    }
}

function generateWinningRoll(playerScore) {
    let rolls;
    do {
        rolls = [roll(), roll(), roll()];
    } while (getValue(rolls).score <= playerScore);
    // atualizar os dados da casa na tela
    hd1.textContent = rolls[0];
    hd2.textContent = rolls[1];
    hd3.textContent = rolls[2];
    return rolls;
}

// ==== ADICIONAR FUNDOS ====
function addFunds() {
  const user = localStorage.getItem("loggedUser");
  if (!user) return;

  const data = JSON.parse(localStorage.getItem(user));

  data.coins += 50;  
  data.stats.bonusCoins = (data.stats.bonusCoins || 0) + 50;

  localStorage.setItem(user, JSON.stringify(data));

  if (document.getElementById("coins"))
      coins.textContent = data.coins;

  if (document.getElementById("gameCoins"))
      gameCoins.textContent = data.coins;

  const profitValue = (data.coins - data.baseCoins) - (data.stats.bonusCoins || 0);
  if (document.getElementById("profit"))
      profit.textContent = profitValue >= 0 ? `+${profitValue}` : profitValue;
}


if (localStorage.getItem("loggedUser")) loadDashboard();
