import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import { supabase } from './supabase';

const extensions: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export async function chooseAndUploadAvatar(userId: string): Promise<string | null> {
  const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.75 });
  if (picked.canceled) return null;
  const asset = picked.assets[0];
  const file = new File(asset.uri);
  const mime = asset.mimeType || file.type;
  const extension = extensions[mime];
  const bytes = await file.bytes();
  if (!extension || !bytes.byteLength || bytes.byteLength > 2 * 1024 * 1024) throw new Error('Choose a JPG, PNG, or WebP image under 2 MB.');

  const { data: previous, error: readError } = await supabase.from('profiles').select('avatar_path').eq('user_id', userId).maybeSingle();
  if (readError) throw readError;
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;
  const storage = supabase.storage.from('avatars');
  const { error: uploadError } = await storage.upload(path, bytes, { contentType: mime, upsert: true });
  if (uploadError) throw uploadError;
  const { error: saveError } = await supabase.from('profiles').upsert({ user_id: userId, avatar_path: path, updated_at: new Date().toISOString() });
  if (saveError) { await storage.remove([path]); throw saveError; }
  if (previous?.avatar_path) await storage.remove([previous.avatar_path]);
  return asset.uri;
}
