import React, { useEffect, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Alert, Platform, StyleSheet, Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraType, CameraView, FlashMode, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import * as MediaLibrary from 'expo-media-library';
import { Video, ResizeMode } from 'expo-av';

type TabKey = 'Camera' | 'Video' | 'Effects';

function TabBar({ active, onSelect }: { active: TabKey; onSelect: (t: TabKey) => void }) {
  return (
    <View style={styles.tabBar}>
      {(['Camera', 'Video', 'Effects'] as TabKey[]).map((t) => (
        <TouchableOpacity key={t} style={[styles.tabBtn, active === t && styles.tabBtnActive]} onPress={() => onSelect(t)}>
          <Text style={[styles.tabText, active === t && styles.tabTextActive]}>{t}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function CameraTab() {
  const [camPerm, requestCamPerm] = useCameraPermissions();
  const [mlPerm, requestMlPerm] = MediaLibrary.usePermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [flash, setFlash] = useState<FlashMode>('off');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const cameraRef = useRef<CameraView>(null);

  useEffect(() => {
    if (camPerm && !camPerm.granted) {
      requestCamPerm();
    }
  }, [camPerm, requestCamPerm]);

  if (Platform.OS === 'web') {
    return (
      <View style={styles.center}>
        <Text style={styles.info}>Camera is limited on web. Please run on a device or emulator.</Text>
      </View>
    );
  }

  if (!camPerm?.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.info}>Camera access is needed.</Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={requestCamPerm}>
          <Text style={styles.btnText}>
            Grant Camera
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  const takePhoto = async () => {
    try {
      const photo = await cameraRef.current?.takePictureAsync({ quality: 1 });
      if (photo?.uri) setPhotoUri(photo.uri);
    } catch (e) {
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const savePhoto = async () => {
    if (!photoUri) return;
    if (!mlPerm?.granted) await requestMlPerm();
    try {
      await MediaLibrary.saveToLibraryAsync(photoUri);
      Alert.alert('Saved', 'Photo saved to gallery');
    } catch (e) {
      Alert.alert('Error', 'Failed to save photo');
    }
  };

  const cycleFlash = () => {
    setFlash((prev: FlashMode) => {
      if (prev === 'off') return 'on';
      if (prev === 'on') return 'off';
      return 'off';
    });
  };

  return (
    <ScrollView style={styles.flex1} contentContainerStyle={styles.scrollContent}>
      <View style={styles.previewContainer}>
        <CameraView ref={cameraRef} style={styles.preview} facing={facing} flash={flash} />
      </View>
      <View style={styles.controlsSection}>
        <View style={styles.controlsRow}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => setFacing((p: CameraType) => (p === 'back' ? 'front' : 'back'))}>
            <Text style={styles.iconText}>🔄</Text>
            <Text style={styles.iconLabel}>Flip</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.captureBtn} onPress={takePhoto}>
            <View style={styles.captureBtnInner} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={cycleFlash}>
            <Text style={styles.iconText}>{flash === 'off' ? '⚡' : '💡'}</Text>
            <Text style={styles.iconLabel}>{flash === 'off' ? 'Off' : 'Flash'}</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.actionRow}>
          <TouchableOpacity style={[styles.actionBtn, !photoUri && styles.actionBtnDisabled]} onPress={() => setPhotoUri(null)} disabled={!photoUri}>
            <Text style={styles.actionBtnText}>Clear</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, styles.actionBtnPrimary, !photoUri && styles.actionBtnDisabled]} onPress={savePhoto} disabled={!photoUri}>
            <Text style={[styles.actionBtnText, styles.actionBtnTextPrimary]}>Save to Gallery</Text>
          </TouchableOpacity>
        </View>
        {photoUri ? (
          <View style={styles.statusCard}>
            <Text style={styles.statusEmoji}>✅</Text>
            <Text style={styles.statusText}>Photo captured</Text>
          </View>
        ) : (
          <View style={styles.statusCard}>
            <Text style={styles.statusEmoji}>📸</Text>
            <Text style={styles.statusText}>Ready to snap</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function VideoTab() {
  const [camPerm, requestCamPerm] = useCameraPermissions();
  const [micPerm, requestMicPerm] = useMicrophonePermissions();
  const [mlPerm, requestMlPerm] = MediaLibrary.usePermissions();
  const cameraRef = useRef<CameraView>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [videoUri, setVideoUri] = useState<string | null>(null);
  const videoRef = useRef<Video>(null);

  useEffect(() => {
    if (camPerm && !camPerm.granted) {
      requestCamPerm();
    }
    if (micPerm && !micPerm.granted) {
      requestMicPerm();
    }
  }, [camPerm, micPerm, requestCamPerm, requestMicPerm]);

  if (Platform.OS === 'web') {
    return (
      <View style={styles.center}>
        <Text style={styles.info}>Camera and microphone are limited on web. Please run on a device or emulator.</Text>
      </View>
    );
  }
  if (!camPerm?.granted || !micPerm?.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.info}>Camera and microphone access are needed.</Text>
        {!(camPerm?.granted) && (
          <TouchableOpacity style={styles.primaryBtn} onPress={requestCamPerm}><Text style={styles.btnText}>Grant Camera</Text></TouchableOpacity>
        )}
        {!(micPerm?.granted) && (
          <TouchableOpacity style={styles.primaryBtn} onPress={requestMicPerm}><Text style={styles.btnText}>Grant Microphone</Text></TouchableOpacity>
        )}
      </View>
    );
  }

  const start = async () => {
    try {
      setIsRecording(true);
      const video = await cameraRef.current?.recordAsync({ maxDuration: 20 });
      setIsRecording(false);
      if (video?.uri) setVideoUri(video.uri);
    } catch (e) {
      setIsRecording(false);
      Alert.alert('Error', 'Recording failed');
    }
  };

  const stop = () => {
    setIsRecording(false);
    cameraRef.current?.stopRecording();
  };

  const saveVideo = async () => {
    if (!videoUri) return;
    if (!mlPerm?.granted) await requestMlPerm();
    try {
      await MediaLibrary.saveToLibraryAsync(videoUri);
      Alert.alert('Saved', 'Video saved to gallery');
    } catch {
      Alert.alert('Error', 'Failed to save video');
    }
  };

  return (
    <ScrollView style={styles.flex1} contentContainerStyle={styles.scrollContent}>
      <View style={styles.previewContainer}>
        <CameraView ref={cameraRef} style={styles.preview} />
        {isRecording && (
          <View style={styles.recordingBadge}>
            <View style={styles.recordingDot} />
            <Text style={styles.recordingText}>REC</Text>
          </View>
        )}
      </View>
      <View style={styles.controlsSection}>
        <View style={styles.controlsRow}>
          {!isRecording ? (
            <TouchableOpacity style={styles.recordBtn} onPress={start}>
              <View style={styles.recordBtnInner} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.stopBtn} onPress={stop}>
              <View style={styles.stopBtnInner} />
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.actionRow}>
          <TouchableOpacity style={[styles.actionBtn, styles.actionBtnPrimary, !videoUri && styles.actionBtnDisabled]} onPress={saveVideo} disabled={!videoUri}>
            <Text style={[styles.actionBtnText, styles.actionBtnTextPrimary]}>Save to Gallery</Text>
          </TouchableOpacity>
        </View>
        {videoUri ? (
          <View style={styles.playerBox}>
            <Video
              ref={videoRef}
              style={styles.video}
              source={{ uri: videoUri }}
              useNativeControls
              resizeMode={ResizeMode.CONTAIN}
              isLooping
            />
            <View style={styles.statusCard}>
              <Text style={styles.statusEmoji}>🎬</Text>
              <Text style={styles.statusText}>Video ready</Text>
            </View>
          </View>
        ) : (
          <View style={styles.statusCard}>
            <Text style={styles.statusEmoji}>🎥</Text>
            <Text style={styles.statusText}>{isRecording ? 'Recording...' : 'Ready to record'}</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function EffectsTab() {
  const [camPerm, requestCamPerm] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [mirror, setMirror] = useState(false);
  const [zoom, setZoom] = useState(0);
  const [grid, setGrid] = useState(true);
  const [filter, setFilter] = useState<'none' | 'red' | 'green' | 'blue'>('none');
  const [scan, setScan] = useState(false);
  const [lastScan, setLastScan] = useState<string | null>(null);

  useEffect(() => {
    if (!camPerm?.granted) requestCamPerm();
  }, [camPerm, requestCamPerm]);

  if (Platform.OS === 'web') {
    return (
      <View style={styles.center}>
        <Text style={styles.info}>Camera is limited on web. Please run on a device or emulator.</Text>
      </View>
    );
  }
  if (!camPerm?.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.info}>Camera access is needed.</Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={requestCamPerm}><Text style={styles.btnText}>Grant Camera</Text></TouchableOpacity>
      </View>
    );
  }

  const overlayColor =
    filter === 'red' ? 'rgba(255,0,0,0.2)' : filter === 'green' ? 'rgba(0,255,0,0.2)' : filter === 'blue' ? 'rgba(0,0,255,0.2)' : 'transparent';

  return (
    <ScrollView style={styles.flex1} contentContainerStyle={styles.scrollContent}>
      <View style={styles.previewContainer}>
        <View style={styles.previewWrapper}>
          <CameraView
            ref={cameraRef}
            style={[styles.preview, mirror && { transform: [{ scaleX: -1 }] }]}
            zoom={zoom}
            barcodeScannerSettings={scan ? { barcodeTypes: ['qr'] } : undefined}
            onBarcodeScanned={scan ? (e: { data: string }) => setLastScan(e.data) : undefined}
          />
          {grid && (
            <View pointerEvents="none" style={styles.gridOverlay}>
              <View style={[styles.gridLineV, { left: '33.33%' }]} />
              <View style={[styles.gridLineV, { left: '66.66%' }]} />
              <View style={[styles.gridLineH, { top: '33.33%' }]} />
              <View style={[styles.gridLineH, { top: '66.66%' }]} />
            </View>
          )}
          <View pointerEvents="none" style={[styles.filterOverlay, { backgroundColor: overlayColor }]} />
        </View>
      </View>
      <View style={styles.controlsSection}>
        <View style={styles.effectsGroup}>
          <Text style={styles.groupTitle}>Effects</Text>
          <View style={styles.controlsRowWrap}>
            <TouchableOpacity style={[styles.effectBtn, mirror && styles.effectBtnActive]} onPress={() => setMirror((m) => !m)}>
              <Text style={styles.effectBtnText}>🪞 Mirror</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.effectBtn, grid && styles.effectBtnActive]} onPress={() => setGrid((g) => !g)}>
              <Text style={styles.effectBtnText}>📐 Grid</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.effectBtn, scan && styles.effectBtnActive]} onPress={() => setScan((s) => !s)}>
              <Text style={styles.effectBtnText}>📱 QR Scan</Text>
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.effectsGroup}>
          <Text style={styles.groupTitle}>Color Filters</Text>
          <View style={styles.controlsRowWrap}>
            <TouchableOpacity style={[styles.filterBtn, filter === 'none' && styles.filterBtnActive]} onPress={() => setFilter('none')}>
              <View style={[styles.filterSwatch, { backgroundColor: '#ffffff' }]} />
              <Text style={styles.filterBtnText}>None</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.filterBtn, filter === 'red' && styles.filterBtnActive]} onPress={() => setFilter('red')}>
              <View style={[styles.filterSwatch, { backgroundColor: '#ff6b6b' }]} />
              <Text style={styles.filterBtnText}>Red</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.filterBtn, filter === 'green' && styles.filterBtnActive]} onPress={() => setFilter('green')}>
              <View style={[styles.filterSwatch, { backgroundColor: '#51cf66' }]} />
              <Text style={styles.filterBtnText}>Green</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.filterBtn, filter === 'blue' && styles.filterBtnActive]} onPress={() => setFilter('blue')}>
              <View style={[styles.filterSwatch, { backgroundColor: '#4dabf7' }]} />
              <Text style={styles.filterBtnText}>Blue</Text>
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.effectsGroup}>
          <Text style={styles.groupTitle}>Zoom: {Math.round(zoom * 100)}%</Text>
          <View style={styles.zoomControl}>
            <TouchableOpacity style={styles.zoomBtn} onPress={() => setZoom((z) => Math.max(0, +(z - 0.1).toFixed(2)))}>
              <Text style={styles.zoomBtnText}>−</Text>
            </TouchableOpacity>
            <View style={styles.zoomBar}>
              <View style={[styles.zoomFill, { width: `${zoom * 100}%` }]} />
            </View>
            <TouchableOpacity style={styles.zoomBtn} onPress={() => setZoom((z) => Math.min(1, +(z + 0.1).toFixed(2)))}>
              <Text style={styles.zoomBtnText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>
        {lastScan && (
          <View style={styles.statusCard}>
            <Text style={styles.statusEmoji}>✅</Text>
            <Text style={styles.statusText}>QR: {lastScan}</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

export default function App() {
  const [active, setActive] = useState<TabKey>('Camera');

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.appTitle}>📷 Snap Lab</Text>
      </View>
      <TabBar active={active} onSelect={setActive} />
      <View style={styles.content}>
        {active === 'Camera' && <CameraTab />}
        {active === 'Video' && <VideoTab />}
        {active === 'Effects' && <EffectsTab />}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#0f172a' 
  },
  header: { 
    paddingVertical: 16, 
    paddingHorizontal: 20, 
    backgroundColor: '#1e293b', 
    borderBottomWidth: 1, 
    borderBottomColor: '#334155' 
  },
  appTitle: { 
    fontSize: 24, 
    fontWeight: '800', 
    color: '#ffffff', 
    textAlign: 'center' 
  },
  content: { 
    flex: 1 
  },
  flex1: { 
    flex: 1 
  },
  scrollContent: { 
    paddingBottom: 20 
  },
  center: { 
    flex: 1, 
    alignItems: 'center', 
    justifyContent: 'center', 
    padding: 20 
  },
  loadingText: { 
    color: '#94a3b8', 
    fontSize: 16 
  },
  info: { 
    color: '#cbd5e1', 
    fontSize: 14, 
    marginTop: 8, 
    textAlign: 'center' 
  },
  
  previewContainer: { 
    paddingHorizontal: 16, 
    paddingTop: 16 
  },
  preview: { 
    width: '100%', 
    aspectRatio: 3 / 4, 
    borderRadius: 16, 
    overflow: 'hidden', 
    backgroundColor: '#1e293b' 
  },
  previewWrapper: { 
    position: 'relative' 
  },
  
  controlsSection: { 
    paddingHorizontal: 16, 
    paddingTop: 20 
  },
  controlsRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-around', 
    marginBottom: 16 
  },
  controlsRowWrap: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    flexWrap: 'wrap', 
    gap: 10 
  },
  
  iconBtn: { 
    alignItems: 'center', 
    justifyContent: 'center', 
    width: 70, 
    gap: 4 
  },
  iconText: { 
    fontSize: 28 
  },
  iconLabel: { 
    color: '#94a3b8', 
    fontSize: 12, 
    fontWeight: '600' 
  },
  
  captureBtn: { 
    width: 80, 
    height: 80, 
    borderRadius: 40, 
    backgroundColor: '#ef4444', 
    alignItems: 'center', 
    justifyContent: 'center', 
    borderWidth: 4, 
    borderColor: '#ffffff' 
  },
  captureBtnInner: { 
    width: 68, 
    height: 68, 
    borderRadius: 34, 
    backgroundColor: '#dc2626' 
  },
  
  recordBtn: { 
    width: 80, 
    height: 80, 
    borderRadius: 40, 
    backgroundColor: '#ef4444', 
    alignItems: 'center', 
    justifyContent: 'center', 
    borderWidth: 4, 
    borderColor: '#ffffff' 
  },
  recordBtnInner: { 
    width: 60, 
    height: 60, 
    borderRadius: 30, 
    backgroundColor: '#dc2626' 
  },
  
  stopBtn: { 
    width: 80, 
    height: 80, 
    borderRadius: 40, 
    backgroundColor: '#f59e0b', 
    alignItems: 'center', 
    justifyContent: 'center', 
    borderWidth: 4, 
    borderColor: '#ffffff' 
  },
  stopBtnInner: { 
    width: 28, 
    height: 28, 
    borderRadius: 4, 
    backgroundColor: '#ffffff' 
  },
  
  recordingBadge: { 
    position: 'absolute', 
    top: 16, 
    right: 16, 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: 'rgba(239, 68, 68, 0.95)', 
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    borderRadius: 20, 
    gap: 6 
  },
  recordingDot: { 
    width: 8, 
    height: 8, 
    borderRadius: 4, 
    backgroundColor: '#ffffff' 
  },
  recordingText: { 
    color: '#ffffff', 
    fontSize: 12, 
    fontWeight: '700' 
  },
  
  actionRow: { 
    flexDirection: 'row', 
    gap: 12, 
    marginBottom: 16 
  },
  actionBtn: { 
    flex: 1, 
    paddingVertical: 14, 
    borderRadius: 12, 
    backgroundColor: '#334155', 
    alignItems: 'center', 
    justifyContent: 'center' 
  },
  actionBtnPrimary: { 
    backgroundColor: '#3b82f6' 
  },
  actionBtnDisabled: { opacity: 0.4 },
  actionBtnText: { 
    color: '#e2e8f0', 
    fontSize: 15, 
    fontWeight: '700' 
  },
  actionBtnTextPrimary: { 
    color: '#ffffff' 
  },
  
  statusCard: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    backgroundColor: '#1e293b', 
    paddingVertical: 12, 
    paddingHorizontal: 16, 
    borderRadius: 12, 
    gap: 8, 
    marginTop: 8 
  },
  statusEmoji: { 
    fontSize: 20 
  },
  statusText: { 
    color: '#cbd5e1', 
    fontSize: 14, 
    fontWeight: '600' 
  },
  
  playerBox: { 
    marginTop: 16 
  },
  video: { 
    width: '100%', 
    height: 240, 
    backgroundColor: '#000000', 
    borderRadius: 12, 
    marginBottom: 12 
  },
  
  tabBar: { 
    flexDirection: 'row', 
    backgroundColor: '#1e293b', 
    paddingHorizontal: 12, 
    paddingVertical: 8, 
    gap: 8, 
    borderBottomWidth: 1, 
    borderBottomColor: '#334155' 
  },
  tabBtn: { 
    flex: 1, 
    paddingVertical: 12, 
    borderRadius: 10, 
    backgroundColor: 'transparent', 
    alignItems: 'center' 
  },
  tabBtnActive: { backgroundColor: '#3b82f6' },
  tabText: { 
    color: '#64748b', 
    fontSize: 14, 
    fontWeight: '700' 
  },
  tabTextActive: { 
    color: '#ffffff' 
  },
  
  effectsGroup: { 
    marginBottom: 20 
  },
  groupTitle: { 
    color: '#f1f5f9', 
    fontSize: 16, 
    fontWeight: '700', 
    marginBottom: 12 
  },
  
  effectBtn: { 
    paddingHorizontal: 16, 
    paddingVertical: 10, 
    borderRadius: 10, 
    backgroundColor: '#1e293b', 
    borderWidth: 2, 
    borderColor: '#334155' 
  },
  effectBtnActive: { 
    backgroundColor: '#3b82f6', 
    borderColor: '#3b82f6' 
  },
  effectBtnText: { 
    color: '#e2e8f0', 
    fontSize: 14, 
    fontWeight: '600' 
  },
  
  filterBtn: { 
    alignItems: 'center', 
    gap: 6, 
    paddingVertical: 8, 
    paddingHorizontal: 12, 
    borderRadius: 10, 
    backgroundColor: '#1e293b', 
    borderWidth: 2, 
    borderColor: '#334155' 
  },
  filterBtnActive: { 
    borderColor: '#3b82f6', 
    backgroundColor: '#1e3a8a' 
  },
  filterSwatch: { 
    width: 32, 
    height: 32, 
    borderRadius: 16, 
    borderWidth: 2, 
    borderColor: '#475569' 
  },
  filterBtnText: { 
    color: '#cbd5e1', 
    fontSize: 12, 
    fontWeight: '600' 
  },
  
  zoomControl: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 12 
  },
  zoomBtn: { 
    width: 44, 
    height: 44, 
    borderRadius: 22, 
    backgroundColor: '#1e293b', 
    alignItems: 'center', 
    justifyContent: 'center', 
    borderWidth: 2, 
    borderColor: '#334155' 
  },
  zoomBtnText: { 
    color: '#ffffff', 
    fontSize: 24, 
    fontWeight: '600' 
  },
  zoomBar: { 
    flex: 1, 
    height: 8, 
    backgroundColor: '#1e293b', 
    borderRadius: 4, 
    overflow: 'hidden', 
    borderWidth: 1, 
    borderColor: '#334155' 
  },
  zoomFill: { 
    height: '100%', 
    backgroundColor: '#3b82f6' 
  },
  
  primaryBtn: { 
    backgroundColor: '#3b82f6', 
    paddingHorizontal: 16, 
    paddingVertical: 12, 
    borderRadius: 10 
  },
  secondaryBtn: { 
    backgroundColor: '#334155', 
    paddingHorizontal: 14, 
    paddingVertical: 10, 
    borderRadius: 10 
  },
  btnText: { 
    color: '#ffffff', 
    fontWeight: '600', 
    fontSize: 14 
  },
  
  gridOverlay: { 
    position: 'absolute', 
    top: 0, 
    left: 0, 
    right: 0, 
    bottom: 0 
  },
  gridLineV: { 
    position: 'absolute', 
    top: 0, 
    bottom: 0, 
    width: 1, 
    backgroundColor: 'rgba(255,255,255,0.4)' 
  },
  gridLineH: { 
    position: 'absolute', 
    left: 0, 
    right: 0, 
    height: 1, 
    backgroundColor: 'rgba(255,255,255,0.4)' 
  },
  filterOverlay: { 
    position: 'absolute', 
    top: 0, 
    left: 0, 
    right: 0, 
    bottom: 0 
  },
});
