import {
  CATEGORY_LABELS,
  DEPARTMENT_BY_CATEGORY,
  buildVijayawadaSampleIncidents,
} from '../data/mock';
import { getSupabaseClient, isSupabaseConfigured, supabase } from './supabase';
import type {
  AIAnalysisResult,
  AdminNeedsReviewItem,
  AgentLogRow,
  ComplaintRow,
  ComplaintStatus,
  IncidentRow,
  IncidentStatus,
  LandingStat,
  SubmitComplaintInput,
  SwiftServiceResponse,
  UserRole,
  UserSession,
} from '../types/civic';

/**
 * CivicPulse AI — Supabase Data Access Layer
 * ---------------------------------------------------------------------------
 * All auth, database queries, storage uploads, and edge function invocations
 * live in this file. Every Supabase error is logged to console.error.
 */

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, data] = dataUrl.split(',');
  const mimeMatch = header.match(/data:([^;]+)/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/svg+xml';

  if (header.includes(';base64')) {
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  }

  return new Blob([decodeURIComponent(data)], { type: mime });
}

function logSupabaseError(context: string, error: unknown): void {
  console.error(`[CivicPulse Supabase] ${context}:`, error);
}

async function resolveOrCreateUserRole(userId: string): Promise<UserRole> {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from('profiles')
    .select('id, role')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    logSupabaseError('Failed to fetch profile role', error);
    return 'citizen';
  }

  if (data && (data.role === 'admin' || data.role === 'citizen')) {
    return data.role;
  }

  // Fallback insert if trigger did not create a profile row yet
  const { error: insertError } = await client
    .from('profiles')
    .insert({ id: userId, role: 'citizen' });

  if (insertError) {
    logSupabaseError('Failed to insert default citizen profile', insertError);
  }

  return 'citizen';
}

function formatUserName(email: string, metadata?: Record<string, unknown>): string {
  const fullName = typeof metadata?.full_name === 'string' ? metadata.full_name.trim() : '';
  if (fullName) return fullName;
  const prefix = email.split('@')[0]?.replace(/[._-]+/g, ' ') || 'Citizen';
  return prefix.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export async function getCurrentSession(): Promise<UserSession | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  const { data, error } = await supabase.auth.getUser();
  if (error) {
    // AuthSessionMissingError is expected when signed out
    if (!error.message?.toLowerCase().includes('session missing')) {
      logSupabaseError('auth.getUser failed', error);
    }
    return null;
  }

  if (!data.user) return null;
  const role = await resolveOrCreateUserRole(data.user.id);
  const email = data.user.email ?? '';

  return {
    id: data.user.id,
    name: formatUserName(email, data.user.user_metadata),
    email,
    role,
  };
}

export function subscribeToAuthChanges(callback: () => void): () => void {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange(() => {
    callback();
  });
  return () => {
    data.subscription.unsubscribe();
  };
}

export async function loginUser(params: {
  email: string;
  password: string;
}): Promise<UserSession> {
  const client = getSupabaseClient();
  const { data, error } = await client.auth.signInWithPassword({
    email: params.email.trim(),
    password: params.password,
  });

  if (error) {
    logSupabaseError('auth.signInWithPassword failed', error);
    throw new Error(error.message || 'Unable to sign in with those credentials.');
  }

  if (!data.user) {
    throw new Error('Authentication succeeded but no user was returned.');
  }

  const role = await resolveOrCreateUserRole(data.user.id);
  const email = data.user.email ?? params.email.trim();

  return {
    id: data.user.id,
    name: formatUserName(email, data.user.user_metadata),
    email,
    role,
  };
}

