
const { Resend } = require("resend");

async function sendPasswordResetEmail(email, otp) {
  const expires = process.env.OTP_EXPIRES_MINUTES || 5;

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { data, error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL,
      to: email,
      subject: "Reset your password",

      text: `Your password reset code is ${otp}. It expires in ${expires} minutes.`,

      html: `
        <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto; padding: 20px;">
          <h2>Password reset</h2>

          <p>Use this code to reset your password:</p>

          <h1 style="letter-spacing: 6px; font-size: 32px;">
            ${otp}
          </h1>

          <p>This code expires in ${expires} minutes.</p>

          <p>If you did not request this code, ignore this email.</p>
        </div>
      `,
    });

    if (error) {
      console.error("Resend email error:", error);
      throw new Error("Failed to send password reset email");
    }

    console.log("OTP email sent successfully:", data.id);

    return data;
  } catch (error) {
    console.error("Email service error:", error.message);
    throw error;
  }
}

module.exports = {
  sendPasswordResetEmail,
};
