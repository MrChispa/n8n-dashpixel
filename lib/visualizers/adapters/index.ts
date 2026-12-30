import { createN8nDataSource, mapN8nToSnapshot, n8nDataSource } from "./n8n";

export type { N8nAdapterOptions, N8nAdapterRawData } from "./n8n";
export { createN8nDataSource, mapN8nToSnapshot, n8nDataSource };

/**
 * Adapter registry.
 *
 * A future backend (for example a Mastra CRM) only needs to implement
 * `VisualizerDataSource` and register it here — visualizers never change.
 * The Mastra contract is documented in `docs/visualizers-data-contract.md`.
 */
export const dataSources = {
  n8n: n8nDataSource,
} as const;

export type DataSourceId = keyof typeof dataSources;
