const bcrypt = require("bcrypt");
const User = require("../../models/User");
const { generateOtp, verifyOtp } = require("../../services/otp/otpService");
const { sendPasswordResetEmail } = require("../emailService");
const { generateToken } = require("./jwtService");
const UserLibrary = require("../../models/UserLibrary");

async function signup(email, password, userName) {
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await User.findOne({
    email: normalizedEmail,
  });

  if (existingUser) {
    throw createError("An account with this email already exists", 409);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await User.create({
    userName,
    email: normalizedEmail,
    passwordHash,
  });

  await UserLibrary.create({
    user: user._id,
    books: [],
    caption: "",
    libraryName: userName + "'s library",
  });

  return createSession(user);
}

async function resetPasswordRequest(email) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({
    email: normalizedEmail,
  });

  if (!user) {
    throw createError("User does not exist!", 404);
  }

  const otp = await generateOtp(user._id);
  await sendPasswordResetEmail(user.email, otp);

  return {
    message: "Password reset otp has been sent to your email.",
  };
}

async function resetPassword(email, otp, newPassword) {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({
    email: normalizedEmail,
  });

  if (!user) {
    throw createError("User does not exist!", 404);
  }

  await verifyOtp(user._id, otp);
  const hashedPassword = await bcrypt.hash(newPassword, 12);
  user.passwordHash = hashedPassword;
  await user.save();

  return {
    message: "Password reset successfully.",
  };
}

async function login(email, password) {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({
    email: normalizedEmail,
  }).select("+passwordHash");

  if (!user) {
    throw createError("Invalid email or password", 401);
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);

  if (!passwordMatches) {
    throw createError("Invalid email or password", 401);
  }

  return createSession(user);
}

function createSession(user) {
  return {
    user: {
      id: user._id,
      email: user.email,
    },
    token: generateToken(user),
  };
}

function createError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

module.exports = {
  signup,
  login,
  resetPassword,
  resetPasswordRequest,
};
