const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const UserBook = require("../models/UserBook");
const UserLibrary = require("../models/UserLibrary");

const PAGE_SIZE = 25;
const SESSION_SECONDS = 30 * 60;
const audience = "bookshelf-admin";
const issuer = "bookshelf";

function adminConfig() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const hash = process.env.ADMIN_PASSWORD_HASH;
  const secret = process.env.ADMIN_JWT_SECRET;
  if (!email || !hash || !secret || secret.length < 32 || secret === process.env.JWT_SECRET) {
    throw Object.assign(new Error("Admin sign-in is not configured."), { statusCode: 503 });
  }
  return { email, hash, secret };
}

async function login(email, password) {
  const admin = adminConfig();
  const passwordMatches = Buffer.byteLength(password) <= 72 && await bcrypt.compare(password, admin.hash);
  if (!passwordMatches || email.trim().toLowerCase() !== admin.email) {
    throw Object.assign(new Error("Invalid admin email or password."), { statusCode: 401 });
  }
  const token = jwt.sign({}, admin.secret, {
    algorithm: "HS256",
    subject: admin.email,
    audience,
    issuer,
    expiresIn: SESSION_SECONDS,
  });
  return { token, expiresIn: SESSION_SECONDS };
}

function verifySession(token) {
  const admin = adminConfig();
  return jwt.verify(token, admin.secret, {
    algorithms: ["HS256"],
    subject: admin.email,
    audience,
    issuer,
  });
}

async function stats(page) {
  const [result] = await UserLibrary.aggregate([
    {
      $lookup: {
        from: UserBook.collection.name,
        localField: "books",
        foreignField: "_id",
        pipeline: [{
          $group: {
            _id: null,
            totalBooks: { $sum: 1 },
            booksRead: { $sum: { $cond: [{ $eq: ["$read", true] }, 1, 0] } },
          },
        }],
        as: "bookCounts",
      },
    },
    {
      $project: {
        libraryName: 1,
        totalBooks: { $ifNull: [{ $arrayElemAt: ["$bookCounts.totalBooks", 0] }, 0] },
        booksRead: { $ifNull: [{ $arrayElemAt: ["$bookCounts.booksRead", 0] }, 0] },
      },
    },
    {
      $facet: {
        totals: [{
          $group: {
            _id: null,
            totalLibraries: { $sum: 1 },
            totalBooks: { $sum: "$totalBooks" },
            booksRead: { $sum: "$booksRead" },
          },
        }],
        libraries: [
          { $sort: { libraryName: 1, _id: 1 } },
          { $skip: (page - 1) * PAGE_SIZE },
          { $limit: PAGE_SIZE },
          { $project: { _id: 0, id: "$_id", name: "$libraryName", totalBooks: 1, booksRead: 1 } },
        ],
      },
    },
  ]);
  const { totalLibraries = 0, totalBooks = 0, booksRead = 0 } = result?.totals[0] ?? {};
  return {
    summary: { totalLibraries, totalBooks, booksRead, unreadBooks: totalBooks - booksRead },
    libraries: result?.libraries ?? [],
    page,
    totalPages: Math.max(1, Math.ceil(totalLibraries / PAGE_SIZE)),
  };
}

module.exports = { login, verifySession, stats, PAGE_SIZE };
