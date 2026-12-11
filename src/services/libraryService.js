const User = require("../models/User");
const { eventNames } = require("../models/UserBook");
const UserLibrary = require("../models/UserLibrary");

async function getLibrary(userId) {
  try {
    const user = await User.findById(userId).select(
      "email createdAt",
    );

    if (!user) {
      const error = new Error("user not found!");
      error.statusCode = 404;
      throw error;
    }

    const library = await UserLibrary.findOne({
      user: userId,
    });

    return library;
  } catch (error) {
    throw error;
  }
}

async function getLibraryUrl(userId) {
  try {
    const user = await User.findById(userId).select(
      "email createdAt",
    );

    if (!user) {
      const error = new Error("user not found!");
      error.statusCode = 404;
      throw error;
    }

    const appUrl = process.env.APP_URL ||
      "https://zahiq-ibrahim-bookshelf-nook-library.book-shelf-api.workers.dev";
    const frontendBase = appUrl.endsWith("/") ? appUrl : `${appUrl}/`;
    return new URL(`library/${encodeURIComponent(userId)}`, frontendBase).href;
  } catch (error) {
    throw error;
  }
}

module.exports = { getLibrary, getLibraryUrl };
