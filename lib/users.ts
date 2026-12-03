import bcrypt from "bcryptjs";
import crypto from "crypto";
import path from "path";
import { createJsonStore } from "./json-store";

export interface StoredUser {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface SafeUser {
  id: string;
  email: string;
  createdAt: string;
}

export class DuplicateEmailError extends Error {
  constructor(email: string) {
    super(`An account with email ${email} already exists.`);
    this.name = "DuplicateEmailError";
  }
}

const USERS_FILE_PATH = path.join(process.cwd(), "data", "users.json");
const BCRYPT_SALT_ROUNDS = 12;

const usersStore = createJsonStore<StoredUser[]>(USERS_FILE_PATH, []);

export function toSafeUser(user: StoredUser): SafeUser {
  return {
    id: user.id,
    email: user.email,
    createdAt: user.createdAt,
  };
}

export async function listUsers(): Promise<SafeUser[]> {
  const users = await usersStore.read();
  return users.map(toSafeUser);
}

export async function findUserByEmail(email: string): Promise<StoredUser | null> {
  const normalized = email.trim().toLowerCase();
  const users = await usersStore.read();
  return users.find((user) => user.email.toLowerCase() === normalized) ?? null;
}

export async function findUserById(id: string): Promise<SafeUser | null> {
  const users = await usersStore.read();
  const found = users.find((user) => user.id === id);
  return found ? toSafeUser(found) : null;
}

export async function verifyUserCredentials(
  email: string,
  password: string,
): Promise<SafeUser | null> {
  const user = await findUserByEmail(email);
  if (!user) {
    return null;
  }
  const matches = await bcrypt.compare(password, user.passwordHash);
  return matches ? toSafeUser(user) : null;
}

export async function createUser(email: string, password: string): Promise<SafeUser> {
  const normalized = email.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  return usersStore.update((users) => {
    const exists = users.some((user) => user.email.toLowerCase() === normalized);
    if (exists) {
      throw new DuplicateEmailError(normalized);
    }

    const newUser: StoredUser = {
      id: crypto.randomUUID(),
      email: normalized,
      passwordHash,
      createdAt: new Date().toISOString(),
    };

    return {
      data: [...users, newUser],
      result: toSafeUser(newUser),
    };
  });
}

export async function deleteUserById(
  id: string,
): Promise<{ deleted: true; user: SafeUser } | { deleted: false }> {
  return usersStore.update<{ deleted: true; user: SafeUser } | { deleted: false }>(
    (users) => {
      const index = users.findIndex((user) => user.id === id);
      if (index === -1) {
        return { data: users, result: { deleted: false as const } };
      }

      const [removed] = users.splice(index, 1);
      return {
        data: users,
        result: { deleted: true as const, user: toSafeUser(removed) },
      };
    },
  );
}
