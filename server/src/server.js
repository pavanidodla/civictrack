import 'dotenv/config'; // must be the first import so env vars exist for the other modules
import app from './app.js';
import connectDB from './config/db.js';
import ensureDefaultAccounts from './seed/bootstrap.js';

import { escalateOverdue } from './utils/sla.js';

const PORT = process.env.PORT || 5000;

if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
  console.error('Missing MONGO_URI or JWT_SECRET. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

connectDB()
  .then(async () => {
    if (process.env.NODE_ENV !== 'production') {
      try {
        await ensureDefaultAccounts();
      } catch (err) {
        console.error('Could not create the default accounts:', err.message);
      }
    }
    const check = () => escalateOverdue().catch((e) => console.error('Escalation check failed:', e.message));
    check();
    setInterval(check, 60 * 60 * 1000);
    app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('Database connection failed:', err.message);
    process.exit(1);
  });