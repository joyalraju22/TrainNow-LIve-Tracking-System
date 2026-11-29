const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
    service: 'gmail', // Standard configuration for Gmail
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

const sendOTP = async (email, otpCode) => {
    // If credentials are not configured, boldly log it out to the console for development testing
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        console.log(`\n==============================================`);
        console.log(`🔒 [MFA SIMULATION] EMAIL NOT CONFIGURED`);
        console.log(`📧 To: ${email}`);
        console.log(`🔑 OTP Code: ${otpCode}`);
        console.log(`==============================================\n`);
        return true;
    }

    try {
        const mailOptions = {
            from: `"Premium Train Tracking" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: '🛡️ Secure Initialization: Your Access Code',
            html: `
                <div style="font-family: Arial, sans-serif; padding: 30px; background-color: #050508; color: #fff; border-radius: 10px; border: 1px solid rgba(212,175,55,0.3); text-align: center;">
                    <h2 style="color: #d4af37; letter-spacing: 2px;">AUTHORIZATION REQUIRED</h2>
                    <p style="color: #c9c9c9; font-size: 1.1rem; margin-bottom: 30px;">
                        A login attempt was initiated. Please verify your identity using the secured code below.
                    </p>
                    <div style="font-size: 2.5rem; font-weight: 800; letter-spacing: 5px; color: #10b981; background: rgba(16,185,129,0.1); padding: 15px 30px; border-radius: 8px; display: inline-block;">
                        ${otpCode}
                    </div>
                    <p style="color: #888; font-size: 0.9rem; margin-top: 30px;">
                        This code will self-destruct in 10 minutes. If you did not request this, secure your account immediately.
                    </p>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);
        console.log(`OTP transmitted successfully to ${email}`);
        return true;
    } catch (error) {
        console.error("Error dispatching OTP Email:", error);
        throw new Error("Email service is currently unavailable.");
    }
};

module.exports = { sendOTP };