export async function signupUser(params: {
  name: string;
  email: string;
  password: string;
}): Promise<{ session: UserSession | null; needsEmailConfirmation: boolean }> {
  const client = getSupabaseClient();
  const { data, error } = await client.auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      data: {
        full_name: params.name.trim(),
      },
    },
  });

  if (error) {
    logSupabaseError('auth.signUp failed', error);
    throw new Error(error.message || 'Unable to create your account.');
  }

  if (!data.user) {
    throw new Error('Signup succeeded but no user record was returned.');
  }

  if (!data.session) {
    return { session: null, needsEmailConfirmation: true };
  }

  const role = await resolveOrCreateUserRole(data.user.id);
  const email = data.user.email ?? params.email.trim();

  return {
    session: {
      id: data.user.id,
      name: formatUserName(email, data.user.user_metadata),
      email,
      role,
    },
    needsEmailConfirmation: false,
  };
}

export async function logoutUser(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) {
    logSupabaseError('auth.signOut failed', error);
    throw new Error(error.message);
  }
}

export async function getLandingStats(): Promise<LandingStat[]> {
  if (!isSupabaseConfigured || !supabase) {
    return [
      {
        id: 'total',
        label: 'Total incidents',
        value: 0,
        suffix: '',
        detail: 'Connect Supabase in .env to view live counts',
      },
      {
        id: 'resolved',
        label: 'Issues resolved',
        value: 0,
        suffix: '',
        detail: 'Verified municipal closures',
      },
      {
        id: 'duplicates',
        label: 'Duplicate reports merged',
        value: 0,
        suffix: '',
        detail: 'Clustered into single prioritized work orders',
      },
      {
        id: 'high_priority',
        label: 'High-severity open',
        value: 0,
        suffix: '',
        detail: 'Severity 4–5 incidents awaiting closure',
      },
    ];
  }

  const { data, error } = await supabase
    .from('incidents')
    .select('status, severity, complaint_count');

  if (error) {
    logSupabaseError('Failed to fetch landing stats from incidents', error);
    throw new Error('Could not load live city telemetry.');
  }

  const rows = (data ?? []) as Pick<IncidentRow, 'status' | 'severity' | 'complaint_count'>[];
  const totalIncidents = rows.length;
  const resolvedCount = rows.filter((r) => r.status === 'resolved').length;
  const mergedDuplicates = rows.reduce(
    (sum, r) => sum + Math.max(0, (r.complaint_count ?? 1) - 1),
    0,
  );
  const highSeverityOpen = rows.filter(
    (r) => r.severity >= 4 && r.status !== 'resolved' && r.status !== 'rejected',
  ).length;

  return [
    {
      id: 'total',
      label: 'Total incidents',
      value: totalIncidents,
      suffix: '',
      detail: 'Active & historical clusters tracked in Supabase',
    },
    {
      id: 'resolved',
      label: 'Issues resolved',
      value: resolvedCount,
      suffix: '',
      detail: 'Verified field closures across departments',
    },
    {
      id: 'duplicates',
      label: 'Duplicate reports merged',
      value: mergedDuplicates,
      suffix: '',
      detail: 'Extra citizen reports grouped into existing incidents',
    },
    {
      id: 'high_priority',
      label: 'High-severity open',
      value: highSeverityOpen,
      suffix: '',
      detail: 'Severity 4–5 issues prioritized for action',
    },
  ];
}

export async function getIncidents(): Promise<IncidentRow[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  const { data, error } = await supabase
    .from('incidents')
    .select('*')
    .order('priority_score', { ascending: false });

  if (error) {
    logSupabaseError('Failed to load incidents', error);
    throw new Error('Could not load incidents from Supabase.');
  }

  return (data ?? []) as IncidentRow[];
}

export async function getMyComplaints(): Promise<ComplaintRow[]> {
  const client = getSupabaseClient();
  const { data: userData, error: userError } = await client.auth.getUser();

  if (userError || !userData.user) {
    if (userError) logSupabaseError('auth.getUser in getMyComplaints', userError);
    throw new Error('Please sign in to view your submitted complaints.');
  }

  const { data, error } = await client
    .from('complaints')
    .select('*')
    .eq('user_id', userData.user.id)
    .order('created_at', { ascending: false });

  if (error) {
    logSupabaseError('Failed to load citizen complaints', error);
    throw new Error('Could not load your complaints. Please try again.');
  }

  return (data ?? []) as ComplaintRow[];
}

