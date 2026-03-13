const { pool } = require('pg');
const db = require('./db');

const initDb = async () => {
    try {
        // Create Users Table
        await db.query(`
      CREATE TABLE IF NOT EXISTS sm_users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        username VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

        // Create Subscriptions Table
        await db.query(`
      CREATE TABLE IF NOT EXISTS sm_subscriptions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES sm_users(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        provider VARCHAR(255),
        category VARCHAR(255),
        amount DECIMAL(10, 2) NOT NULL,
        currency VARCHAR(10) DEFAULT 'INR',
        billing_cycle VARCHAR(50) NOT NULL,
        next_billing_date DATE,
        trial_end_date DATE,
        status VARCHAR(50) DEFAULT 'active',
        cancel_url VARCHAR(500),
        payment_method VARCHAR(255),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

        // Create Categories Table
        await db.query(`
      CREATE TABLE IF NOT EXISTS sm_subscription_categories (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        user_id UUID REFERENCES sm_users(id) ON DELETE CASCADE
      );
    `);

        // Create Payments Table
        await db.query(`
      CREATE TABLE IF NOT EXISTS sm_payments (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        subscription_id UUID REFERENCES sm_subscriptions(id) ON DELETE CASCADE,
        amount DECIMAL(10, 2) NOT NULL,
        payment_date DATE NOT NULL
      );
    `);

        console.log("Database tables created successfully.");
    } catch (err) {
        console.error("Error creating tables:", err);
    } finally {
        process.exit();
    }
};

initDb();
