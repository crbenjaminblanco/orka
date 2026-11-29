import { api } from '@/api/client';
import { useAuth } from '@/state/Auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

const KEY = 'orka.avatar';
const PENDING = 'orka.avatar.pending';

/** Se achica para caber en la base y en este navegador. */
async function shrink(uri: string) {
  if (Platform.OS !== 'web' || !uri.startsWith('data:')) return uri;
  const image = new window.Image();
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error('image'));
    image.src = uri;
  });
  const max = 256;
  const scale = Math.min(1, max / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return uri;
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.72);
}

type Value = { uri: string | null; pick: () => Promise<void>; clear: () => Promise<void> };
const AvatarContext = createContext<Value | null>(null);

async function readFlag(key: string): Promise<string | null> {
  try {
    return Platform.OS === 'web' ? window.localStorage.getItem(key) : await AsyncStorage.getItem(key);
  } catch {
    return null;
  }
}

async function writeFlag(key: string, value: string | null) {
  try {
    if (Platform.OS === 'web') {
      if (value) window.localStorage.setItem(key, value);
      else window.localStorage.removeItem(key);
    } else if (value) await AsyncStorage.setItem(key, value);
    else await AsyncStorage.removeItem(key);
  } catch {
    // Si no cabe, la foto de la cuenta sigue siendo la de la base.
  }
}

export function AvatarPhotoProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const [uri, setUri] = useState<string | null>(null);
  const signedIn = auth.status === 'signedIn';

  useEffect(() => {
    if (!signedIn) return;
    let cancel = false;
    (async () => {
      const local = await readFlag(KEY);
      const pending = await readFlag(PENDING);
      try {
        const me = await api.me();
        if (cancel) return;
        if (me.foto) {
          setUri(me.foto);
          await writeFlag(KEY, me.foto);
          await writeFlag(PENDING, null);
          return;
        }
        if (pending && local?.startsWith('data:image/')) {
          const saved = await api.savePhoto(local);
          if (cancel) return;
          const foto = saved.foto ?? local;
          setUri(foto);
          await writeFlag(KEY, foto);
          await writeFlag(PENDING, null);
          return;
        }
        setUri(null);
        await writeFlag(KEY, null);
      } catch {
        if (!cancel && local) setUri(local);
      }
    })();
    return () => {
      cancel = true;
    };
  }, [signedIn]);

  const pick = useCallback(async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const raw = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
    let next = raw;
    try {
      next = await shrink(raw);
    } catch {
      next = raw;
    }
    setUri(next);
    await writeFlag(KEY, next);
    await writeFlag(PENDING, '1');
    if (signedIn) {
      await api.savePhoto(next);
      await writeFlag(PENDING, null);
    }
  }, [signedIn]);

  const clear = useCallback(async () => {
    if (signedIn) await api.savePhoto(null);
    setUri(null);
    await writeFlag(PENDING, null);
    await writeFlag(KEY, null);
  }, [signedIn]);

  const value = useMemo(() => ({ uri, pick, clear }), [uri, pick, clear]);
  return <AvatarContext.Provider value={value}>{children}</AvatarContext.Provider>;
}

export function useAvatarPhoto() {
  const value = useContext(AvatarContext);
  if (!value) throw new Error('useAvatarPhoto debe usarse dentro de AvatarPhotoProvider');
  return value;
}
