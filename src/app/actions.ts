'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export async function logout() {
  const configuredLogin = process.env.LOGIN_URL;
  if (!configuredLogin) throw new Error('LOGIN_URL is not configured');

  const login = new URL(configuredLogin);
  (await cookies()).delete('itpc_token');
  redirect(new URL(`/center/auth/logout${login.search}`, login).href);
}