export async function deleteMyComplaint(
  complaint: Pick<ComplaintRow, 'id' | 'photo_url'>,
): Promise<void> {
  const client = getSupabaseClient();
  const { data: userData, error: userError } = await client.auth.getUser();

  if (userError || !userData.user) {
    if (userError) logSupabaseError('auth.getUser in deleteMyComplaint', userError);
    throw new Error('Please sign in to delete your complaint.');
  }

  const { data, error } = await client
    .from('complaints')
    .delete()
    .eq('id', complaint.id)
    .eq('user_id', userData.user.id)
    .select('id');

  if (error) {
    logSupabaseError(`Failed to delete complaint ${complaint.id}`, error);
    throw new Error(error.message || 'Could not delete complaint. Please try again.');
  }

  if (!data || data.length === 0) {
    const msg =
      'Complaint could not be deleted. Check that your Supabase RLS policy allows citizens to delete their own complaints.';
    logSupabaseError(`Delete returned 0 rows for complaint ${complaint.id}`, msg);
    throw new Error(msg);
  }

  // Best-effort cleanup of the uploaded photo in complaint-photos bucket
  const marker = '/object/public/complaint-photos/';
  const idx = complaint.photo_url.indexOf(marker);
  if (idx !== -1) {
    const objectPath = decodeURIComponent(complaint.photo_url.slice(idx + marker.length));
    const { error: storageError } = await client.storage
      .from('complaint-photos')
      .remove([objectPath]);
    if (storageError) {
      logSupabaseError(`Non-blocking storage cleanup failed for ${objectPath}`, storageError);
    }
  }
}

