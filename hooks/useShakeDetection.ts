// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — useShakeDetection Hook
// Uses Accelerometer from expo-sensors to detect device shake
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useCallback, useState } from 'react';
import { Accelerometer } from 'expo-sensors';
import { SHAKE_THRESHOLD, SHAKE_INTERVAL_MS } from '../constants/config';

interface ShakeDetectionOptions {
  onShake: () => void;
  enabled?: boolean;
  threshold?: number;
  cooldownMs?: number;
}

export function useShakeDetection({
  onShake,
  enabled = true,
  threshold = SHAKE_THRESHOLD,
  cooldownMs = 3000,
}: ShakeDetectionOptions) {
  const [isActive, setIsActive] = useState(false);
  const lastShakeTime = useRef<number>(0);
  const subscriptionRef = useRef<ReturnType<typeof Accelerometer.addListener> | null>(null);

  const start = useCallback(() => {
    if (subscriptionRef.current) return; // already running

    Accelerometer.setUpdateInterval(SHAKE_INTERVAL_MS);

    subscriptionRef.current = Accelerometer.addListener(({ x, y, z }) => {
      // Calculate total acceleration magnitude (remove gravity baseline)
      const totalForce = Math.sqrt(x * x + y * y + z * z);
      // Shake if significantly beyond 1g gravity
      const shakeForce = Math.abs(totalForce - 1);

      if (shakeForce > threshold) {
        const now = Date.now();
        if (now - lastShakeTime.current > cooldownMs) {
          lastShakeTime.current = now;
          onShake();
        }
      }
    });

    setIsActive(true);
  }, [threshold, cooldownMs, onShake]);

  const stop = useCallback(() => {
    subscriptionRef.current?.remove();
    subscriptionRef.current = null;
    setIsActive(false);
  }, []);

  useEffect(() => {
    if (enabled) {
      start();
    } else {
      stop();
    }
    return () => stop();
  }, [enabled, start, stop]);

  return { isActive, start, stop };
}
