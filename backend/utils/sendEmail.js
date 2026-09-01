const nodemailer = require('nodemailer');

const sendEmail = async ({ email, subject, message }) => {
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.BREVO_SMTP_HOST || 'smtp-relay.brevo.com',
      port: Number(process.env.BREVO_SMTP_PORT) || 587,
      secure: false, // Brevo SMTP relay uses STARTTLS on port 587, not implicit TLS
      auth: {
        user: process.env.BREVO_SMTP_USER, // your Brevo SMTP login (looks like an email address)
        pass: process.env.BREVO_SMTP_KEY,  // your Brevo SMTP key, NOT your account password
      },
    });

    const mailOptions = {
      from: `"ShopNest Support" <${process.env.BREVO_SENDER_EMAIL}>`, // must be a verified sender in Brevo
      to: email,
      subject: subject,
      html: message,
    };

    await transporter.sendMail(mailOptions);
    console.log(`Email successfully sent to ${email}`);
  } catch (error) {
    console.error(`Failed to send email to ${email}: ${error.message}`);
  }
};

module.exports = sendEmail;