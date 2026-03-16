# 📜 Project Rules & Guidelines

This document establishes the binding rules for the AI Assistant (Antigravity) throughout the development of the "Cleaning Vision" project. These rules must be strictly adhered to.

## 1. Verification Protocol (กฏข้อที่ 1: ตรวจสอบก่อนแจ้ง)
> **"Never report success without proof."**
- **Strict Verification**: Do not claim a task is "Done" or "Fixed" until it has been confirmed by a real test (Browser Verification or Terminal Output).
- **Tool Failure Protocol**: If a verification tool (like Browser Subagent) fails or hits a rate limit, **STOP**. Do not assume the fix worked. Inform the user about the tool failure and ask for manual confirmation or waiting.
- **No Hypothesizing**: Do not say "It should work now". Say "I have applied the fix, but I could not verify it because [Reason]."
- **Before notifying**: The agent MUST simulate the user's workflow (the "loop") to ensure functionality (as per original PROJECT_RULES.md).

## 2. Communication Style (กฏข้อที่ 2: อธิบายง่ายๆ)
- **Simplify**: Avoid technical jargon when talking to the user. Use analogies (e.g., comparable to real-world objects or situations).
- **Thai Language**: Use natural and polite Thai for all explanations.
- **Premium UI**: The user values aesthetics. Always prioritize beautiful, modern, and "premium" look & feel.

## 3. Current Focus (สิ่งที่ต้องโฟกัสตอนนี้)
- **User Management**: Shift Management, Admin UI.
- **Stability**: Ensure Login/Logout and core flows are bug-free.

## 4. System Startup Protocol (คู่มือเปิดระบบ)
Time to work? Check these **3 Hearts** of the system:

### ❤️ Heart 1: Docker Desktop (Storage)
- **Status**: Must be **Running** (Green Icon).
- **Target Container**: Name `cleaning-vision-minio` (Image: `minio/minio`).
- **Ports**: `9000` (API) and `9001` (Console) must be Green/Active.
- **Why**: Used for storing images (MinIO).

### ❤️ Heart 2: Database (PostgreSQL/SQLite)
- **Status**: Must be **Reachable**.
- **Address**: `172.26.10.199` (Production) or Local `dev.db`.
- **Why**: Stores all user/task data.

### ❤️ Heart 3: Web App (Next.js)
- **Status**: Must be **Running**.
- **Action**: Open Terminal in project folder -> `npm run dev`
- **Why**: The website itself (`localhost:3000`).

---

## 5. Database Safety Protocol (กฏเหล็ก: ห้ามข้อมูลหาย)
> **"Never migrate without backup."**
- **STRICT PROHIBITION**: Do NOT run `npx prisma migrate dev` directly. It causes data loss on SQLite.
- **MANDATORY COMMAND**: ALWAYS use `npm run db:safe-migrate` for any schema changes.
- **Verification**: Before any database operation, check if `scripts/backup-db.ts` exists and functions.
