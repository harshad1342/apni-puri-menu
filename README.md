# 🥙 Apni Puri – Digital Loyalty & QR Ordering Experience

<p align="center">
  <strong>Har Bite Mein Khushi!</strong><br/>
  A smart digital loyalty card system for Apni Puri customers.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Project-Apni%20Puri-orange?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Platform-Web-blue?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Node.js-18%2B-green?style=for-the-badge" />
  <img src="https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge" />
</p>

---

## 🌶️ About Apni Puri

Apni Puri brings a digital experience to traditional Indian street food.

Customers can register, log in, collect loyalty stamps, and earn a free plate of Panipuri after collecting 10 stamps.

No physical loyalty card required. Just scan, collect, and enjoy!

## ✨ Key Features

| Feature | Description |
|---|---|
| 📱 QR Code | Scan QR to access the loyalty website |
| 👤 Customer Account | Register and log in |
| 🎟️ Digital Loyalty Card | Collect 10 digital stamps |
| 🔒 Staff Authentication | PIN verification for stamping |
| ⏱️ Stamp Restriction | Configurable minimum time between stamps |
| 🎁 Free Reward | Get one free plate after 10 stamps |
| 🔄 Card Reset | Automatically restart after redemption |
| 💾 Data Persistence | Store customer and stamp information |

## 🔄 How It Works

1. Scan the Apni Puri QR code.
2. Register or log in to your account.
3. Open your digital loyalty card.
4. Staff verifies the visit and adds a stamp.
5. Collect 10 stamps.
6. Receive one free plate of Panipuri.
7. Staff verifies the reward using their PIN.
8. Your loyalty card restarts.

## 🛠️ Technology Stack

- HTML5
- CSS3
- JavaScript
- Node.js 18+
- JSON-based data storage
- QR Code

## 📁 Project Structure

```text
Apni-Puri/
│
├── public/
│   ├── index.html
│   ├── style.css
│   ├── script.js
│   └── poster.html
│
├── data/
│   └── db.json
│
├── server.js
└── README.md
```

*Adjust this structure to match your actual project files.*

## 🚀 Getting Started

### Prerequisites

- Node.js 18 or newer
- Web browser

### 1. Clone Repository

```bash
git clone YOUR_REPOSITORY_URL
cd Apni-Puri
```

### 2. Configure Environment Variables

**Windows PowerShell:**

```powershell
$env:STAFF_PIN="YOUR_SECRET_PIN"
$env:STALL_CODE="YOUR_RANDOM_STALL_CODE"
```

**Mac/Linux:


## MongoDB Atlas setup (replaces the data/db.json storage)

1. In Atlas, set a password under Database Access, and allow your server IP under Network Access.
2. Copy `.env.example` to `.env`; fill in the password and PINs. URL-encode special characters in the password (`@` becomes `%40`).
3. Run `npm install`, then `npm start` (Node 20.12+).
4. On your host, add the same values as environment variables.

Data is in database `apnipuri`: `users` (phone, name, salt, hash, stamps, last, redeemed) and `sessions`.
Owner dashboard and customer PIN reset: `/admin.html` (needs ADMIN_PIN).

## One QR code
Print the new QR from `/poster.html`. It opens the menu with a stamp button.
New `users` fields: completed, visits, createdAt, lastLogin. History is in `visits`.
Table view: Atlas Data Explorer > collection > Documents > table icon.

## Sales and testing
On `/admin.html`, staff enter the staff PIN and amount, then tap Cash or Online. Check the money arrived first. The owner gets charts and a date-range report with Excel export.
Stamps: one per scan, GAP_HOURS apart. To test stamps 2 to 10, set GAP_HOURS=0, restart, rescan each time, then restore 12.
