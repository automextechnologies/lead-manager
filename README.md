# Eldroplus Leads

A mobile friendly lead management app built with Next.js, React, TypeScript, and MongoDB through Mongoose.

## Configure

1. Copy `.env.example` to `.env.local`.
2. Set `MONGODB_URI` to the MongoDB Atlas connection string and set a long random `AUTH_SECRET`.
3. Run `npm install` and `npm run dev`.
4. Open `http://localhost:3000` and create the first account. Registration creates a private workspace and a General list.

MongoDB credentials are only read by server routes. Keep `.env.local` private and never expose the connection string through a `NEXT_PUBLIC_` variable.

## Features

- Email/password sessions with HttpOnly cookies.
- Multiple workspaces with independent users, lists, and leads.
- Workspace member management for registered users.
- Lead assignment and assignment history.
- Append-only follow-up history with rescheduling, completion, and missed states.
- Workspace dashboard counts and follow-up views.

## Build and checks

```bash
npm run lint
npx tsc --noEmit
npm run build
```
