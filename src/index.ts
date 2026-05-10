import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { 
  get, 
  put, 
  update, 
  remove, 
  query,
  scan,
  tables 
} from "./databases";
import serviceRoutes from "./services";

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.get("/", (req, res) => {
    res.status(200).json({ message: "API is running 🚀" });
});

// Health check endpoint
app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok", database: "connected" });
});

// Service Routes
app.use("/api", serviceRoutes);

// Example: Create user
app.post("/users", async (req, res) => {
    try {
        const { id, name, email } = req.body;
        
        const user = { id, name, email, created_at: new Date().toISOString() };
        
        const result = await put(tables.USERS, user);

        res.status(201).json(result);
    } catch (error) {
        console.error("Error creating user:", error);
        res.status(500).json({ error: "Failed to create user" });
    }
});

// Example: Get all users
app.get("/users", async (req, res) => {
    try {
        const users = await scan(tables.USERS);

        res.json(users);
    } catch (error) {
        console.error("Error fetching users:", error);
        res.status(500).json({ error: "Failed to fetch users" });
    }
});

// Example: Get user by ID
app.get("/users/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const user = await get(tables.USERS, { id });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        res.json(user);
    } catch (error) {
        console.error("Error fetching user:", error);
        res.status(500).json({ error: "Failed to fetch user" });
    }
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ message: "Route not found" });
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error(err.stack);
    res.status(500).json({ message: "Internal server error" });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`Using PostgreSQL: ${process.env.DB_HOST || "localhost"}:${process.env.DB_PORT || 5432}`);
});

export default app;