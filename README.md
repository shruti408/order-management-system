# Order Management System

A full-stack web application for creating, viewing, and managing customer orders with PDF invoice uploads. Built with a React frontend, Node.js and Express REST API, MySQL relational database, and Cloudinary cloud file storage.

---

## Tech Stack

- **Frontend:** React (Vite), Axios
- **Backend:** Node.js, Express.js, Multer
- **Database:** MySQL (`mysql2`)
- **File Storage:** Cloudinary
- **Deployment:** Render (Backend), Vercel / Render (Frontend), Railway (MySQL)

---

## Project Structure

```text
order-management-system/
├── orders-service/       # Express REST API, MySQL connection, Cloudinary uploads
│   ├── config/
│   │   ├── db.js         # MySQL connection pool
│   │   └── cloudinary.js # Cloudinary SDK setup
│   ├── routes/           # API route handlers
│   ├── services/         # Database and storage logic
│   └── .env              # Backend environment variables
└── orders-ui/            # React + Vite frontend
    ├── src/
    └── .env              # Frontend environment variables
