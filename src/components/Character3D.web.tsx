/**
 * Personnage 3D de la section, version web : three.js dans un canvas du navigateur.
 * Le canvas suit la taille de la vue et la densité de l'écran ; l'animation s'arrête quand l'écran
 * est caché et se fige si « Réduire les animations » est activé.
 */
import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import * as THREE from 'three';
import { useReducedMotion } from './anim';
import { makeScene, pose } from './characterRig';
import type { CharacterKind } from './characterRig';

export type { CharacterKind };

export function Character3D({ kind, style }: { kind: CharacterKind; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  const focused = useIsFocused();
  const live = useRef({ focused, reduced });
  useEffect(() => {
    live.current = { focused, reduced };
  }, [focused, reduced]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !size) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(dpr);
    renderer.setSize(size.w, size.h, false);
    renderer.setClearColor(0x000000, 0); // fond transparent
    const { scene, camera, rig } = makeScene(kind, size.w, size.h);
    const start = performance.now();
    let frame = 0;
    const loop = () => {
      frame = requestAnimationFrame(loop);
      const { focused: f, reduced: rd } = live.current;
      if (!f) return; // écran caché : on ne dessine pas
      pose(kind, rig, rd ? 0.6 : (performance.now() - start) / 1000);
      renderer.render(scene, camera);
    };
    loop();
    return () => {
      cancelAnimationFrame(frame);
      renderer.dispose();
    };
  }, [kind, size]);

  return (
    <View
      style={style}
      accessible
      accessibilityLabel="Personnage animé de la section"
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        const w = Math.round(width);
        const h = Math.round(height);
        if (w > 0 && h > 0) setSize((old) => (old && old.w === w && old.h === h ? old : { w, h }));
      }}
    >
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
    </View>
  );
}
