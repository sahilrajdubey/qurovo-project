import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email address is required.")
  .email("Please enter a valid email address.")
  .max(254, "Email address is too long.")
  .transform((val) => val.toLowerCase());

export const signupPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters long.")
  .max(128, "Password must be 128 characters or fewer.")
  .refine((val) => /[A-Za-z]/.test(val), {
    message: "Password must contain at least one letter.",
  })
  .refine((val) => /\d/.test(val), {
    message: "Password must contain at least one number.",
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required.").max(128, "Invalid password."),
});

export const signupSchema = z
  .object({
    email: emailSchema,
    password: signupPasswordSchema,
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const deleteUserSchema = z.object({
  id: z.string().trim().min(1, "User ID is required."),
});
