const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { pool } = require("../db");
const { emailPattern } = require("../utils");
const { authenticateToken } = require("../middleware/auth");
const router = express.Router();
router.post("/register", async (req,res) => {
  try {
    const { name,email,password,birthday,householdSize } = req.body || {};
    if (!name || !String(name).trim() || !email || !emailPattern.test(email)) return res.status(400).json({error:"Name and a valid email are required."});
    if (!password || password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) return res.status(400).json({error:"Password must have 8+ characters, uppercase, lowercase and a number."});
    if (birthday && Number.isNaN(Date.parse(birthday))) return res.status(400).json({error:"Birthday is invalid."});
    const exists = await pool.query("SELECT id FROM users WHERE LOWER(email)=LOWER($1)",[email]);
    if (exists.rowCount) return res.status(409).json({error:"An account with this email already exists."});
    const count = await pool.query("SELECT COUNT(*)::int AS count FROM users");
    const role = count.rows[0].count === 0 ? "admin" : "user";
    const hash = await bcrypt.hash(password,12);
    const result = await pool.query("INSERT INTO users(name,email,birthday,household_size,password_hash,role) VALUES($1,$2,$3,$4,$5,$6) RETURNING id,name,email,role,household_size",[name.trim(),email,birthday||null,Number(householdSize)||2,hash,role]);
    res.status(201).json({message:"Account created successfully.",user:result.rows[0]});
  } catch(e) { console.error(e); res.status(500).json({error:"Could not create account."}); }
});
router.post("/login", async (req,res) => {
  try {
    const {email,password}=req.body||{};
    if(!email||!password) return res.status(400).json({error:"Email and password are required."});
    const result=await pool.query("SELECT * FROM users WHERE LOWER(email)=LOWER($1)",[email]);
    if(!result.rowCount || !(await bcrypt.compare(password,result.rows[0].password_hash))) return res.status(401).json({error:"Incorrect email or password."});
    const u=result.rows[0]; const token=jwt.sign({userId:u.id,role:u.role},process.env.JWT_SECRET,{expiresIn:"2h"});
    res.json({token,user:{id:u.id,name:u.name,email:u.email,role:u.role,household_size:u.household_size}});
  } catch(e){console.error(e);res.status(500).json({error:"Login failed."});}
});
router.get("/me",authenticateToken,async(req,res)=>{
  try{const r=await pool.query("SELECT id,name,email,role,household_size FROM users WHERE id=$1",[req.user.userId]);if(!r.rowCount)return res.status(404).json({error:"User not found."});res.json({user:r.rows[0]});}
  catch(e){res.status(500).json({error:"Could not load profile."});}
});
module.exports=router;
