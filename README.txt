
# Quotation Generator + Email Server

## Run the web app
```bash
npm install
npm run dev
# open http://localhost:5173
```

## Run the email server
```bash
cd server
npm install
cp .env.example .env   # then edit SMTP_* values
node server.js         # starts on http://localhost:3001
```

In the app, click **Email (Attach via Server)**, enter the recipient email, and the server will send the generated PDF as an attachment via your SMTP provider.
