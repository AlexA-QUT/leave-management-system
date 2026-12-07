// Seed script for testing sort/filter performance (IALMS-2, NFR-04)
// Creates 1 manager + 5 employees and 1,000 leave requests in the database from .env
//
//   node scripts/seedLeaves.js          -> adds the seed data (removes old seed data first)
//   node scripts/seedLeaves.js --clear  -> removes the seed data only
//
// Only touches users with an @seed.test email and their leave requests, so real data is safe.
// Do NOT run this against the team's live database.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const Leave = require('../models/Leave');

const SEED_DOMAIN = '@seed.test';
const PASSWORD = 'Password123';
const LEAVE_COUNT = 1000;

const TYPES = Leave.schema.path('type').enumValues;     // Annual, Personal
const STATUSES = Leave.schema.path('status').enumValues; // Pending, Approved, Rejected
const REASONS = ['Family holiday', 'Medical appointment', 'Moving house', 'Wedding', 'Rest day', 'Course'];

const pick = (list) => list[Math.floor(Math.random() * list.length)];

// a random start date in 2026-2027, and an end date 0-10 days later
const randomDates = () => {
    const start = new Date(2026, 0, 1);
    start.setDate(start.getDate() + Math.floor(Math.random() * 700));
    const end = new Date(start);
    end.setDate(end.getDate() + Math.floor(Math.random() * 11));
    return { startDate: start, endDate: end };
};

const clearSeedData = async () => {
    const seedUsers = await User.find({ email: { $regex: `${SEED_DOMAIN}$` } }).select('_id');
    const ids = seedUsers.map((u) => u._id);
    const { deletedCount: leaves } = await Leave.deleteMany({ employee: { $in: ids } });
    const { deletedCount: users } = await User.deleteMany({ _id: { $in: ids } });
    console.log(`Removed ${users} seed users and ${leaves} seed leave requests`);
};

const seed = async () => {
    await clearSeedData(); // start fresh each time

    // User.create runs the password hashing hook in the User model
    await User.create({ name: 'Seed Manager', email: `manager${SEED_DOMAIN}`, password: PASSWORD, role: 'manager' });
    const employees = [];
    for (let i = 1; i <= 5; i += 1) {
        employees.push(await User.create({
            name: `Seed Employee ${i}`, email: `employee${i}${SEED_DOMAIN}`, password: PASSWORD, role: 'employee',
        }));
    }

    const leaves = Array.from({ length: LEAVE_COUNT }, () => {
        const status = pick(STATUSES);
        return {
            employee: pick(employees)._id,
            type: pick(TYPES),
            ...randomDates(),
            reason: pick(REASONS),
            status,
            managerComment: status === 'Rejected' ? 'Not enough cover that week' : undefined,
        };
    });
    await Leave.insertMany(leaves); // one bulk insert instead of 1,000 separate saves

    await Leave.syncIndexes(); // make sure the IALMS-2 indexes exist
    console.log(`Created 1 manager, ${employees.length} employees and ${LEAVE_COUNT} leave requests`);
    console.log(`Log in as manager${SEED_DOMAIN} or employee1${SEED_DOMAIN} with password ${PASSWORD}`);
};

const run = async () => {
    if (!process.env.MONGO_URI) {
        console.error('MONGO_URI is missing - check backend/.env');
        process.exit(1);
    }
    await mongoose.connect(process.env.MONGO_URI);
    try {
        if (process.argv.includes('--clear')) await clearSeedData();
        else await seed();
    } finally {
        await mongoose.disconnect();
    }
};

run().catch((error) => {
    console.error('Seed failed:', error.message);
    process.exit(1);
});