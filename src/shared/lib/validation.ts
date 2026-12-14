import z from "zod";

export const requiredString = (message: string) => {
  return z.string({ error: message }).trim().min(1, message);
};
