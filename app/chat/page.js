import { Suspense } from 'react';
import ChatView from '../../components/ChatView';

export const metadata = { title: 'Chat', description: 'League smack feed and drafts' };

export default function ChatPage() {
  // ChatView reads ?a=&b= with useSearchParams, which needs a Suspense boundary.
  return <Suspense fallback={null}><ChatView /></Suspense>;
}
