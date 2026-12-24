import { Pool } from "pg";
import type { DependencyConfig } from "../config/dependencies.js";
import type { Dependency } from "./service.js";

export function createPostgres(config: DependencyConfig["postgres"]): Dependency {
  const pool = new Pool({ ...config, statement_timeout: config.query_timeout });
  // pg removes broken idle clients. The next probe reports current availability.
  pool.on("error", () => {});

  return {
    async check() {
      // Pool.query releases on success and discards clients on errors, including read timeouts.
      const result = await pool.query<number[]>({ text: "SELECT 1;", rowMode: "array" });
      return result.rows[0]?.[0] === 1;
    },
    close: () => pool.end(),
  };
}
