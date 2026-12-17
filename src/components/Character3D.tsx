/**
 * Personnage 3D de la section, version mobile : three.js dans une vue OpenGL d'expo-gl.
 * La version web (Character3D.web.tsx) dessine le même personnage dans un canvas du navigateur.
 */
import { useIsFocused } from 'expo-router';
import { GLView } from 'expo-gl';
import type { ExpoWebGLRenderingContext } from 'expo-gl';
import { useEffect, useRef } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import * as THREE from 'three';
import { useReducedMotion } from './anim';
import { makeScene, pose } from './characterRig';
import type { CharacterKind } from './characterRig';

export type { CharacterKind };

/** Le personnage de la section, sur fond transparent : il se pose sur la carte ou l'en-tête derrière lui. */
export function Character3D({ kind, style }: { kind: CharacterKind; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  const focused = useIsFocused();
  // Lu par la boucle de rendu (hors rendu React), d'où une référence.
  const live = useRef({ focused, reduced });
  useEffect(() => {
    live.current = { focused, reduced };
  }, [focused, reduced]);
  const frame = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (frame.current != null) cancelAnimationFrame(frame.current);
    },
    [],
  );

  const onContextCreate = (gl: ExpoWebGLRenderingContext) => {
    const w = gl.drawingBufferWidth;
    const h = gl.drawingBufferHeight;
    // three.js attend un canvas : on lui donne un faux canvas branché sur le contexte d'expo-gl.
    const canvas = {
      width: w,
      height: h,
      style: {},
      addEventListener: () => {},
      removeEventListener: () => {},
      clientHeight: h,
      getContext: () => gl,
    } as unknown as HTMLCanvasElement;
    const renderer = new THREE.WebGLRenderer({
      canvas,
      context: gl as unknown as WebGL2RenderingContext,
      antialias: false, // plus léger ; l'écran haute densité lisse déjà les bords
    });
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    renderer.setClearColor(0x000000, 0); // fond transparent
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const { scene, camera, rig } = makeScene(kind, w, h);

    const start = Date.now();
    const loop = () => {
      frame.current = requestAnimationFrame(loop);
      const { focused: f, reduced: rd } = live.current;
      if (!f) return; // écran caché : on ne dessine pas
      pose(kind, rig, rd ? 0.6 : (Date.now() - start) / 1000);
      renderer.render(scene, camera);
      gl.endFrameEXP();
    };
    loop();
  };

  return (
    <GLView
      style={style}
      onContextCreate={onContextCreate}
      accessibilityLabel="Personnage animé de la section"
      accessible
    />
  );
}
