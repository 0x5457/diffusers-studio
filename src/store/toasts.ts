import { toast as sonner } from "sonner";

/** Thin wrapper over Sonner so feature code keeps a tiny, consistent toast API. */
export const toast = {
  info: (title: string, message?: string) => sonner(title, { description: message }),
  success: (title: string, message?: string) => sonner.success(title, { description: message }),
  warning: (title: string, message?: string) => sonner.warning(title, { description: message }),
  error: (title: string, message?: string) => sonner.error(title, { description: message, duration: 10000 }),
};
