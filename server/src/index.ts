import "dotenv/config";
import cors from "cors";
import express from "express";
import { connectDB } from "./config/db.js";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware.js";
import { authRouter } from "./routes/auth.routes.js";
import { backupRouter } from "./routes/backup.routes.js";
import { bookingRouter } from "./routes/booking.routes.js";
import { landingRouter } from "./routes/landing.routes.js";
import { messageRouter } from "./routes/message.routes.js";
import { contactRouter } from "./routes/contact.routes.js";
import { experienceRouter, faqRouter, packageRouter, photoRouter, postRouter, socialRouter } from "./routes/content.routes.js";
import { projectRouter } from "./routes/project.routes.js";
import { renderRouter } from "./routes/render.routes.js";
import { reviewRouter } from "./routes/review.routes.js";
import { sitemapRouter } from "./routes/sitemap.routes.js";
import { statsRouter } from "./routes/stats.routes.js";
import { uploadRouter } from "./routes/upload.routes.js";
import { scheduleBackups } from "./utils/backup.js";
import { scheduleRetention } from "./utils/retention.js";

const app = express();

// In production requests go through Traefik then nginx; trusting exactly those
// two hops gives the real client IP to the rate limiter without letting
// clients spoof it through X-Forwarded-For
app.set("trust proxy", process.env.TRUST_PROXY ? Number(process.env.TRUST_PROXY) : 0);

// Content-Disposition carries the name of downloaded files (backups)
app.use(cors({ origin: process.env.FRONTEND_URL, exposedHeaders: ["Content-Disposition"] }));
app.use(express.json());

app.use("/api/auth", authRouter);
app.use("/api/projects", projectRouter);
app.use("/api/socials", socialRouter);
app.use("/api/photos", photoRouter);
app.use("/api/reviews", reviewRouter);
app.use("/api/packages", packageRouter);
app.use("/api/experiences", experienceRouter);
app.use("/api/faqs", faqRouter);
app.use("/api/posts", postRouter);
app.use("/api/contact", contactRouter);
app.use("/api/uploads", uploadRouter);
app.use("/api/stats", statsRouter);
app.use("/api/backups", backupRouter);
app.use("/api/bookings", bookingRouter);
app.use("/api/messages", messageRouter);
app.use("/api/landings", landingRouter);
app.use("/api/sitemap.xml", sitemapRouter);
app.use("/api/render", renderRouter);

app.use(notFoundHandler);
app.use(errorHandler);

const port = process.env.PORT ? Number(process.env.PORT) : 4000;

connectDB()
  .then(() => {
    scheduleRetention();
    scheduleBackups();
    app.listen(port, () => {
      console.log(`Server listening on port ${port}`);
    });
  })
  .catch((err) => {
    console.error("Failed to connect to MongoDB", err);
    process.exit(1);
  });
