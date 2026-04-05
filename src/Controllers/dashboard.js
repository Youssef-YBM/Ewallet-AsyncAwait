import {
  getbeneficiaries,
  finduserbyaccount,
  findbeneficiarieByid,
  hasPaymentMethodDB,
  checkPaymentMethodDB,
} from "../Models/database.js";

// ==================== AUTHENTIFICATION ====================
const user = JSON.parse(sessionStorage.getItem("currentUser"));

if (!user) {
  alert("User not authenticated");
  window.location.href = "/index.html";
}

// ==================== DOM ELEMENTS ====================
// Dashboard
const greetingName = document.getElementById("greetingName");
const currentDate = document.getElementById("currentDate");
const solde = document.getElementById("availableBalance");
const incomeElement = document.getElementById("monthlyIncome");
const expensesElement = document.getElementById("monthlyExpenses");
const activecards = document.getElementById("activeCards");
const transactionsList = document.getElementById("recentTransactionsList");

// Transfer popup
const transferBtn = document.getElementById("quickTransfer");
const transferSection = document.getElementById("transferPopup");
const closeTransferBtn = document.getElementById("closeTransferBtn");
const cancelTransferBtn = document.getElementById("cancelTransferBtn");
const beneficiarySelect = document.getElementById("beneficiary");
const sourceCard = document.getElementById("sourceCard");
const submitTransferBtn = document.getElementById("submitTransferBtn");

// Recharger popup
const rechargerBtn = document.getElementById("quickToRecharger");
const submitRechargerBtn = document.getElementById("submitRechargerBtn");
const rechargerSection = document.getElementById("rechargerPopup");
const closeRechargerBtn = document.getElementById("closeRechargerBtn");
const cancelRechargerBtn = document.getElementById("cancelRechargerBtn");
const sourceCardRecharger = document.getElementById("sourceCardRecharger");

// Demander popup
const DemanderBtn = document.getElementById("quickRequest");
const submitDemanderBtn = document.getElementById("submitDemanderBtn");
const DemanderSection = document.getElementById("DemanderPopup");
const closeDemanderBtn = document.getElementById("closeDemanderBtn");
const cancelDemanderBtn = document.getElementById("cancelDemanderBtn");
const descriptionDemander = document.getElementById("descriptionDemander");

// ==================== DASHBOARD ====================
const getDashboardData = () => {
  const monthlyIncome = user.wallet.transactions
    .filter((t) => t.type === "credit")
    .reduce((total, t) => total + t.amount, 0);

  const monthlyExpenses = user.wallet.transactions
    .filter((t) => t.type === "debit")
    .reduce((total, t) => total + t.amount, 0);

  return {
    userName: user.name,
    currentDate: new Date().toLocaleDateString("fr-FR"),
    availableBalance: `${user.wallet.balance} ${user.wallet.currency}`,
    activeCards: user.wallet.cards.length,
    monthlyIncome: `${monthlyIncome} MAD`,
    monthlyExpenses: `${monthlyExpenses} MAD`,
  };
};

function renderDashboard() {
  const data = getDashboardData();

  greetingName.textContent = data.userName;
  currentDate.textContent = data.currentDate;
  solde.textContent = data.availableBalance;
  incomeElement.textContent = data.monthlyIncome;
  expensesElement.textContent = data.monthlyExpenses;
  activecards.textContent = data.activeCards;

  // Réinitialiser et remplir la liste des transactions
  transactionsList.innerHTML = "";
  
  // Afficher les 5 dernières transactions en ordre inverse
  const recentTransactions = [...user.wallet.transactions]
    .reverse()
    .slice(0, 5);

  recentTransactions.forEach((t) => {
    const item = document.createElement("div");
    item.className = "transaction-item";
    item.innerHTML = `
      <div>${t.date}</div>
      <div>${t.amount} MAD</div>
      <div class="transaction-type ${t.type}">${t.type === "credit" ? "+" : "-"} ${t.type}</div>
    `;
    transactionsList.appendChild(item);
  });
}

renderDashboard();

// ==================== POPUP HELPER ====================
function togglePopup(section, show) {
  if (!section) return;
  section.classList.toggle("active", show);
  document.body.classList.toggle("popup-open", show);
  
  // Réinitialiser les formulaires lors de la fermeture
  if (!show && section.querySelector("form")) {
    section.querySelector("form").reset();
  }
}

// ==================== INITIALISATION ====================
const beneficiaries = getbeneficiaries(user.id);

function renderBeneficiaries() {
  if (!beneficiarySelect) return;
  
  // Vider et réinitialiser
  beneficiarySelect.innerHTML = '<option value="">Sélectionner un bénéficiaire</option>';
  
  beneficiaries.forEach((b) => {
    const option = document.createElement("option");
    option.value = b.id;
    option.textContent = `${b.name} - ${b.account}`;
    beneficiarySelect.appendChild(option);
  });
}

