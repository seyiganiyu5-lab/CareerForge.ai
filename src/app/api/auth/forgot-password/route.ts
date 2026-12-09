import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { SUPABASE_SIGN_IN_TIMEOUT_MS } from '@/lib/supabase/fetch-with-timeout';
import { getSiteUrl } from '@/lib/auth/profile';
import { validateEmail } from '@/lib/auth/utils';
import { getClientIp, tooManyAttempts } from '@/lib/rate-limit';
import type { PasswordResetResponse } from '@/lib/auth/types';

export async function POST(request: NextRequest) {
  try {
    const { email } = (await request.json()) as { email?: string };

    if (typeof email !== 'string' || !email) {
      return NextResponse.json({ success: false, error: 'Email is required' } satisfies PasswordResetResponse, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!validateEmail(normalizedEmail)) {
      return NextResponse.json({ success: false, error: 'Invalid email format' } satisfies PasswordResetResponse, { status: 400 });
    }
    const limited = await tooManyAttempts([[`reset:email:${normalizedEmail}`, 3], [`reset:ip:${getClientIp(request)}`, 10]]);
    if (limited) return limited;

    const supabase = await createClient({ timeoutMs: SUPABASE_SIGN_IN_TIMEOUT_MS });
    const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
      redirectTo: `${getSiteUrl(request)}/auth/confirm?next=/reset-password`,
    });

    if (error?.status === 429) {
      return NextResponse.json(
        { success: false, error: 'Too many requests. Please wait a minute and try again.' } satisfies PasswordResetResponse,
        { status: 429 }
      );
    }
    if (error) {
      console.error('Forgot password error:', error);
    }

    // Same answer whether or not the account exists, so emails can't be probed
    return NextResponse.json({
      success: true,
      message: 'If an account with that email exists, a password reset link has been sent.',
    } satisfies PasswordResetResponse);
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json({ success: false, error: 'An unexpected error occurred' } satisfies PasswordResetResponse, { status: 500 });
  }
}
