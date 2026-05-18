import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import sgMail from "@sendgrid/mail";
import admin from "firebase-admin";

dotenv.config();

// Initialize Firebase Admin if Service Account is provided
if (process.env.FIREBASE_SERVICE_ACCOUNT) {
  try {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    console.log("Firebase Admin Initialized.");
  } catch (err) {
    console.error("Failed to initialize Firebase Admin:", err);
  }
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for parsing JSON
  app.use(express.json());

  // API Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // AI Lead Scoring Endpoint
  app.post("/api/leads/score", async (req, res) => {
    try {
      const { leadData, notes } = req.body;
      
      const prompt = `Analyze this lead for a CRM and assign a heat score from 1-100 and a priority rank (Low, Medium, High).
      
      Lead Data: ${JSON.stringify(leadData)}
      Recent Notes: ${JSON.stringify(notes)}
      
      Output the result in JSON format.`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER, description: "Heat score from 1-100" },
              priority: { type: Type.STRING, enum: ["Low", "Medium", "High"] },
              reasoning: { type: Type.STRING, description: "Brief explanation for the score" }
            },
            required: ["score", "priority", "reasoning"]
          }
        }
      });

      res.json(JSON.parse(response.text));
    } catch (error) {
      console.error("AI Scoring Error:", error);
      res.status(500).json({ error: "Failed to score lead" });
    }
  });

  // Public Webhook Lead Capture Endpoint
  app.post("/api/v1/capture", async (req, res) => {
    const { token, lead } = req.body;
    
    if (!process.env.WEBHOOK_SECRET || token !== process.env.WEBHOOK_SECRET) {
      return res.status(401).json({ error: "Invalid or missing security token" });
    }

    if (!lead || !lead.email || !lead.name) {
      return res.status(400).json({ error: "Missing required lead fields (name, email)" });
    }

    try {
      if (admin.apps.length > 0) {
        const db = admin.firestore();
        // Note: In this simple implementation, we assign to a 'System' or first admin.
        // In a real multi-user app, you'd include an 'ownerId' in the payload or use a fixed one.
        const newLead = {
          ...lead,
          status: "new",
          source: lead.source || "Webhook",
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          ownerId: lead.ownerId || "SYSTEM_CAPTURED" 
        };

        await db.collection("leads").add(newLead);
        
        // Optional AI Scoring on capture
        console.log(`[WEBHOOK] Captured lead: ${lead.email}`);
        
        res.json({ success: true, message: "Lead captured and stored." });
      } else {
        console.log("[WEBHOOK_SIM] Lead received but Firebase Admin not configured:", lead);
        res.json({ success: true, message: "Lead received (Simulation Mode)." });
      }
    } catch (error: any) {
      console.error("Webhook Error:", error);
      res.status(500).json({ error: "Internal processing error" });
    }
  });

  // Email Automation Endpoint with SendGrid
  app.post("/api/leads/send-email", async (req, res) => {
    const { email, name, subject, template } = req.body;
    
    const SENDGRID_KEY = process.env.SENDGRID_API_KEY;

    if (!SENDGRID_KEY) {
      console.warn("SENDGRID_API_KEY missing. Falling back to mock mode.");
      console.log(`[MOCK_EMAIL] Sending "${subject}" to ${name} (${email})`);
      await new Promise(resolve => setTimeout(resolve, 800));
      return res.json({ 
        success: true, 
        message: "Email simulated (Mock Mode)",
        provider: "Mock_System"
      });
    }

    try {
      sgMail.setApiKey(SENDGRID_KEY);
      const msg = {
        to: email,
        from: "notifications@leadflow.protocol", // Replace with a verified sender in production
        subject: subject,
        text: `Hello ${name},\n\nThis is an automated message from LeadFlow Protocol regarding your recent inquiry.`,
        html: `<strong>Hello ${name},</strong><p>This is an automated message from LeadFlow Protocol regarding your recent inquiry.</p>`,
      };
      
      await sgMail.send(msg);
      
      res.json({ 
        success: true, 
        message: "Email dispatched successfully via SendGrid.",
        provider: "SendGrid_V3"
      });
    } catch (error: any) {
      console.error("SendGrid Error:", error.response?.body || error.message);
      res.status(500).json({ 
        error: "Failed to send email", 
        details: error.response?.body?.errors[0]?.message || error.message 
      });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