function renderCards(selectElement) {
  if (!selectElement) return;
  
  selectElement.innerHTML = '<option value="">Sélectionner une carte</option>';
  
  user.wallet.cards.forEach((card) => {
    const option = document.createElement("option");
    option.value = card.numcards;
    option.textContent = `${card.type} **** ${card.numcards.slice(-4)} (${card.balance} MAD)`;
    selectElement.appendChild(option);
  });
}

renderBeneficiaries();
renderCards(sourceCard);
renderCards(sourceCardRecharger);

// ==================== UTILS ====================
const delay = (ms) => new Promise((res) => setTimeout(res, ms));

// Sauvegarder les données mises à jour
function saveUserData() {
  sessionStorage.setItem("currentUser", JSON.stringify(user));
}

// ==================== SERVICES ====================
async function checkUser(numcompte) {
  await delay(500);
  const u = finduserbyaccount(numcompte);
  if (!u) throw new Error("Destinataire non trouvé");
  if (u.id === user.id) throw new Error("Vous ne pouvez pas transférer à vous-même");
  return u;
}

async function checkSolde(exp, amount) {
  await delay(400);
  if (exp.wallet.balance < amount) throw new Error("Solde insuffisant");
  return true;
}

async function updateSolde(exp, dest, amount) {
  await delay(300);
  exp.wallet.balance -= amount;
  dest.wallet.balance += amount;
  saveUserData();
}

async function addTransactions(exp, dest, amount) {
  await delay(200);

  const date = new Date().toLocaleDateString("fr-FR");
  const time = new Date().toLocaleTimeString("fr-FR");

  exp.wallet.transactions.unshift({
    id: Date.now(),
    type: "debit",
    amount,
    from: exp.name,
    to: dest.name,
    date: `${date} ${time}`,
  });

  dest.wallet.transactions.unshift({
    id: Date.now() + 1,
    type: "credit",
    amount,
    from: exp.name,
    to: dest.name,
    date: `${date} ${time}`,
  });

  saveUserData();
  renderDashboard();
}

// ==================== TRANSFERT ====================
async function transferer(exp, numcompte, amount) {
  try {
    const dest = await checkUser(numcompte);
    await checkSolde(exp, amount);
    await updateSolde(exp, dest, amount);
    await addTransactions(exp, dest, amount);
    return { success: true, message: `Transfert de ${amount} MAD réussi vers ${dest.name}` };
  } catch (error) {
    console.error("Erreur transfert:", error);
    return { success: false, message: error.message };
  }
}

// ==================== RECHARGE ====================
async function hasPaymentMethod(userID) {
  await delay(500);
  if (!hasPaymentMethodDB(userID)) throw new Error("Aucun moyen de paiement enregistré");
}

async function checkPaymentMethod(card, userID) {
  await delay(500);
  if (!checkPaymentMethodDB(card, userID)) throw new Error("Carte invalide ou non autorisée");
}

function simulateServerResponse() {
  return Math.random() < 0.7 ? "recharge" : "echec";
}

async function addRechargeTransaction(user, amount, card) {
  await delay(500);

  const type = simulateServerResponse();
  const date = new Date().toLocaleDateString("fr-FR");
  const time = new Date().toLocaleTimeString("fr-FR");

  user.wallet.transactions.unshift({
    id: Date.now(),
    type: type === "recharge" ? "credit" : "debit",
    amount,
    date: `${date} ${time}`,
    from: card,
    to: "wallet",
    status: type,
  });

  if (type === "recharge") {
    user.wallet.balance += amount;
    const cardObj = user.wallet.cards.find((c) => c.numcards === card);
    if (cardObj) {
      cardObj.balance -= amount;
    }
    saveUserData();
    renderDashboard();
    return { success: true, message: `Recharge de ${amount} MAD réussie` };
  }

  saveUserData();
  renderDashboard();
  throw new Error("La recharge a échoué, veuillez réessayer");
}

async function recharger(user, amount, card) {
  try {
    if (!card) throw new Error("Veuillez sélectionner une carte");
    await hasPaymentMethod(user.id);
    await checkPaymentMethod(card, user.id);
    const result = await addRechargeTransaction(user, amount, card);
    return result;
  } catch (error) {
    console.error("Erreur recharge:", error);
    return { success: false, message: error.message };
  }
}

