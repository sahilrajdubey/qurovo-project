import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

export class JsonStoreError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JsonStoreError";
  }
}

const globalForJsonStore = globalThis as typeof globalThis & {
  __jsonStoreLocks?: Map<string, Promise<void>>;
};

function getLockRegistry(): Map<string, Promise<void>> {
  if (!globalForJsonStore.__jsonStoreLocks) {
    globalForJsonStore.__jsonStoreLocks = new Map<string, Promise<void>>();
  }
  return globalForJsonStore.__jsonStoreLocks;
}

/**
 * Thread-safe (in-process across all Next.js route bundles) atomic JSON file store.
 */
export function createJsonStore<T>(filePath: string, defaultValue: T) {
  const resolvedPath = path.resolve(filePath);

  function withLock<R>(operation: () => Promise<R>): Promise<R> {
    const registry = getLockRegistry();
    const currentChain = registry.get(resolvedPath) ?? Promise.resolve();
    const next = currentChain.then(operation, operation);
    const tail = next.then(
      () => undefined,
      () => undefined,
    );
    registry.set(resolvedPath, tail);
    return next;
  }

  async function ensureParentDir(): Promise<void> {
    await fs.mkdir(path.dirname(resolvedPath), { recursive: true });
  }

  async function readRaw(): Promise<T> {
    await ensureParentDir();
    try {
      const content = await fs.readFile(resolvedPath, "utf-8");
      if (content.trim() === "") {
        await writeAtomic(defaultValue);
        return structuredClone(defaultValue);
      }
      const parsed: unknown = JSON.parse(content);
      if (Array.isArray(defaultValue) && !Array.isArray(parsed)) {
        throw new JsonStoreError(`Expected JSON array in ${path.basename(resolvedPath)}`);
      }
      return parsed as T;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        await writeAtomic(defaultValue);
        return structuredClone(defaultValue);
      }
      if (error instanceof JsonStoreError) {
        throw error;
      }
      throw new JsonStoreError(
        `Failed to read JSON data from ${path.basename(resolvedPath)}: ${
          error instanceof Error ? error.message : "Invalid JSON"
        }`,
      );
    }
  }

  async function writeAtomic(data: T): Promise<void> {
    await ensureParentDir();
    const dir = path.dirname(resolvedPath);
    const base = path.basename(resolvedPath);
    const tmpPath = path.join(dir, `.${base}.${process.pid}.${crypto.randomUUID()}.tmp`);
    const serialized = JSON.stringify(data, null, 2) + "\n";

    try {
      await fs.writeFile(tmpPath, serialized, { encoding: "utf-8", mode: 0o600 });
      await fs.rename(tmpPath, resolvedPath);
    } catch (error) {
      await fs.unlink(tmpPath).catch(() => undefined);
      throw error;
    }
  }

  return {
    read(): Promise<T> {
      return withLock(() => readRaw());
    },
    update<R>(
      updater: (current: T) => Promise<{ data: T; result: R }> | { data: T; result: R },
    ): Promise<R> {
      return withLock(async () => {
        const current = await readRaw();
        const { data, result } = await updater(current);
        await writeAtomic(data);
        return result;
      });
    },
  };
}
