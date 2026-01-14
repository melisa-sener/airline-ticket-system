# ✈️ Airline Ticketing System

A microservices-based **Airline Ticketing System** developed as part of a university project.  
The system demonstrates **service-oriented architecture**, **authentication & authorization**, **background processing with queues**, and **AI-based price prediction**.

---

## Deliverables

- Public GitHub repository link  
- README document including:
  - Final deployed URLs of the application  
  - Design decisions, assumptions, and issues encountered  
  - Data models (ER)  
  - Short project presentation video (max 5 minutes)  

---

## Live / Final Deployment URLs

> Due to cloud resource limitations, the project is demonstrated **locally**.
> All services are fully deployed, integrated, and testable on a local environment.

| Service | URL |
|------|-----|
| Frontend (Client) | http://localhost:5173 |
| API Gateway | http://localhost:3000 |
| Flight Service | http://localhost:3001 |
| IAM Service | http://localhost:3002 |
| ML Service | http://localhost:5001 |

---

## GitHub Repository

**Public Repository:**  
https://github.com/melisa-sener/airline-ticket-system.git

---

## System Overview

The system is composed of **five independent services**, each responsible for a specific domain.

### Services

| Service | Port | Responsibility |
|------|------|---------------|
| Client (Frontend) | 5173 | User interface |
| API Gateway | 3000 | Central entry point |
| IAM Service | 3002 | Authentication & JWT issuing |
| Flight Service | 3001 | Flights, bookings, queue & scheduler |
| ML Service | 5001 | AI-based price prediction |

---

## Tech Stack

The project uses a modern full-stack technology set designed for scalability and clear service separation.

### Frontend
- **React (Vite)** – Web client interface
- **HTML / CSS / JavaScript**

### Backend
- **Node.js** – Runtime environment
- **Express.js** – REST API framework
- **JWT (JSON Web Tokens)** – Authentication & authorization

### Microservices
- **API Gateway** – Central routing and request handling
- **IAM Service** – Authentication and role management
- **Flight Service** – Core business logic (flights, bookings, queue)
- **ML Service (Python)** – AI-based price prediction

### Database
- **PostgreSQL** – Relational database for users, flights, bookings, and queue data

### Machine Learning
- **Python**
- **Pandas / NumPy**
- **Simple regression-based price prediction**

### Dev & Tooling
- **npm** – Dependency management
- **Git & GitHub** – Version control

---

## Authentication & IAM Design

### Final Implementation (Used)

- A **custom IAM Service** was implemented using **JWT**
- Users authenticate using email
- IAM service:
  - Verifies user existence from database
  - Issues a signed JWT token
- Token contains:
  - `id`
  - `email`
  - `isAdmin`
- Other services validate JWT tokens before allowing access

This approach was chosen for:
- Simplicity
- Full control
- Clear demonstration during evaluation

---

### IAM Attempt: AWS Cognito (Design Attempt)

As part of the design exploration, **AWS Cognito** was attempted to simulate a real-world cloud IAM solution.

**What was attempted:**
- Cognito User Pool creation
- Admin group assignment
- Token validation via JWKS
- Hybrid JWT validation logic

**Why it was not finalized:**
- Time constraints
- Configuration complexity
- Local IAM already fulfilled all project requirements

> This attempt is documented to demonstrate architectural awareness.

---

## Flight Service Responsibilities

The Flight Service is the **core business service** and handles:

- Public flight search
- Admin-only flight creation
- Ticket booking
- Guest vs member logic
- Miles deduction
- Queue insertion for new members
- Background scheduler execution

---

## Queue & Background Processing Logic

### Queue Purpose

The system includes a **queue-based background mechanism** to simulate real airline operations.

### When the Queue is Used

- If a **guest user** purchases a ticket  
- AND selects **“Join Miles & Smiles”**  
- The user is **not created immediately**  
- The user is pushed into the `notification_queue`

### Why a Queue Was Used

- To separate real-time user actions from background operations
- To simulate:
  - Email sending
  - Membership onboarding
- To meet the background service requirement

---

### Scheduler (Background Worker)

A separate process (`scheduler.js`) processes the queue:

- Runs independently
- Reads queued users
- Sends simulated welcome emails
- Logs background activity

Example output:
📥 Processing 1 items from Queue...
📧 WELCOME EMAIL SENT


This demonstrates:
- Asynchronous processing
- Decoupled architecture
- Non-blocking user experience

---

## Machine Learning (AI) Integration

A separate **ML Service** predicts flight prices.

### ML Features

- Implemented in Python
- Uses historical flight data
- Inputs:
  - Origin
  - Destination
  - Date
  - Duration
  - Capacity
- Output:
  - Floating-point predicted price

### Integration Flow

1. Admin fills flight form
2. Admin clicks **Predict**
3. Frontend calls ML Service
4. Predicted price is returned
5. Admin saves the flight

---

## System Architecture

The application follows a **microservice-based architecture** with an **API Gateway** acting as the single entry point.