// ==================== DEMANDE D'ARGENT ====================
async function demanderArgent(user, amount, description) {
  try {
    await delay(500);
    
    if (amount <= 0) throw new Error("Montant invalide");
    if (!description || description.trim() === "") throw new Error("Veuillez ajouter une description");
    
    const date = new Date().toLocaleDateString("fr-FR");
    const time = new Date().toLocaleTimeString("fr-FR");
    
    // Créer une demande (transaction en attente)
    const demande = {
      id: Date.now(),
      type: "pending",
      amount,
      description,
      date: `${date} ${time}`,
      status: "en_attente"
    };
    
    user.wallet.requests = user.wallet.requests || [];
    user.wallet.requests.unshift(demande);
    
    saveUserData();
    
    return { 
      success: true, 
      message: `Demande de ${amount} MAD envoyée avec succès` 
    };
  } catch (error) {
    console.error("Erreur demande:", error);
    return { success: false, message: error.message };
  }
}

// ==================== EVENT LISTENERS ====================
// Transfert
if (transferBtn) {
  transferBtn.onclick = () => togglePopup(transferSection, true);
}

if (closeTransferBtn) {
  closeTransferBtn.onclick = () => togglePopup(transferSection, false);
}

if (cancelTransferBtn) {
  cancelTransferBtn.onclick = () => togglePopup(transferSection, false);
}

// Recharge
if (rechargerBtn) {
  rechargerBtn.onclick = () => togglePopup(rechargerSection, true);
}

if (closeRechargerBtn) {
  closeRechargerBtn.onclick = () => togglePopup(rechargerSection, false);
}

if (cancelRechargerBtn) {
  cancelRechargerBtn.onclick = () => togglePopup(rechargerSection, false);
}

// Demande
if (DemanderBtn) {
  DemanderBtn.onclick = () => togglePopup(DemanderSection, true);
}

if (closeDemanderBtn) {
  closeDemanderBtn.onclick = () => togglePopup(DemanderSection, false);
}

if (cancelDemanderBtn) {
  cancelDemanderBtn.onclick = () => togglePopup(DemanderSection, false);
}

// ==================== SUBMIT HANDLERS ====================
// Soumission du transfert
if (submitTransferBtn) {
  submitTransferBtn.onclick = async (e) => {
    e.preventDefault();

    const beneficiaryId = beneficiarySelect.value;
    if (!beneficiaryId) {
      alert("Veuillez sélectionner un bénéficiaire");
      return;
    }

    const amountInput = document.getElementById("amount");
    const amount = Number(amountInput?.value);

    if (isNaN(amount) || amount <= 0) {
      alert("Veuillez entrer un montant valide (supérieur à 0)");
      return;
    }

    const beneficiary = findbeneficiarieByid(user.id, beneficiaryId);
    if (!beneficiary) {
      alert("Bénéficiaire non trouvé");
      return;
    }

    const result = await transferer(user, beneficiary.account, amount);

    if (result.success) {
      alert(result.message);
      togglePopup(transferSection, false);
      if (amountInput) amountInput.value = "";
    } else {
      alert(`Erreur: ${result.message}`);
    }
  };
}

// Soumission de la recharge
if (submitRechargerBtn) {
  submitRechargerBtn.onclick = async (e) => {
    e.preventDefault();

    const amountInput = document.getElementById("amountrecharger");
    const amount = Number(amountInput?.value);
    const card = sourceCardRecharger?.value;

    if (isNaN(amount) || amount <= 0) {
      alert("Veuillez entrer un montant valide (supérieur à 0)");
      return;
    }

    if (!card) {
      alert("Veuillez sélectionner une carte");
      return;
    }

    const result = await recharger(user, amount, card);

    if (result.success) {
      alert(result.message);
      togglePopup(rechargerSection, false);
      if (amountInput) amountInput.value = "";
    } else {
      alert(`Erreur: ${result.message}`);
    }
  };
}

// Soumission de la demande
if (submitDemanderBtn) {
  submitDemanderBtn.onclick = async (e) => {
    e.preventDefault();

    const amountInput = document.getElementById("amountDemander");
    const amount = Number(amountInput?.value);
    const description = descriptionDemander?.value;

    if (isNaN(amount) || amount <= 0) {
      alert("Veuillez entrer un montant valide (supérieur à 0)");
      return;
    }

    if (!description || description.trim() === "") {
      alert("Veuillez ajouter une description");
      return;
    }

    const result = await demanderArgent(user, amount, description);

    if (result.success) {
      alert(result.message);
      togglePopup(DemanderSection, false);
      if (amountInput) amountInput.value = "";
      if (descriptionDemander) descriptionDemander.value = "";
    } else {
      alert(`Erreur: ${result.message}`);
    }
  };
}

// ==================== PROTECTION CONTRE LA FERMETURE ACCIDENTELLE ====================
window.addEventListener("click", (e) => {
  if (e.target.classList.contains("popup")) {
    togglePopup(transferSection, false);
    togglePopup(rechargerSection, false);
    togglePopup(DemanderSection, false);
  }
});