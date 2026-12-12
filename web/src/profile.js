const bucket = 'avatars';
const allowed = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export async function loadAvatars(db, userIds) {
  if (!userIds.length) return {};
  const { data, error } = await db.from('profiles').select('user_id,avatar_path').in('user_id', userIds);
  if (error) throw error;
  const avatars = {};
  await Promise.all((data || []).map(async profile => {
    if (!profile.avatar_path) return;
    const { data: signed, error: signError } = await db.storage.from(bucket).createSignedUrl(profile.avatar_path, 3600);
    if (!signError) avatars[profile.user_id] = signed.signedUrl;
  }));
  return avatars;
}

export async function uploadAvatar(db, userId, file) {
  const extension = allowed[file.type];
  if (!extension || file.size > 2 * 1024 * 1024 || !file.size) throw new Error('Pilih JPG, PNG, atau WebP maksimal 2 MB.');
  const { data: previous, error: profileError } = await db.from('profiles').select('avatar_path').eq('user_id', userId).maybeSingle();
  if (profileError) throw profileError;
  const path = `${userId}/${crypto.randomUUID()}.${extension}`;
  const storage = db.storage.from(bucket);
  const { error: uploadError } = await storage.upload(path, file, { contentType: file.type });
  if (uploadError) throw uploadError;
  const { error: saveError } = await db.from('profiles').upsert({ user_id: userId, avatar_path: path, updated_at: new Date().toISOString() });
  if (saveError) { await storage.remove([path]); throw saveError; }
  if (previous?.avatar_path) await storage.remove([previous.avatar_path]);
}
