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
