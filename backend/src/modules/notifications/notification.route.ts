import { Router, Response } from "express";
import { prisma } from "../../config/db.js";
import { authenticateToken } from "../../middleware/auth.middleware.js";
import { AuthenticatedRequest } from "../../types/index.js";
 
const notificationRouter = Router();
 
// Every notification route needs a signed-in user, and only ever touches that user's own rows.
notificationRouter.use((req, res, next) => authenticateToken(req as AuthenticatedRequest, res, next));
 
// GET /api/notifications?limit=30&unread=true
notificationRouter.get("/", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id as string;
    const rawLimit = Number(req.query.limit);
    const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 30;
    const unreadOnly = req.query.unread === "true";
 
    const [items, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId, ...(unreadOnly ? { isRead: false } : {}) },
        orderBy: { createdAt: "desc" },
        take: limit,
      }),
      prisma.notification.count({ where: { userId, isRead: false } }),
    ]);
 
    res.json({ success: true, data: items, unreadCount });
  } catch (error) {
    console.error("[NotificationRouter] GET / error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
});
 
// PATCH /api/notifications/read-all  (declared before "/:id/read" so it is never mistaken for an id)
notificationRouter.patch("/read-all", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const result = await prisma.notification.updateMany({
      where: { userId: req.user?.id as string, isRead: false },
      data: { isRead: true },
    });
    res.json({ success: true, updated: result.count });
  } catch (error) {
    console.error("[NotificationRouter] PATCH /read-all error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
});
 
// PATCH /api/notifications/:id/read
notificationRouter.patch("/:id/read", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    // updateMany with userId in the filter = ownership check in one query
    const result = await prisma.notification.updateMany({
      where: { id: req.params.id as string, userId: req.user?.id as string },
      data: { isRead: true },
    });
    if (result.count === 0) {
      res.status(404).json({ success: false, message: "Notification not found" });
      return;
    }
    res.json({ success: true });
  } catch (error) {
    console.error("[NotificationRouter] PATCH /:id/read error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
});
 
// DELETE /api/notifications/:id
notificationRouter.delete("/:id", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const result = await prisma.notification.deleteMany({
      where: { id: req.params.id as string, userId: req.user?.id as string },
    });
    if (result.count === 0) {
      res.status(404).json({ success: false, message: "Notification not found" });
      return;
    }
    res.json({ success: true });
  } catch (error) {
    console.error("[NotificationRouter] DELETE /:id error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
});
 
export default notificationRouter;
 