export async function submitComplaint(
  input: SubmitComplaintInput,
  onStage?: (stageIndex: number) => void,
): Promise<AIAnalysisResult> {
  const client = getSupabaseClient();

  onStage?.(0); // Uploading

  const { data: userData, error: userError } = await client.auth.getUser();
  if (userError || !userData.user) {
    if (userError) logSupabaseError('auth.getUser in submitComplaint', userError);
    throw new Error('Please sign in before submitting a complaint.');
  }

  const userId = userData.user.id;
  let uploadPayload: File | Blob;
  let contentType = 'image/jpeg';
  let ext = 'jpg';

  if (input.photoFile) {
    uploadPayload = input.photoFile;
    contentType = input.photoFile.type || 'image/jpeg';
    const rawExt = input.photoFile.name.split('.').pop()?.toLowerCase();
    if (rawExt && /^[a-z0-9]+$/.test(rawExt)) ext = rawExt;
  } else if (input.photoDataUrl) {
    uploadPayload = dataUrlToBlob(input.photoDataUrl);
    contentType = uploadPayload.type || 'image/svg+xml';
    ext = contentType.includes('svg') ? 'svg' : contentType.includes('png') ? 'png' : 'jpg';
  } else {
    throw new Error('Please select or capture a photo before submitting.');
  }

  const filePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error: uploadError } = await client.storage
    .from('complaint-photos')
    .upload(filePath, uploadPayload, {
      contentType,
      upsert: false,
    });

  if (uploadError) {
    logSupabaseError('Storage upload to complaint-photos failed', uploadError);
    throw new Error(`Photo upload failed: ${uploadError.message}`);
  }

  const { data: publicUrlData } = client.storage
    .from('complaint-photos')
    .getPublicUrl(filePath);
  const photoUrl = publicUrlData.publicUrl;

  const trimmedNote = input.note.trim();
  const noteWithVoice =
    input.voiceLanguage && trimmedNote
      ? `[Voice: ${input.voiceLanguage}] ${trimmedNote}`
      : trimmedNote || (input.voiceLanguage ? `[Voice: ${input.voiceLanguage}]` : null);

  const { data: insertedComplaint, error: insertError } = await client
    .from('complaints')
    .insert({
      user_id: userId,
      photo_url: photoUrl,
      note: noteWithVoice,
      lat: input.lat,
      lng: input.lng,
      status: 'received',
    })
    .select('*')
    .single();

  if (insertError || !insertedComplaint) {
    logSupabaseError('Insert into complaints failed', insertError);
    throw new Error(insertError?.message || 'Could not save complaint record.');
  }

  const createdRow = insertedComplaint as ComplaintRow;

  // Advance animated AI progress stages while swift-service runs
  onStage?.(1); // Analyzing photo
  const stageTimer1 = window.setTimeout(() => onStage?.(2), 900);
  const stageTimer2 = window.setTimeout(() => onStage?.(3), 1800);

  let fnData: SwiftServiceResponse | null = null;
  let edgeFunctionFailed = false;

  try {
    const { data, error } = await client.functions.invoke<SwiftServiceResponse>('swift-service', {
      body: { complaint_id: createdRow.id },
    });

    if (error) {
      logSupabaseError('Edge Function swift-service failed', error);
      edgeFunctionFailed = true;
    } else {
      fnData = data ?? null;
    }
  } catch (err) {
    logSupabaseError('Edge Function swift-service threw exception', err);
    edgeFunctionFailed = true;
  } finally {
    window.clearTimeout(stageTimer1);
    window.clearTimeout(stageTimer2);
  }

  // Re-fetch updated complaint row from Supabase if available
  const { data: refreshed, error: refreshError } = await client
    .from('complaints')
    .select('*')
    .eq('id', createdRow.id)
    .maybeSingle();

  if (refreshError) {
    logSupabaseError('Re-fetch complaint after swift-service failed', refreshError);
  }

  const finalComplaint = (refreshed as ComplaintRow | null) ?? createdRow;
  const resolvedStatus = fnData?.status ?? finalComplaint.status;
  const category = fnData?.category ?? finalComplaint.category;
  const severity = fnData?.severity ?? finalComplaint.severity;
  const description =
    fnData?.description ??
    finalComplaint.ai_description ??
    finalComplaint.note ??
    'Complaint saved for municipal review.';
  const department =
    fnData?.department ??
    (category ? DEPARTMENT_BY_CATEGORY[category] : 'Municipal Triage Team');

  return {
    complaint: {
      ...finalComplaint,
      status: resolvedStatus,
      category,
      severity,
      ai_description: description,
      confidence: fnData?.confidence ?? finalComplaint.confidence,
      incident_id: fnData?.incident_id ?? finalComplaint.incident_id,
    },
    category,
    severity,
    description,
    department,
    confidence: fnData?.confidence ?? finalComplaint.confidence,
    priorityScore: fnData?.priority_score ?? null,
    incidentId: fnData?.incident_id ?? finalComplaint.incident_id,
    isDuplicate: Boolean(fnData?.is_duplicate),
    needsReview: resolvedStatus === 'needs_review',
    edgeFunctionFailed,
    voiceLanguage: input.voiceLanguage,
    voiceAudioUrl: input.voiceAudioUrl,
  };
}

// ---------------------------------------------------------------------------
// Admin Interaction Board APIs
// ---------------------------------------------------------------------------

export async function updateIncidentStatus(
  incidentId: string,
  status: IncidentStatus,
): Promise<IncidentRow> {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from('incidents')
    .update({ status })
    .eq('id', incidentId)
    .select('*')
    .single();

  if (error || !data) {
    logSupabaseError(`Failed to update incident ${incidentId} status`, error);
    throw new Error(error?.message || 'Unable to update incident status.');
  }

  return data as IncidentRow;
}

export async function getIncidentDetailBundle(incidentId: string): Promise<{
  complaints: ComplaintRow[];
  logs: AgentLogRow[];
}> {
  const client = getSupabaseClient();
  const { data: complaintsData, error: complaintsError } = await client
    .from('complaints')
    .select('*')
    .eq('incident_id', incidentId)
    .order('created_at', { ascending: false });

  if (complaintsError) {
    logSupabaseError(`Failed to fetch complaints for incident ${incidentId}`, complaintsError);
    throw new Error('Could not load linked complaints.');
  }

  const complaints = (complaintsData ?? []) as ComplaintRow[];
  if (complaints.length === 0) {
    return { complaints: [], logs: [] };
  }

  const complaintIds = complaints.map((c) => c.id);
  const { data: logsData, error: logsError } = await client
    .from('agent_logs')
    .select('*')
    .in('complaint_id', complaintIds)
    .order('created_at', { ascending: true });

  if (logsError) {
    logSupabaseError(`Failed to fetch agent_logs for incident ${incidentId}`, logsError);
    throw new Error('Could not load AI agent logs.');
  }

  return {
    complaints,
    logs: (logsData ?? []) as AgentLogRow[],
  };
}

