import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin, isServerSupabaseConfigured } from '@/lib/supabaseServer';
import {
  generatePasswordResetToken,
  hashPassword,
  verifyPasswordResetToken,
} from '@/lib/tokenSecurity';
import { doPhoneNumbersMatch } from '@/lib/phoneUtils';

function parseProfileMeta(avatarUrl?: string | null): Record<string, any> {
  if (!avatarUrl) return {};
  if (avatarUrl.startsWith('meta:')) {
    try {
      return JSON.parse(avatarUrl.replace('meta:', ''));
    } catch {
      return {};
    }
  }
  if (avatarUrl.startsWith('campus_id:')) {
    return { campus_id: avatarUrl.replace('campus_id:', '') };
  }
  if (avatarUrl.startsWith('dept_ids:')) {
    try {
      return { department_ids: JSON.parse(avatarUrl.replace('dept_ids:', '')) };
    } catch {
      return {};
    }
  }
  return {};
}

function getEffectiveCampusId(p: any, meta: Record<string, any>): string | undefined {
  return (
    p.campus_id ||
    meta.campus_id ||
    (p.role === 'student' && p.usn_faculty_id
      ? `YEN-${String(p.usn_faculty_id).replace(/[^a-zA-Z0-9]/g, '').slice(-6)}`
      : undefined)
  );
}

async function findMatchingProfile(identifier: string, roleMode?: 'student' | 'faculty') {
  if (!isServerSupabaseConfigured || !supabaseAdmin) return null;

  const { data: profiles, error } = await supabaseAdmin.from('profiles').select('*');
  if (error || !profiles) return null;

  const clean = identifier.trim().toLowerCase();
  const cleanUpper = identifier.trim().toUpperCase();

  for (const p of profiles) {
    const meta = parseProfileMeta(p.avatar_url);
    const campusId = getEffectiveCampusId(p, meta);

    if (roleMode === 'faculty' && p.role === 'student') continue;
    if (roleMode === 'student' && p.role !== 'student') continue;

    if (roleMode === 'faculty') {
      // Faculties identify with their email ID
      if (p.email && p.email.toLowerCase() === clean) {
        return { profile: p, meta, campusId };
      }
    } else if (roleMode === 'student') {
      // Students identify with their Campus ID or Email ID (plus USN fallback)
      const matchEmail = p.email && p.email.toLowerCase() === clean;
      const matchCampus = campusId && campusId.toUpperCase() === cleanUpper;
      const matchUsn = p.usn_faculty_id && p.usn_faculty_id.toUpperCase() === cleanUpper;
      if (matchEmail || matchCampus || matchUsn) {
        return { profile: p, meta, campusId };
      }
    } else {
      const matchEmail = p.email && p.email.toLowerCase() === clean;
      const matchCampus = campusId && campusId.toUpperCase() === cleanUpper;
      const matchUsn = p.usn_faculty_id && p.usn_faculty_id.toUpperCase() === cleanUpper;
      if (matchEmail || matchCampus || matchUsn) {
        return { profile: p, meta, campusId };
      }
    }
  }

  return null;
}

