import express from "express";
import Ride from "../../models/ride.model.js";

const router = express.Router();

router.get("/:rideId/messages", async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.rideId).select("messages");
    if (!ride) return res.status(404).json({ message: "Ride not found" });

    const messages = [...(ride.messages || [])].sort(
      (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
    );

    return res.json({ messages });
  } catch (err) {
    console.error("GET RIDE MESSAGES ERROR:", err);
    return res.status(500).json({ message: "Failed to fetch messages" });
  }
});

router.post("/:rideId/messages", async (req, res) => {
  try {
    const { userId, text } = req.body || {};
    if (!userId || !String(text || "").trim()) {
      return res.status(400).json({ message: "userId and text are required" });
    }

    const ride = await Ride.findById(req.params.rideId);
    if (!ride) return res.status(404).json({ message: "Ride not found" });

    const isDriver = ride.driver?.userId === userId;
    const isPassenger = (ride.passengers || []).some(
      (p) =>
        p.userId === userId ||
        (p.bookedBy === userId &&
          ["requested", "confirmed"].includes(String(p.status || "").toLowerCase())),
    );

    if (!isDriver && !isPassenger) {
      return res.status(403).json({ message: "Not allowed to chat on this ride" });
    }

    const nextMessage = {
      userId,
      text: String(text).trim(),
      createdAt: new Date(),
    };

    ride.messages = [...(ride.messages || []), nextMessage];
    await ride.save();

    return res.status(201).json({ message: nextMessage });
  } catch (err) {
    console.error("POST RIDE MESSAGE ERROR:", err);
    return res.status(500).json({ message: "Failed to send message" });
  }
});

export default router;
