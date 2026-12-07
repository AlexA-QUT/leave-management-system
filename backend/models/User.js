const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    university: { type: String },
    address: { type: String },
    role: { type: String, enum: ['employee', 'manager', 'hr_admin'], default: 'employee' },
    annualBalance: { type: Number, default: 20 },   // annual leave days left
    personalBalance: { type: Number, default: 10 }, // personal leave days left
});

userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

module.exports = mongoose.model('User', userSchema);