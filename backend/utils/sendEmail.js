// Sends email via Brevo's HTTPS Transactional Email API (not SMTP).
// Render's free tier blocks outbound SMTP ports (25/465/587), so the
// SMTP-relay approach can't work there — the HTTP API uses port 443
// like any normal web request, so it isn't affected by that block.
const sendEmail = async ({ email, subject, message }) => {
  try {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'content-type': 'application/json',
        'api-key': process.env.BREVO_API_KEY, // Brevo API key, NOT the SMTP key
      },
      body: JSON.stringify({
        sender: { email: process.env.BREVO_SENDER_EMAIL, name: 'ShopNest Support' }, // must be a verified sender in Brevo
        to: [{ email }],
        subject,
        htmlContent: message,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`Brevo API responded with ${response.status}: ${errorBody}`);
    }

    console.log(`Email successfully sent to ${email}`);
  } catch (error) {
    console.error(`Failed to send email to ${email}: ${error.message}`);
  }
};

module.exports = sendEmail;