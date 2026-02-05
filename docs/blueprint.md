# **App Name**: myUang

## Core Features:

- Google Authentication: Allow users to sign in using their Google accounts.
- Dashboard Overview: Display total balance, income, and expenses in a minimalist dashboard.
- Transaction List: Show a list of recent transactions with category icons (using Lucide Icons).
- Add Transaction Form: A modal/popup form to add new transactions (type, amount, category, date).
- Transaction Storage: Store transaction data in Firestore under a 'transactions' collection.
- Data Security: Ensure users can only access their own data by filtering transactions based on 'userId'.
- Real-time Updates: Use Firestore's `onSnapshot` to update balances in real-time without page refresh.

## Style Guidelines:

- Primary color: A desaturated light blue (#D1E4F3) for a clean, calming background.
- Background color: White (#FFFFFF) to provide a clean base for financial information.
- Accent color: A light, analogous blue (#9AC6EA), but noticeably brighter than the primary.
- Use green for income amounts and red for expense amounts.
- Body and headline font: 'Inter' sans-serif for a modern and readable interface.
- Employ Lucide Icons for transaction categories, providing clear visual cues.
- Design a clean, minimalist dashboard layout with clear separation of elements.