const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken } = require('../middlewares/authMiddleware');

router.use(authenticateToken);

// Create Subscription
router.post('/', async (req, res) => {
    try {
        const {
            name, provider, category, amount, currency,
            billing_cycle, next_billing_date, trial_end_date,
            payment_method, notes
        } = req.body;

        const newSub = await db.query(
            `INSERT INTO sm_subscriptions 
      (user_id, name, provider, category, amount, currency, billing_cycle, next_billing_date, trial_end_date, payment_method, notes) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *`,
            [req.user.id, name, provider, category, amount, currency || 'INR', billing_cycle, next_billing_date, trial_end_date, payment_method, notes]
        );

        res.status(201).json(newSub.rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get all subscriptions
router.get('/', async (req, res) => {
    try {
        const subs = await db.query('SELECT * FROM sm_subscriptions WHERE user_id = $1 ORDER BY next_billing_date ASC', [req.user.id]);
        res.json(subs.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get a specific subscription
router.get('/:id', async (req, res) => {
    try {
        const sub = await db.query('SELECT * FROM sm_subscriptions WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
        if (sub.rows.length === 0) return res.status(404).json({ error: 'Not found' });
        res.json(sub.rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: 'Server error' });
    }
});

// Update Subscription
router.put('/:id', async (req, res) => {
    try {
        const {
            name, provider, category, amount, currency,
            billing_cycle, next_billing_date, trial_end_date,
            status, cancel_url, payment_method, notes
        } = req.body;

        const updatedSub = await db.query(
            `UPDATE sm_subscriptions SET 
        name = COALESCE($1, name), 
        provider = COALESCE($2, provider), 
        category = COALESCE($3, category), 
        amount = COALESCE($4, amount), 
        currency = COALESCE($5, currency), 
        billing_cycle = COALESCE($6, billing_cycle), 
        next_billing_date = COALESCE($7, next_billing_date), 
        trial_end_date = COALESCE($8, trial_end_date), 
        status = COALESCE($9, status), 
        cancel_url = COALESCE($10, cancel_url), 
        payment_method = COALESCE($11, payment_method), 
        notes = COALESCE($12, notes),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $13 AND user_id = $14 RETURNING *`,
            [name, provider, category, amount, currency, billing_cycle, next_billing_date, trial_end_date, status, cancel_url, payment_method, notes, req.params.id, req.user.id]
        );

        if (updatedSub.rows.length === 0) return res.status(404).json({ error: 'Not found' });
        res.json(updatedSub.rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: 'Server error' });
    }
});

// Delete/Archive Subscription
router.delete('/:id', async (req, res) => {
    try {
        // We can either delete or mark as cancelled. Let's delete for simplicity as requested by CRUD, 
        // or we use PUT to update status. For DELETE method, we'll actually delete it.
        const deletedSub = await db.query('DELETE FROM sm_subscriptions WHERE id = $1 AND user_id = $2 RETURNING *', [req.params.id, req.user.id]);
        if (deletedSub.rows.length === 0) return res.status(404).json({ error: 'Not found' });
        res.json({ message: 'Subscription deleted' });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
