import { auth } from './firebase';

// Enhanced API client that includes Firebase auth token
export async function authenticatedApiRequest(method: string, url: string, data?: any) {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('401: User not authenticated');
  }

  const token = await user.getIdToken();
  
  const response = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: data ? JSON.stringify(data) : undefined,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(`${response.status}: ${errorData.message || response.statusText}`);
  }

  return response.json();
}