### Architecture Overview

```text
Client (Web / API Client)
        |
        v
+----------------------+
|     API Gateway      |
+----------------------+
        |
        +-----------------------------+------------------------------+
        |                             |                              |
        v                             v                              v
+----------------------+    +----------------------+       +----------------------+
|     IAM Service      |    |   Flight Service     |       |     ML Service       |
| (Auth + JWT Tokens)  |    | (Flights & Bookings) |       | (Price Prediction)   |
+----------------------+    +----------------------+       +----------------------+
        |                             |
        v                             v
+----------------------+    +----------------------+
|   PostgreSQL DB      |    | Queue + Scheduler    |
| (Users, Auth, etc.)  |    | (Async Processing)   |
+----------------------+    +----------------------+
                                      |
                                      v
                               (Triggers emails / logs)
```

### Components Description

**API Gateway**
- Central entry point for all requests
- Routes requests to backend services

**IAM Service**
- Handles user authentication and authorization
- Issues JWT tokens
- Manages roles (admin / user)

**Flight Service**
- Core business logic of the system
- Manages flights and bookings
- Implements queue logic for delayed or background operations
- Includes a scheduler for processing queued tasks

**ML Service**
- Provides flight price prediction
- Runs as an independent Python service
- Called only when prediction is required

**PostgreSQL Database**
- Stores users, flights, bookings, and queue data

### Design Notes

- Services are loosely coupled and independently deployable
- Queue logic is used to simulate asynchronous processing
- The IAM service was implemented separately to reflect real-world security practices
- The architecture allows easy extension and scaling

This design reflects a realistic distributed airline backend system.

---

## Data Model (ER)

The system uses a relational PostgreSQL database with a simple and clear data model designed to support authentication, flight management, bookings, and asynchronous background operations.

### users
Stores registered users of the system, including admins and members.  
The `is_admin` flag is used for role-based authorization, and `miles_balance` supports the loyalty points system.

### flights
Represents available flights created by administrators.  
Each flight contains route, date, price (AI-predicted), and remaining capacity information.

### bookings
Stores flight bookings made by both members and guests.
- `user_id` is nullable to allow guest bookings.
- Guest users are stored using `passenger_name` and `passenger_email`.
This design allows a single booking flow for both authenticated and unauthenticated users.

### notification_queue
Implements a database-backed queue used for asynchronous operations.
When a guest chooses to become a member during booking, their information is pushed into this queue.
A background scheduler processes this table later (e.g., sending welcome emails), fulfilling the **queue and background service** requirement.

### Tables

#### `users`
| Column | Description |
|------|-------------|
| id | Primary key |
| email | User email |
| is_admin | Role flag |
| miles_balance | Loyalty points |

#### `flights`
| Column | Description |
|------|-------------|
| id | Primary key |
| flight_code | Flight identifier |
| origin | Departure city |
| destination | Arrival city |
| flight_date | Date |
| price | Ticket price |
| capacity | Remaining seats |

#### `bookings`
| Column | Description |
|------|-------------|
| id | Primary key |
| flight_id | Related flight |
| user_id | Nullable |
| passenger_name | Name |
| passenger_email | Email |

#### `notification_queue`
| Column | Description |
|------|-------------|
| id | Primary key |
| email | Guest email |
| name | Guest name |
| type | Notification type |

---

## Design Decisions

- Microservices architecture for modularity
- IAM separated to avoid tight coupling
- Queue used instead of immediate user creation
- Background scheduler for async processing
- AI isolated as independent service
- JWT for stateless authentication
- Guests allowed without authentication
- Admin actions strictly protected

---

## Assumptions

- One booking reduces capacity by 1
- Miles conversion: `1 USD = 100 Miles`
- Guests can book without accounts
- Admin users are trusted
- Background jobs do not block bookings
- ML predictions are advisory until saved

---

## Issues Encountered

- JWT validation differences between local IAM and Cognito
- AWS Cognito JWKS configuration complexity
- Multi-service startup coordination
- Queue visibility during testing
- Environment variable synchronization

All issues were resolved or documented.

---

## How to Run Locally

### Install dependencies
```bash
npm install
```
### Start services (5 terminals)
```bash
# Terminal 1 – IAM Service
cd iam-service
node index.js

# Terminal 2 – Flight Service
cd flight-service
node index.js

# Terminal 3 – API Gateway
cd api-gateway
node index.js

# Terminal 4 – ML Service
cd ml-service
python app.py

# Terminal 5 – Client
cd client
npm run dev
```

---

## Project Video

Video Link: https://drive.google.com/file/d/1l5DRW8_vxIcazljwLkEL6PXM4yNz7dA9/view?usp=sharing

---

## Summary

This project demonstrates:

- Microservices architecture
- Authentication & authorization
- Queue-based background processing
- AI integration
- Role-based access control
- Realistic airline booking workflows
  
All project requirements were successfully implemented, tested, and documented.

