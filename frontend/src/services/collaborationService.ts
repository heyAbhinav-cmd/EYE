import { apiFetch } from '@/utils/mockConfig';
import { extractArray, normaliseConversation, normaliseMessage } from '@/utils/stabiliser';

const PAGE = 'collaboration' as const;

export const collaborationService = {
  async listConversations() {
    const raw = await apiFetch<unknown>(PAGE, '/api/v1/collaboration/conversations');
    return extractArray(raw).map(normaliseConversation);
  },

  async listMessages(conversationId: string) {
    const raw = await apiFetch<unknown>(PAGE, `/api/v1/collaboration/messages/${conversationId}`);
    return extractArray(raw).map(normaliseMessage);
  },

  async postMessage(conversationId: string | null, content: string) {
    return apiFetch(PAGE, '/api/v1/collaboration/messages', {
      method: 'POST',
      body: JSON.stringify({ conversationId, content, type: 'analyst' }),
    });
  },
};
