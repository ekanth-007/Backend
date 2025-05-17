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

// --- CORS Setup ---
const allowedOrigins = [
  "http://localhost:5173",
  "https://vercel-client-ten.vercel.app",
];

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true,
};

app.use(cors(corsOptions));

// --- Socket.IO Setup ---
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

let activeUsers = 0;

io.on("connection", (socket) => {
  console.log(`✅ User connected: ${socket.id}`);
  activeUsers++;
  io.emit("visitorCount", activeUsers);

  socket.on("getVisitorCount", () => {
    socket.emit("visitorCount", activeUsers);
  });

  socket.on("disconnect", () => {
    console.log(`❌ User disconnected: ${socket.id}`);
    activeUsers = Math.max(activeUsers - 1, 0);
    io.emit("visitorCount", activeUsers);
  });
});

// Export io if needed elsewhere
export { io };

// --- Middleware & Routes ---
app.use(express.json());
app.use(clerkMiddleware());
app.use("/webhooks", webhookRouter);
app.use("/users", userRouter);
app.use("/posts", postRouter);
app.use("/comments", commentRouter);

// --- Error Handler ---
app.use((error, req, res, next) => {
  const isDev = process.env.NODE_ENV !== "production";
  res.status(error.status || 500).json({
    message: error.message || "Something went wrong!",
    status: error.status,
    ...(isDev && { stack: error.stack }),
  });
});

// --- Start Server ---
const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  connectDB();
  console.log(`🚀 Server running on port ${PORT}`);
});
