export interface ExamUrlConfig {
  systemId?: string;
  topicIds?: string[];
  tableName?: string;
  isFromGmLink: boolean;
}

const MAX_TABLE_NAME_LENGTH = 48;

function normalizeTableName(value: string | null | undefined): string | undefined {
  const normalized = value?.replace(/\s+/g, ' ').trim();
  return normalized ? normalized.slice(0, MAX_TABLE_NAME_LENGTH) : undefined;
}

export function parseExamUrl(search: string): ExamUrlConfig {
  const params = new URLSearchParams(search);
  const rawSystem = params.get('system')?.trim() || undefined;
  const rawTopics = params.get('topics')?.trim() || undefined;
  const rawTable = normalizeTableName(params.get('table'));

  const topicIds = rawTopics
    ? rawTopics
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    : undefined;

  return {
    systemId: rawSystem,
    topicIds: topicIds && topicIds.length > 0 ? topicIds : undefined,
    tableName: rawTable,
    isFromGmLink: Boolean(rawSystem || (topicIds && topicIds.length > 0) || rawTable),
  };
}

export function buildExamLink(params: {
  systemId: string;
  topicIds: string[];
  tableName?: string;
}): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';

  url.searchParams.set('system', params.systemId);
  if (params.topicIds.length > 0) {
    url.searchParams.set('topics', params.topicIds.join(','));
  }

  const trimmedTable = normalizeTableName(params.tableName);
  if (trimmedTable) {
    url.searchParams.set('table', trimmedTable);
  }

  return url.toString();
}
