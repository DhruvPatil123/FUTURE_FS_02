# LeadFlow Public Webhook Protocol

You can capture leads from any external website (Webflow, Framer, Typeform, etc.) by sending a POST request to your app's endpoint.

## 🔗 Endpoint
`POST /api/v1/capture`

## 🛠️ Configuration Required
To enable the webhook securely, you must set these environment variables in the AI Studio Secrets panel:
1. `WEBHOOK_SECRET`: A secret string you create (e.g., `my_secret_123`).
2. `FIREBASE_SERVICE_ACCOUNT`: A JSON string of your Firebase Service Account key.

## 📤 Payload Format (JSON)
```json
{
  "token": "YOUR_WEBHOOK_SECRET",
  "lead": {
    "name": "Jane Doe",
    "email": "jane@example.com",
    "phone": "+123456789",
    "source": "Landing Page V1",
    "ownerId": "YOUR_USER_UID"
  }
}
```

## 🔒 Security
- Ensure you always send the `token` that matches your `WEBHOOK_SECRET`.
- Valid requests will return `{"success": true, "message": "Lead captured and stored."}`.
