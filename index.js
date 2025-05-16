import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./lib/connectDB.js";
import userRouter from "./routes/user.route.js";
import postRouter from "./routes/post.route.js";
import commentRouter from "./routes/comment.route.js";
import webhookRouter from "./routes/webhook.route.js";
import { clerkMiddleware } from "@clerk/express";

dotenv.config();

const app = express();
const server = http.createServer(app);

// --- Socket.IO setup ---
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "https://vercel-client-ten.vercel.app",
    methods: ["GET","POST"],
  },
});

// Live visitor counter
let activeUsers = 0;

io.on("connection", (socket) => {
  console.log(`✅ User connected: ${socket.id}`);
  activeUsers++;
  io.emit("visitorCount", activeUsers);

  // ✅ Handle manual or interval refresh from frontend
  socket.on("getVisitorCount", () => {
    socket.emit("visitorCount", activeUsers);
  });

  socket.on("disconnect", () => {
    console.log(`❌ User disconnected: ${socket.id}`);
    activeUsers = Math.max(activeUsers - 1, 0);
    io.emit("visitorCount", activeUsers);
  });
});

// Export io (optional, for emitting from elsewhere)
export { io };

// --- Middleware ---
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(clerkMiddleware());
app.use(express.json());

// --- Routes ---
app.use("/webhooks", webhookRouter);
app.use("/users", userRouter);
app.use("/posts", postRouter);
app.use("/comments", commentRouter);

// --- Error handling ---
app.use((error, req, res, next) => {
  res.status(error.status || 500).json({
    message: error.message || "Something went wrong!",
    status: error.status,
    stack: error.stack,
  });
});

// --- Start server ---
const PORT = process.env.PORT || "https://vercel-backend-two-flame.vercel.app";

server.listen(PORT, () => {
  connectDB();
  console.log(`🚀 Server running on ${PORT}`);
});
