// SaveFood Lab 3 — client-side validation, DOM events, CRUD and localStorage.
const $ = (id) => document.getElementById(id);
const STORAGE_KEY = "savefood_lab3_items";
let pantryItems = loadItems();

function loadItems() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn("Saved pantry data was unreadable; starting with an empty list.", error);
    return [];
  }
}
function saveItems() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(pantryItems)); }
  catch (error) { alert("Your browser could not save pantry data."); }
}
function renderItems(items = pantryItems) {
  const list = $("itemList");
  if (!list) return;
  list.innerHTML = "";
  if (!items.length) { list.textContent = "No pantry items yet."; return; }
  items.forEach((item) => {
    const row = document.createElement("article");
    const text = document.createElement("span");
    text.textContent = `${item.name} · ${item.category} · ${item.quantity} · expires ${item.expiry}`;
    const actions = document.createElement("span");
    const edit = document.createElement("button");
    edit.textContent = "Edit";
    edit.addEventListener("click", () => editItem(item.id));
    const remove = document.createElement("button");
    remove.textContent = "Delete";
    remove.style.marginLeft = "6px";
    remove.addEventListener("click", () => deleteItem(item.id));
    actions.append(edit, remove); row.append(text, actions); list.append(row);
  });
}
function validateItem(name, category, quantity, expiry) {
  if (!name.trim() || !category.trim()) return "Name and category are required.";
  if (!Number.isFinite(Number(quantity)) || Number(quantity) <= 0) return "Quantity must be positive.";
  if (!expiry || Number.isNaN(Date.parse(expiry))) return "Choose a valid expiry date.";
  return "";
}
function addItem(data) {
  pantryItems.push({ id: Date.now(), ...data });
  saveItems(); renderItems();
}
function editItem(id) {
  const item = pantryItems.find((x) => x.id === id);
  if (!item) return;
  const name = prompt("Update product name:", item.name);
  if (name === null) return;
  const error = validateItem(name, item.category, item.quantity, item.expiry);
  if (error) { alert(error); return; }
  item.name = name.trim(); saveItems(); renderItems();
}
function deleteItem(id) {
  pantryItems = pantryItems.filter((x) => x.id !== id);
  saveItems(); renderItems();
}
const itemForm = $("itemForm");
if (itemForm) {
  itemForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = { name: $("itemName").value.trim(), category: $("itemCategory").value.trim(), quantity: Number($("itemQuantity").value), expiry: $("itemExpiry").value };
    const error = validateItem(data.name, data.category, data.quantity, data.expiry);
    if (error) { alert(error); return; }
    addItem(data); itemForm.reset();
  });
  renderItems();
}
if ($("searchItems")) $("searchItems").addEventListener("input", (event) => {
  const query = event.target.value.toLowerCase();
  renderItems(pantryItems.filter((item) => item.name.toLowerCase().includes(query) || item.category.toLowerCase().includes(query)));
});
const registerForm = $("registerForm");
if (registerForm) registerForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = $("regName").value.trim(), email = $("regEmail").value.trim();
  const password = $("regPassword").value, confirm = $("regConfirm").value;
  const birthday = new Date($("regBirthday").value);
  const age = (Date.now() - birthday.getTime()) / (365.25 * 86400000);
  let message = "";
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) message = "Enter your name and a valid email.";
  else if (!Number.isFinite(age) || age < 13) message = "Enter a valid birthday (13+).";
  else if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) message = "Password needs 8+ characters, upper/lowercase and a number.";
  else if (password !== confirm) message = "Passwords do not match.";
  else if (!$("regConsent").checked) message = "Please accept the demo terms.";
  $("authMessage").textContent = message || "Demo registration validated successfully. No password is stored.";
});
if ($("loginForm")) $("loginForm").addEventListener("submit", (event) => {
  event.preventDefault();
  $("authMessage").textContent = $("loginEmail").value.includes("@") && $("loginPassword").value ? "Demo login form is valid. The React version uses real server authentication." : "Check your email and password.";
});
if ($("recipeForm")) $("recipeForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const ingredients = $("recipeIngredients").value.split(",").map(x => x.trim()).filter(Boolean);
  $("recipeResult").textContent = ingredients.length ? `Idea: make a flexible meal using ${ingredients.slice(0,4).join(", ")}. Use the ingredients closest to expiry first.` : "Enter at least one ingredient.";
});
if ($("feedbackForm")) $("feedbackForm").addEventListener("submit", (event) => {
  event.preventDefault(); $("feedbackResult").textContent = "Thank you for your feedback!";
  event.target.reset();
});
