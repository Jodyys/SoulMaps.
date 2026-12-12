import { File, Paths } from 'expo-file-system';

export async function cacheAvatar(userId: string, avatarPath: string, signedUrl: string) {
  const filename = avatarPath.split('/').pop();
  if (!filename) return signedUrl;
  const cached = new File(Paths.cache, `kabarin-avatar-${userId}-${filename}`);
  if (!cached.exists || cached.size === 0) {
    if (cached.exists) cached.delete();
    await File.downloadFileAsync(signedUrl, cached, { idempotent: true });
  }
  if (!cached.exists || cached.size === 0) return signedUrl;
  return cached.uri;
}
