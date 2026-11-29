import { Router } from "express";
import { HttpError } from "../middleware/errorHandler.js";
import { requireLogin } from "../middleware/requireLogin.js";
import User from "../models/User.js";
import { rankedRatingsFor } from "../models/Rating.js";
import { escapeRegExp } from "../utils/escapeRegExp.js";
import mongoose from "mongoose";
import Dish from "../models/Dish.js";

const router = Router();

router.post("/:username/follow", requireLogin, async (request, response) => {
  const { username } = request.params;
  const userId = request.session.userId;

  const userToFollow = await User.findOne({ username });

  if (!userToFollow) {
    throw new HttpError(404, "User not found");
  }

  if (userToFollow._id.equals(userId)) {
    throw new HttpError(400, "You cannot follow yourself");
  }

  await User.findByIdAndUpdate(userId, { $addToSet: { following: userToFollow._id } });

  response.status(200).json({ message: `You are now following ${username}` });
});

router.delete("/:username/follow", requireLogin, async (request, response) => {
  const { username } = request.params;
  const userId = request.session.userId;

  const userToUnfollow = await User.findOne({ username });

  if (!userToUnfollow) {
    throw new HttpError(404, "User not found");
  }

  if (userToUnfollow._id.equals(userId)) {
    throw new HttpError(400, "You cannot unfollow yourself");
  }

  await User.findByIdAndUpdate(userId, { $pull: { following: userToUnfollow._id } });

  response.status(200).json({ message: `You have unfollowed ${username}` });
});

router.get("/me/following", requireLogin, async (request, response) => {
  const userId = request.session.userId;

  const user = await User.findById(userId).populate("following", "username");

  if (!user) {
    throw new HttpError(404, "User not found");
  }

  response.status(200).json({ following: user.following });
});

router.get("/:username/ratings", requireLogin, async (request, response) => {
  const { username } = request.params;

  const user = await User.findOne({ username });

  if (!user) {
    throw new HttpError(404, "User not found");
  }

  if (!user._id.equals(request.session.userId) && !await User.exists({ _id: request.session.userId, following: user._id })) {
    throw new HttpError(403, "You are not allowed to view this user's ratings");
  }

  const ratings = await rankedRatingsFor(user._id);
  response.json(ratings);
});

router.get("/", requireLogin, async (request, response) => {
  const { search } = request.query;

  if (typeof search !== "string" || search.trim() === "") {
    return response.json([]);
  }

  const escaped = escapeRegExp(search);
  const regex = new RegExp(escaped, "i");

  const users = await User.find({ username: { $regex: regex }, _id: { $ne: request.session.userId } }).select("username").limit(10);
  response.json(users);
});

router.post("/me/want-to-try", requireLogin, async (request, response) => {
  const { dishId } = request.body ?? {};
  if (!mongoose.isValidObjectId(dishId)) {
    throw new HttpError(400, "A valid dish id is required.");
  }

  const dish = await Dish.findById(dishId);
  if (!dish) {
    throw new HttpError(404, "Dish not found.");
  }

  const user = await User.findByIdAndUpdate(request.session.userId, { $addToSet: { wantToTry: dish._id } });
  if (!user) {
    throw new HttpError(404, "User not found.");
  }
  response.status(200).json({ message: `Dish ${dish.name} added to want-to-try list.` });
});

router.delete("/me/want-to-try/:dishId", requireLogin, async (request, response) => {
  const { dishId } = request.params;
  if (!mongoose.isValidObjectId(dishId)) {
    throw new HttpError(400, "A valid dish id is required.");
  }

  // Pull without looking up the dish so ids left behind by a reseed can still be removed.
  const user = await User.findByIdAndUpdate(request.session.userId, { $pull: { wantToTry: dishId } });
  if (!user) {
    throw new HttpError(404, "User not found.");
  }
  response.status(200).json({ message: "Dish removed from want-to-try list." });
});

router.get("/me/want-to-try", requireLogin, async (request, response) => {
  const user = await User.findById(request.session.userId).populate("wantToTry", "name hall");
  if (!user) {
    throw new HttpError(404, "User not found.");
  }

  response.status(200).json({ wantToTry: user.wantToTry });
});

router.get("/:username", async (request, response) => {
  const { username } = request.params;

  const user = await User.findOne({ username }).select("username badges");
  if (!user) {
    throw new HttpError(404, "User not found");
  }

  response.status(200).json(user);
});

export default router;
