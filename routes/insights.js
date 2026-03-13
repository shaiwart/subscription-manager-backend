const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken } = require('../middlewares/authMiddleware');

router.use(authenticateToken);

// Get Dashboard Insights
router.get('/', async (req, res) => {
    try {
        const userId = req.user.id;

        // 1. Total Monthly and Yearly Recurring Cost (only active subscriptions)
        // We normalize everything to monthly and yearly.
        // Assuming amount is per billing_cycle.
        // Monthly cycle = amount/month, yearly = amount*12/year. etc.
        // Actually Monthly = amount * 1, Yearly = amount / 12 for monthly cost.
        const subsQuery = await db.query('SELECT name, amount, billing_cycle, category, status, next_billing_date, trial_end_date FROM sm_subscriptions WHERE user_id = $1 AND status = $2', [userId, 'active']);
        const subs = subsQuery.rows;

        let totalMonthly = 0;
        let totalYearly = 0;

        const categoryBreakdown = {};
        const upcomingRenewals = [];
        const trialEndingSoon = [];

        const today = new Date();
        const nextMonth = new Date();
        nextMonth.setMonth(nextMonth.getMonth() + 1);

        subs.forEach(sub => {
            let monthlyCost = 0;
            let yearlyCost = 0;

            const amt = parseFloat(sub.amount);

            if (sub.billing_cycle === 'monthly') {
                monthlyCost = amt;
                yearlyCost = amt * 12;
            } else if (sub.billing_cycle === 'yearly') {
                monthlyCost = amt / 12;
                yearlyCost = amt;
            } else if (sub.billing_cycle === 'weekly') {
                monthlyCost = amt * 4.33;
                yearlyCost = amt * 52;
            } else if (sub.billing_cycle === 'quarterly') {
                monthlyCost = amt / 3;
                yearlyCost = amt * 4;
            } else if (sub.billing_cycle === '2 yearly') {
                monthlyCost = amt / 24;
                yearlyCost = amt / 2;
            } else if (sub.billing_cycle === '3 yearly') {
                monthlyCost = amt / 36;
                yearlyCost = amt / 3;
            } else if (sub.billing_cycle === '5 yearly') {
                monthlyCost = amt / 60;
                yearlyCost = amt / 5;
            }

            totalMonthly += monthlyCost;
            totalYearly += yearlyCost;

            if (!categoryBreakdown[sub.category]) {
                categoryBreakdown[sub.category] = 0;
            }
            categoryBreakdown[sub.category] += monthlyCost;

            // Renewals and trials checking
            if (sub.next_billing_date) {
                const nextBilling = new Date(sub.next_billing_date);
                if (nextBilling >= today && nextBilling <= nextMonth) {
                    upcomingRenewals.push(sub);
                }
            }

            if (sub.trial_end_date) {
                const trialEnd = new Date(sub.trial_end_date);
                if (trialEnd >= today && trialEnd <= nextMonth) {
                    trialEndingSoon.push(sub);
                }
            }
        });

        // Sort upcomingRenewals and trialEndingSoon by date (nearest first)
        upcomingRenewals.sort((a, b) => new Date(a.next_billing_date) - new Date(b.next_billing_date));
        trialEndingSoon.sort((a, b) => new Date(a.trial_end_date) - new Date(b.trial_end_date));

        res.json({
            totalMonthlyCost: totalMonthly.toFixed(2),
            totalYearlyCost: totalYearly.toFixed(2),
            categoryBreakdown,
            upcomingRenewals,
            trialEndingSoon
        });

    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