export async function getNeedsReviewQueue(): Promise<AdminNeedsReviewItem[]> {
  const client = getSupabaseClient();
  const { data: complaintsData, error: complaintsError } = await client
    .from('complaints')
    .select('*')
    .eq('status', 'needs_review')
    .order('created_at', { ascending: false });

  if (complaintsError) {
    logSupabaseError('Failed to fetch needs_review complaints', complaintsError);
    throw new Error('Could not load the Needs Review queue.');
  }

  const complaints = (complaintsData ?? []) as ComplaintRow[];
  if (complaints.length === 0) return [];

  const ids = complaints.map((c) => c.id);
  const { data: logsData, error: logsError } = await client
    .from('agent_logs')
    .select('*')
    .in('complaint_id', ids)
    .order('created_at', { ascending: false });

  if (logsError) {
    logSupabaseError('Failed to fetch validator logs for needs_review queue', logsError);
  }

  const logs = (logsData ?? []) as AgentLogRow[];

  return complaints.map((complaint) => {
    const validatorLog =
      logs.find((l) => l.complaint_id === complaint.id && l.step === '3_validator') ??
      logs.find((l) => l.complaint_id === complaint.id && l.step === 'error') ??
      null;

    const output = validatorLog?.output ?? {};
    const reasonCandidate =
      (typeof output.reason === 'string' && output.reason) ||
      (typeof output.message === 'string' && output.message) ||
      (typeof output.error === 'string' && output.error) ||
      null;

    return {
      complaint,
      validatorReason: reasonCandidate,
      validatorLog,
    };
  });
}

export async function approveComplaintReview(complaintId: string): Promise<void> {
  const client = getSupabaseClient();

  const { error: updateError } = await client
    .from('complaints')
    .update({ status: 'verified' satisfies ComplaintStatus })
    .eq('id', complaintId);

  if (updateError) {
    logSupabaseError(`Failed to approve complaint ${complaintId}`, updateError);
    throw new Error(updateError.message || 'Could not approve complaint.');
  }

  const { error: fnError } = await client.functions.invoke('swift-service', {
    body: { complaint_id: complaintId },
  });

  if (fnError) {
    logSupabaseError(`swift-service re-run failed for approved complaint ${complaintId}`, fnError);
    throw new Error('Marked as verified, but AI pipeline re-run returned an error.');
  }
}

export async function rejectComplaintReview(complaintId: string): Promise<void> {
  const client = getSupabaseClient();

  const { error } = await client
    .from('complaints')
    .update({ status: 'rejected' satisfies ComplaintStatus })
    .eq('id', complaintId);

  if (error) {
    logSupabaseError(`Failed to reject complaint ${complaintId}`, error);
    throw new Error(error.message || 'Could not reject complaint.');
  }
}

export async function loadSampleVijayawadaIncidents(): Promise<IncidentRow[]> {
  const client = getSupabaseClient();
  const payload = buildVijayawadaSampleIncidents();

  const { data, error } = await client
    .from('incidents')
    .insert(payload)
    .select('*');

  if (error) {
    logSupabaseError('Failed to insert sample Vijayawada incidents', error);
    throw new Error(error.message || 'Could not insert sample incidents.');
  }

  return (data ?? []) as IncidentRow[];
}

export function isSampleIncident(incident: IncidentRow): boolean {
  return Boolean(incident.letter?.startsWith('[Sample data]'));
}

export function getCategoryLabel(category: IncidentRow['category'] | null | undefined): string {
  if (!category) return 'Pending classification';
  return CATEGORY_LABELS[category] ?? category;
}
