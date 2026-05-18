# LeadFlow CRM (Mini CRM)

A high-performance, lightweight Client Lead Management System built for agencies, freelancers, and small businesses to track, manage, and convert incoming leads.

## 🚀 Features

- **Centralized Lead Dashboard**: View all inbound leads in a high-contrast, professional interface.
- **AI Lead Scoring (Gemini)**: Instant "Heat Score" (1-100) and priority ranking based on lead data and history.
- **Mission Objectives (Tasks)**: Lead-specific to-do lists to ensure no prospect is left behind.
- **Protocol Automation (SendGrid)**: Integrated real email triggers for new leads using SendGrid.
- **CSV Data Export**: One-click download of all lead data for external reporting.
- **Real-Time Status Tracking**: Move leads through the pipeline: `New` → `Contacted` → `Qualified` → `Converted` → `Lost`.
- **Follow-up Notes**: Append internal communication and follow-up history to any individual lead.

## 🛠️ Tech Stack

- **Frontend**: React 19, Tailwind CSS 4, Motion, Lucide Icons.
- **Backend**: Node.js, Express.js.
- **Database**: Firebase Firestore (NoSQL).
- **Authentication**: Firebase Authentication (Google Login).
- **Integrations**: Gemini AI (Lead Analysis), SendGrid (Email Automation).
- **Styling**: Radical "Bold Typography" aesthetic.

## 📦 Setup & Installation

1. **Environment Variables**:
   - Ensure `GEMINI_API_KEY` is configured in your platform secrets.
   - Firebase config is automatically handled by the `firebase-applet-config.json`.

2. **Installation**:
   ```bash
   npm install
   ```

3. **Development**:
   ```bash
   npm run dev
   ```

4. **Production Build**:
   ```bash
   npm run build
   npm start
   ```

## 🔒 Security

This application uses **Attribute-Based Access Control (ABAC)** via Firestore Security Rules:
- Users can only see and modify leads they "own" (based on their UID).
- Strict schema validation on every write to prevent data poisoning.
- Server-side timestamps to ensure integrity of audit trails.

---
*Created by LeadFlow Systems Inc. - Powered by Google AI Studio Build*
