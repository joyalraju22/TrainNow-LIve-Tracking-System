const fs = require('fs');
const path = require('path');

const USAGE_FILE = path.join(__dirname, '../usage.json');
const DAILY_LIMIT = 2; // 2 requests per day
const MONTHLY_LIMIT = 50; // Total 50 requests

const quotaManager = {
    getUsage: () => {
        try {
            if (!fs.existsSync(USAGE_FILE)) {
                return { daily: {}, monthly: 0, lastReset: new Date().toISOString() };
            }
            return JSON.parse(fs.readFileSync(USAGE_FILE, 'utf8'));
        } catch (err) {
            return { daily: {}, monthly: 0, lastReset: new Date().toISOString() };
        }
    },

    saveUsage: (usage) => {
        fs.writeFileSync(USAGE_FILE, JSON.stringify(usage, null, 2));
    },

    checkQuota: () => {
        const usage = quotaManager.getUsage();
        const today = new Date().toISOString().split('T')[0];

        // Reset check (if month changed, but here we just focus on hard limits)
        // For simplicity, we just track total and daily

        const todayCount = usage.daily[today] || 0;

        if (usage.monthly >= MONTHLY_LIMIT) {
            return { allowed: false, reason: "Monthly official quota reached (50/50). Resets next month." };
        }

        if (todayCount >= DAILY_LIMIT) {
            return { allowed: false, reason: "Daily budget reached (2/2). Wait until tomorrow to save your quota!" };
        }

        return { allowed: true, remainingToday: DAILY_LIMIT - todayCount, remainingMonthly: MONTHLY_LIMIT - usage.monthly };
    },

    recordUsage: () => {
        const usage = quotaManager.getUsage();
        const today = new Date().toISOString().split('T')[0];

        usage.daily[today] = (usage.daily[today] || 0) + 1;
        usage.monthly += 1;

        quotaManager.saveUsage(usage);
    }
};

module.exports = quotaManager;
