require("dotenv").config();
const express=require("express");
const cors=require("cors");
const {initDb}=require("./db");
const authRoutes=require("./routes/auth");
const productRoutes=require("./routes/products");
const featureRoutes=require("./routes/features");
const app=express();
app.use(cors({origin:process.env.FRONTEND_URL||"http://localhost:5173"}));
app.use(express.json({limit:"1mb"}));
app.get("/api/status",(req,res)=>res.json({status:"ok",service:"SaveFood API"}));
app.use("/api/auth",authRoutes);
app.use("/api/products",productRoutes);
app.use("/api",featureRoutes);
app.use((req,res)=>res.status(404).json({error:"Route not found."}));
app.use((err,req,res,next)=>{console.error(err);res.status(500).json({error:"Unexpected server error."});});
const port=process.env.PORT||3000;
if(!process.env.DATABASE_URL||!process.env.JWT_SECRET){console.error("DATABASE_URL and JWT_SECRET must be set in server/.env");process.exit(1);}
initDb().then(()=>app.listen(port,()=>console.log(`SaveFood API running on port ${port}`))).catch(e=>{console.error("Database initialization failed:",e);process.exit(1);});
