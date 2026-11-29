/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Device Media Picker & Cloud Upload
 * ══════════════════════════════════════════════════
 * Picks real photos from Android/iOS Gallery or Camera
 * via react-native-image-picker, then uploads them to
 * Cloudinary (/api/upload/feed-media) with automatic
 * local-URI fallback so publishing stays seamless.
 */

import { Alert, PermissionsAndroid, Platform } from 'react-native';
import {
  Asset,
  launchCamera,
  launchImageLibrary,
  ImageLibraryOptions,
  CameraOptions,
} from 'react-native-image-picker';
import { getApiBaseCandidates } from '../config/api';
import { getAuthToken } from './authService';

export interface PickedDevicePhoto {
  uri: string;
  fileName: string;
  type: string;
  width?: number;
  height?: number;
}

export interface UploadedFeedMediaResult {
  uri: string;
  uploadedToCloud: boolean;
}

const SHARED_PICK_OPTIONS: ImageLibraryOptions & CameraOptions = {
  mediaType: 'photo',
  quality: 0.7,
  maxWidth: 1080,
  maxHeight: 1080,
  selectionLimit: 1,
};

function assetToPickedPhoto(asset: Asset | undefined): PickedDevicePhoto | null {
  if (!asset?.uri) return null;
  return {
    uri: asset.uri,
    fileName: asset.fileName || `ghibli_${Date.now()}.jpg`,
    type: asset.type || 'image/jpeg',
    width: asset.width,
    height: asset.height,
  };
}

export async function pickImageFromGallery(): Promise<PickedDevicePhoto | null> {
  const result = await launchImageLibrary(SHARED_PICK_OPTIONS);
  console.log('📷 launchImageLibrary result:', JSON.stringify(result));
  if (result.didCancel) {
    return null;
  }
  if (result.errorCode) {
    Alert.alert('Gallery Error', result.errorMessage || result.errorCode);
    return null;
  }
  return assetToPickedPhoto(result.assets?.[0]);
}

async function ensureCameraPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const granted = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.CAMERA,
    {
      title: 'Camera Permission',
      message: 'GhibliGossip needs camera access so you can capture photos for Posts and Stories.',
      buttonPositive: 'Allow',
      buttonNegative: 'Cancel',
    },
  );
  return granted === PermissionsAndroid.RESULTS.GRANTED;
}

export async function capturePhotoWithCamera(): Promise<PickedDevicePhoto | null> {
  const hasPermission = await ensureCameraPermission();
  if (!hasPermission) return null;

  const result = await launchCamera({
    ...SHARED_PICK_OPTIONS,
    saveToPhotos: false,
  });
  if (result.didCancel || result.errorCode) {
    return null;
  }
  return assetToPickedPhoto(result.assets?.[0]);
}

async function attemptUploadToEndpoint(
  endpointUrl: string,
  photo: PickedDevicePhoto,
  timeoutMs: number,
): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const formData = new FormData();
    formData.append('photo', {
      uri: photo.uri,
      type: photo.type,
      name: photo.fileName,
    } as any);

    const token = getAuthToken();
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (token && !token.startsWith('guest_')) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(endpointUrl, {
      method: 'POST',
      headers,
      body: formData,
      signal: controller.signal,
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      console.log('⚠️ Feed upload HTTP error:', endpointUrl, res.status, errBody);
      return null;
    }
    const data = await res.json();
    if (data?.success && typeof data.mediaUrl === 'string' && data.mediaUrl.startsWith('http')) {
      return data.mediaUrl;
    }
    console.log('⚠️ Feed upload invalid payload:', endpointUrl, JSON.stringify(data));
    return null;
  } catch (err: any) {
    console.log('⚠️ Feed upload attempt failed:', endpointUrl, err?.message || String(err));
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function uploadFeedPhoto(
  photo: PickedDevicePhoto,
): Promise<UploadedFeedMediaResult> {
  const candidateUrls = getApiBaseCandidates().map(
    base => `${base}/api/upload/feed-media`,
  );

  for (const url of candidateUrls) {
    const isLocal = url.includes('localhost') || url.includes('10.0.2.2');
    const hostedUrl = await attemptUploadToEndpoint(url, photo, isLocal ? 30000 : 25000);
    if (hostedUrl) {
      console.log('☁️ Feed photo uploaded to Cloudinary:', hostedUrl);
      return { uri: hostedUrl, uploadedToCloud: true };
    }
  }

  console.log('📱 Feed photo using local device URI fallback:', photo.uri);
  return { uri: photo.uri, uploadedToCloud: false };
}