export async function POST(req: NextRequest) {
  if (!isServerSupabaseConfigured || !supabaseAdmin) {
    return NextResponse.json(
      { success: false, configured: false, error: 'Database service not configured on server.' },
      { status: 500 }
    );
  }

  try {
    const body = await req.json();
    const { action, identifier, phone, roleMode, token, newPassword } = body;

    if (action === 'lookup') {
      if (!identifier || !String(identifier).trim()) {
        return NextResponse.json(
          {
            success: false,
            error:
              roleMode === 'student'
                ? 'Please enter your Campus ID or Email ID.'
                : 'Please enter your Email ID.',
          },
          { status: 400 }
        );
      }

      if (!phone || !String(phone).trim()) {
        return NextResponse.json(
          { success: false, error: 'Please enter your registered phone number to verify your identity.' },
          { status: 400 }
        );
      }

      const found = await findMatchingProfile(String(identifier), roleMode);
      if (!found) {
        return NextResponse.json(
          {
            success: false,
            error:
              roleMode === 'student'
                ? 'No student account found matching that Campus ID or Email ID.'
                : roleMode === 'faculty'
                ? 'No faculty account found matching that Email ID.'
                : 'No account found matching that Email ID or Campus ID.',
          },
          { status: 404 }
        );
      }

      const { profile, campusId } = found;
      if (!profile.phone) {
        return NextResponse.json(
          {
            success: false,
            error: 'No phone number is registered on this account. Please contact your Program Manager.',
          },
          { status: 400 }
        );
      }

      if (!doPhoneNumbersMatch(profile.phone, String(phone))) {
        return NextResponse.json(
          {
            success: false,
            error: 'Phone number does not match the registered number for this account.',
          },
          { status: 401 }
        );
      }

      const resetToken = generatePasswordResetToken(profile.id, String(identifier).trim());

      return NextResponse.json({
        success: true,
        token: resetToken,
        profile: {
          id: profile.id,
          full_name: profile.full_name,
          email: profile.email,
          role: profile.role,
          campus_id: campusId,
          usn_faculty_id: profile.usn_faculty_id,
        },
      });
    }

    if (action === 'verify_token') {
      if (!token) {
        return NextResponse.json({ success: false, error: 'Missing reset token.' }, { status: 400 });
      }
      const check = verifyPasswordResetToken(String(token));
      if (!check.valid || !check.profileId) {
        return NextResponse.json({ success: false, error: check.reason || 'Invalid reset token.' }, { status: 400 });
      }

      const { data: profile, error } = await supabaseAdmin
        .from('profiles')
        .select('*')
        .eq('id', check.profileId)
        .maybeSingle();

      if (error || !profile) {
        return NextResponse.json({ success: false, error: 'Account not found.' }, { status: 404 });
      }

      const meta = parseProfileMeta(profile.avatar_url);
      const campusId = getEffectiveCampusId(profile, meta);

      return NextResponse.json({
        success: true,
        profile: {
          id: profile.id,
          full_name: profile.full_name,
          email: profile.email,
          role: profile.role,
          campus_id: campusId,
          usn_faculty_id: profile.usn_faculty_id,
        },
      });
    }

    if (action === 'confirm') {
      if (!newPassword || String(newPassword).length < 6) {
        return NextResponse.json(
          { success: false, error: 'New password must be at least 6 characters long.' },
          { status: 400 }
        );
      }

      let targetProfile: any = null;
      let existingMeta: Record<string, any> = {};
      let resolvedCampusId: string | undefined;

      if (token) {
        const check = verifyPasswordResetToken(String(token));
        if (!check.valid || !check.profileId) {
          return NextResponse.json(
            { success: false, error: check.reason || 'Reset session expired. Please verify your ID/Email again.' },
            { status: 400 }
          );
        }
        const { data: profile } = await supabaseAdmin
          .from('profiles')
          .select('*')
          .eq('id', check.profileId)
          .maybeSingle();
        if (profile) {
          targetProfile = profile;
          existingMeta = parseProfileMeta(profile.avatar_url);
          resolvedCampusId = getEffectiveCampusId(profile, existingMeta);
        }
      } else if (identifier && phone) {
        const found = await findMatchingProfile(String(identifier), roleMode);
        if (found && doPhoneNumbersMatch(found.profile.phone, String(phone))) {
          targetProfile = found.profile;
          existingMeta = found.meta;
          resolvedCampusId = found.campusId;
        }
      } else {
        return NextResponse.json(
          { success: false, error: 'Phone number verification is required before resetting password.' },
          { status: 401 }
        );
      }

      if (!targetProfile) {
        return NextResponse.json(
          { success: false, error: 'Unable to locate user account for password reset.' },
          { status: 404 }
        );
      }

      const passwordHash = hashPassword(String(newPassword));
      const updatedMeta = {
        ...existingMeta,
        ...(resolvedCampusId ? { campus_id: resolvedCampusId } : {}),
        has_custom_password: true,
        password_hash: passwordHash,
      };
      const avatarUrl = `meta:${JSON.stringify(updatedMeta)}`;

      // 1. Update Supabase Auth user password
      try {
        const { error: authUpdateErr } = await supabaseAdmin.auth.admin.updateUserById(targetProfile.id, {
          password: String(newPassword),
        });
        if (authUpdateErr) {
          // If auth user id differs, look up by email and update or create
          const { data: usersList } = await supabaseAdmin.auth.admin.listUsers();
          const existingAuth = usersList?.users?.find(
            (u) => u.email?.toLowerCase() === targetProfile.email?.toLowerCase()
          );
          if (existingAuth) {
            await supabaseAdmin.auth.admin.updateUserById(existingAuth.id, {
              password: String(newPassword),
            });
          } else if (targetProfile.email) {
            await supabaseAdmin.auth.admin.createUser({
              email: targetProfile.email,
              password: String(newPassword),
              email_confirm: true,
              user_metadata: { full_name: targetProfile.full_name, role: targetProfile.role },
            });
          }
        }
      } catch (authErr) {
        console.warn('Supabase auth password update notice:', authErr);
      }

      // 2. Persist hashed password & metadata flag on profiles table
      const { error: profileUpdateErr } = await supabaseAdmin
        .from('profiles')
        .update({ avatar_url: avatarUrl })
        .eq('id', targetProfile.id);

      if (profileUpdateErr) {
        return NextResponse.json(
          { success: false, error: profileUpdateErr.message || 'Failed to update password in profile.' },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        message: 'Password reset successful! You can now sign in with your new password.',
        role: targetProfile.role,
        email: targetProfile.email,
        campus_id: resolvedCampusId,
      });
    }

    return NextResponse.json({ success: false, error: 'Unsupported action.' }, { status: 400 });
  } catch (err: any) {
    console.error('Password reset route error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error.' },
      { status: 500 }
    );
  }
}
