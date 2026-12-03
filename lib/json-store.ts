import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

export class JsonStoreError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JsonStoreError";
  }
}

/**
 * Thread-safe (in-process) atomic JSON file store with per-file write serialization.
 */
export function createJsonStore<T>(filePath: string, defaultValue: T) {
  let lockChain: Promise<void> = Promise.resolve();

  function withLock<R>(operation: () => Promise<R>): Promise<R> {
    const next = lockChain.then(operation, operation);
    lockChain = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }

  async function ensureParentDir(): Promise<void> {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
  }

  async function readRaw(): Promise<T> {
    await ensureParentDir();
    try {
      const content = await fs.readFile(filePath, "utf-8");
      if (content.trim() === "") {
        await writeAtomic(defaultValue);
        return structuredClone(defaultValue);
      }
      const parsed: unknown = JSON.parse(content);
      if (Array.isArray(defaultValue) && !Array.isArray(parsed)) {
        throw new JsonStoreError(`Expected JSON array in ${path.basename(filePath)}`);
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
        `Failed to read JSON data from ${path.basename(filePath)}: ${
          error instanceof Error ? error.message : "Invalid JSON"
        }`,
      );
    }
  }

  async function writeAtomic(data: T): Promise<void> {
    await ensureParentDir();
    const dir = path.dirname(filePath);
    const base = path.basename(filePath);
    const tmpPath = path.join(dir, `.${base}.${process.pid}.${crypto.randomUUID()}.tmp`);
    const serialized = JSON.stringify(data, null, 2) + "\n";

    try {
      await fs.writeFile(tmpPath, serialized, { encoding: "utf-8", mode: 0o600 });
      await fs.rename(tmpPath, filePath);
    } catch (error) {
      await fs.unlink(tmpPath).catch(() => undefined);
      throw error;
    }
  }

  return {
    read(): Promise<T> {
      return withLock(() => readRaw());
    },
    update<R>(updater: (current: T) => Promise<{ data: T; result: R }> | { data: T; result: R }): Promise<R> {
      return withLock(async () => {
        const current = await readRaw();
        const { data, result } = await updater(current);
        await writeAtomic(data);
        return result;
      });
    },
  };
}
