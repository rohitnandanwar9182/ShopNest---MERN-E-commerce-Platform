const User = require("../model/User");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const sendEmail = require("../utils/sendEmail");

const OTP_EXPIRY_MINUTES = 10;
const OTP_RESEND_COOLDOWN_SECONDS = 60;
const MAX_OTP_ATTEMPTS = 5;

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "30d" });
};

const generateOtp = () => String(Math.floor(100000 + Math.random() * 900000));

const sendOtpEmail = async (user, otp) => {
  const message = `
    <h2>Welcome to ShopNest, ${user.name}!</h2>
    <p>Thanks for registering. Use the code below to verify your email address.</p>
    <p style="font-size: 24px; font-weight: bold; letter-spacing: 4px;">${otp}</p>
    <p>This code expires in ${OTP_EXPIRY_MINUTES} minutes. If you didn't request this, you can ignore this email.</p>
  `;
  await sendEmail({
    email: user.email,
    subject: "Verify your ShopNest account",
    message,
  });
};

// Step 1: create the account (unverified) and email an OTP.
// No JWT is issued here — the account cannot be used until verifyOtp succeeds.
const registerUser = async (req, res) => {
  try {
    const name = req.body.name?.trim();
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are required" });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser && existingUser.isVerified) {
      return res.status(400).json({ message: "User already exists" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const otp = generateOtp();
    const otpHash = await bcrypt.hash(otp, salt);
    const otpExpires = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    let user;
    if (existingUser && !existingUser.isVerified) {
      // A previous registration attempt never got verified — overwrite it
      // with the fresh details/password instead of creating a duplicate.
      existingUser.name = name;
      existingUser.password = hashedPassword;
      existingUser.otpHash = otpHash;
      existingUser.otpExpires = otpExpires;
      existingUser.otpAttempts = 0;
      existingUser.otpLastSentAt = new Date();
      user = await existingUser.save();
    } else {
      user = await User.create({
        name,
        email,
        password: hashedPassword,
        otpHash,
        otpExpires,
        otpLastSentAt: new Date(),
      });
    }

    await sendOtpEmail(user, otp);

    res.status(201).json({
      message: "Registration successful. Check your email for a verification code.",
      email: user.email,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Step 2: verify the OTP. Only on success is the account marked verified
// and a JWT issued — this is the point at which the user is actually logged in.
const verifyOtp = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const otp = req.body.otp?.trim();

    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }

    const user = await User.findOne({ email }).select("+otpHash +otpExpires +otpAttempts");
    if (!user) {
      return res.status(404).json({ message: "No pending registration found for this email" });
    }
    if (user.isVerified) {
      return res.status(400).json({ message: "This account is already verified. Please log in." });
    }
    if (!user.otpHash || !user.otpExpires || user.otpExpires < new Date()) {
      return res.status(400).json({ message: "OTP has expired. Please request a new one." });
    }
    if (user.otpAttempts >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({ message: "Too many incorrect attempts. Please request a new OTP." });
    }

    const isMatch = await bcrypt.compare(otp, user.otpHash);
    if (!isMatch) {
      user.otpAttempts += 1;
      await user.save();
      return res.status(400).json({ message: "Incorrect OTP. Please try again." });
    }

    user.isVerified = true;
    user.otpHash = undefined;
    user.otpExpires = undefined;
    user.otpAttempts = 0;
    user.otpLastSentAt = undefined;
    await user.save();

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Lets an unverified user request a fresh OTP (e.g. the first one expired).
const resendOtp = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const user = await User.findOne({ email }).select("+otpLastSentAt");
    if (!user) {
      return res.status(404).json({ message: "No pending registration found for this email" });
    }
    if (user.isVerified) {
      return res.status(400).json({ message: "This account is already verified. Please log in." });
    }
    if (user.otpLastSentAt) {
      const secondsSinceLast = (Date.now() - user.otpLastSentAt.getTime()) / 1000;
      if (secondsSinceLast < OTP_RESEND_COOLDOWN_SECONDS) {
        const wait = Math.ceil(OTP_RESEND_COOLDOWN_SECONDS - secondsSinceLast);
        return res.status(429).json({ message: `Please wait ${wait}s before requesting another OTP.` });
      }
    }

    const salt = await bcrypt.genSalt(10);
    const otp = generateOtp();
    user.otpHash = await bcrypt.hash(otp, salt);
    user.otpExpires = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
    user.otpAttempts = 0;
    user.otpLastSentAt = new Date();
    await user.save();

    await sendOtpEmail(user, otp);

    res.json({ message: "A new OTP has been sent to your email." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const loginUser = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }
    const user = await User.findOne({ email });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        message: "Please verify your email before logging in.",
        needsVerification: true,
        email: user.email,
      });
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getUsers = async (req, res) => {
  try {
    const users = await User.find({}).select('-password');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};



module.exports = { registerUser, verifyOtp, resendOtp, loginUser, getUsers };