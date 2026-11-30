import { prisma } from "../config/db.js";
import { sendMail } from "./mail.service.js";

interface NotifyInput {
  userId: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  /** When set, an email is also sent to this address. */
  email?: string;
}

/** Creates an in-app notification (and optionally an email). Never throws. */
export async function notifyUser(input: NotifyInput): Promise<void> {
  try {
    await prisma.notification.create({
      data: {
        userId: input.userId,
        type: input.type,
        title: input.title,
        message: input.message,
        link: input.link ?? null,
      },
    });
  } catch (error) {
    console.error("[Notification] Could not save notification:", error);
  }

  if (input.email) {
    // Fire and forget: sendMail never rejects.
    void sendMail(input.email, input.title, input.title, input.message);
  }
}