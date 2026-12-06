import { type ApiErrorKind, HypelistApiError, type HypelistClient } from "../api/client.ts";
import type { ListSummary } from "../api/schemas.ts";
import type { ProgressFn } from "./plan.ts";

export interface DeleteListsResult {
  deleted: ListSummary[];
  failed: { list: ListSummary; error: string }[];
  /** Set when deletion stopped early due to rate limit, 403/WAF block, expired session, or user cancellation. */
  stopped?: { kind: ApiErrorKind; message: string };
}

/**
 * Deletes the selected lists sequentially through HypelistClient (honoring anti-ban write pacing,
 * circuit breaker, and AbortSignal). Non-fatal per-list errors are collected; fatal errors stop immediately.
 */
export async function deleteLists(
  client: HypelistClient,
  lists: ListSummary[],
  options: { onProgress?: ProgressFn; signal?: AbortSignal } = {},
): Promise<DeleteListsResult> {
  const result: DeleteListsResult = { deleted: [], failed: [] };

  for (let i = 0; i < lists.length; i++) {
    const list = lists[i] as ListSummary;
    if (options.signal?.aborted) {
      result.stopped = { kind: "aborted", message: "Operation cancelled." };
      break;
    }
    options.onProgress?.(`Deleting ${i + 1}/${lists.length}: ${list.title}`);
    try {
      await client.deleteList(list.uid, options.signal);
      result.deleted.push(list);
    } catch (error) {
      if (error instanceof HypelistApiError && error.fatal) {
        result.stopped = { kind: error.kind, message: error.message };
        break;
      }
      result.failed.push({
        list,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return result;
}
