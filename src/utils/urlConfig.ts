export interface ExamUrlConfig {
  systemId?: string;
  topicIds?: string[];
  tableName?: string;
  isFromGmLink: boolean;
}

export function parseExamUrl(search: string): ExamUrlConfig {
  const params = new URLSearchParams(search);
  const rawSystem = params.get('system')?.trim() || undefined;
  const rawTopics = params.get('topics')?.trim() || undefined;
  const rawTable = params.get('table')?.trim() || undefined;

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

  const trimmedTable = params.tableName?.trim();
  if (trimmedTable) {
    url.searchParams.set('table', trimmedTable);
  }

  return url.toString();
}
