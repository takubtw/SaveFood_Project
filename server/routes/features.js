
const express = require("express");
const { pool } = require("../db");
const { authenticateToken, requireAdmin } = require("../middleware/auth");
const { emailPattern } = require("../utils");

const router = express.Router();

router.get("/stats", authenticateToken, async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT
        COUNT(*) FILTER (WHERE used = FALSE)::int AS total,
        COUNT(*) FILTER (
          WHERE used = FALSE AND expiry_date <= CURRENT_DATE + 3
        )::int AS soon,
        COUNT(*) FILTER (WHERE used = TRUE)::int AS saved
       FROM products
       WHERE user_id = $1`,
      [req.user.userId]
    );
    res.json(r.rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Could not load statistics." });
  }
});

router.post("/contact", async (req, res) => {
  const { name, email, message } = req.body || {};

  if (
    !name ||
    !emailPattern.test(email || "") ||
    !message ||
    String(message).trim().length < 5
  ) {
    return res.status(400).json({
      error: "Please provide a name, valid email and message (at least 5 characters)."
    });
  }

  try {
    await pool.query(
      "INSERT INTO contact_messages(name, email, message) VALUES($1, $2, $3)",
      [name.trim(), email, message.trim()]
    );
    res.status(201).json({ message: "Message received." });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Could not send message." });
  }
});

router.get("/admin/messages", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const r = await pool.query(
      "SELECT id, name, email, message, created_at FROM contact_messages ORDER BY created_at DESC LIMIT 100"
    );
    res.json({ messages: r.rows });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Could not load messages." });
  }
});

router.get("/external/food/:name", authenticateToken, async (req, res) => {
  try {
    const name = req.params.name.trim();

    if (!name) {
      return res.status(400).json({ error: "Food name is required." });
    }

    const response = await fetch(
      `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(name)}&search_simple=1&action=process&json=1&page_size=5`
    );

    if (!response.ok) {
      throw new Error(`Open Food Facts returned ${response.status}`);
    }

    const data = await response.json();

    const products = (data.products || [])
      .filter((p) => p.product_name)
      .map((p) => ({
        name: p.product_name,
        brand: p.brands || "Unknown brand",
        quantity: p.quantity || "",
        image: p.image_front_small_url || null
      }));

    res.json({ source: "Open Food Facts", products });
  } catch (e) {
    console.error(e);
    res.status(502).json({
      error: "Could not retrieve food information right now."
    });
  }
});

// REAL AI RECIPE GENERATION
router.post("/ai/recipes", authenticateToken, async (req, res) => {
  try {


    const provided = Array.isArray(req.body.ingredients)
      ? req.body.ingredients
        .filter((x) => typeof x === "string" && x.trim())
        .map((x) => x.trim().slice(0, 80))
        .slice(0, 15)
      : [];

    const result = await pool.query(
      `SELECT name, expiry_date
       FROM products
       WHERE user_id = $1 AND used = FALSE
       ORDER BY expiry_date ASC NULLS LAST
       LIMIT 20`,
      [req.user.userId]
    );

    const pantry = result.rows;
    const combined = [
      ...new Set([
        ...pantry.map((item) => item.name),
        ...provided
      ])
    ].slice(0, 25);

    if (!combined.length) {
      return res.status(400).json({
        error: "Add ingredients or save products in your pantry first."
      });
    }

    const pantryDetails = pantry.map((item) => ({
      name: item.name,
      expiryDate: item.expiry_date
        ? new Date(item.expiry_date).toISOString().slice(0, 10)
        : null
    }));

    const priority = pantryDetails
      .filter((item) => item.expiryDate)
      .slice(0, 5)
      .map((item) => item.name);

    const recipes = await generateWithOllama(
      combined,
      pantryDetails
    );

    res.json({
      recipes: recipes,
      ingredientsUsed: combined,
      priorityIngredients: priority,
      model: "qwen2.5:3b",
      provider: "Ollama (Local AI)",
      isRealAI: true
    });
  } catch (e) {
    console.error("AI recipe generation failed:", e.message);

    res.status(502).json({
      error: e.message || "The AI service could not generate recipes. Please try again."
    });
  }
});


async function generateWithOllama(ingredients, pantryDetails) {
  const model = "qwen2.5:3b";

  const pantryText = pantryDetails.length
    ? pantryDetails.map(item =>
      `${item.name} (expiry date: ${item.expiryDate || "not specified"})`
    ).join("\n")
    : "No saved pantry products.";

  const prompt = `
Available ingredients:
${ingredients.join(", ")}

Pantry products and expiry dates:
${pantryText}

Create exactly 3 practical recipes.
Prioritise ingredients that expire soonest.
Use only the available ingredients, except basic salt, pepper, water and oil.
Do not suggest using food that may be unsafe.

Return valid JSON only, in this structure:
{
  "recipes": [
    {
      "title": "Recipe name",
      "description": "Short description",
      "ingredients": ["ingredient 1"],
      "steps": ["Step 1", "Step 2"]
    }
  ]
}
`;

  const response = await fetch("http://127.0.0.1:11434/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "system",
          content: "You are SaveFood, a helpful AI cooking assistant. Return valid JSON only."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      format: "json",
      stream: false,
      options: {
        temperature: 0.4
      }
    }),
    signal: AbortSignal.timeout(120000)
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Ollama error (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  const content = data.message?.content;

  if (!content) {
    throw new Error("Ollama returned an empty response.");
  }

  const parsed = JSON.parse(content);

  if (!Array.isArray(parsed.recipes) || parsed.recipes.length === 0) {
    throw new Error("AI did not return any recipes.");
  }

  return parsed.recipes.slice(0, 3).map(recipe => {
    if (!recipe.title || !Array.isArray(recipe.ingredients) ||
      !Array.isArray(recipe.steps) || recipe.steps.length === 0) {
      throw new Error("AI returned an incomplete recipe.");
    }

    return {
      title: String(recipe.title),
      description: String(recipe.description || ""),
      ingredients: recipe.ingredients.map(String),
      steps: recipe.steps.map(String)
    };
  });
}


module.exports = router;
