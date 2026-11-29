import { useEffect, useId } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';

import { AppText } from './Text';

/**
 * La O de antes: anillo parejo y la aleta arriba, en el centro.
 * El blanco baja de hueso a un blanco más frío.
 */
const FIN = 'M9.23 6.94C9.63 3.94 12.50 1.80 14.90 0.90C14.00 3.50 13.34 4.69 14.04 6.69A7.4 7.4 0 0 0 9.23 6.94Z';
const RING = 'M3.975 13.800a8.025 8.025 0 1 0 16.050 0a8.025 8.025 0 1 0 -16.050 0ZM5.605 13.420a6.775 6.775 0 1 0 13.550 0a6.775 6.775 0 1 0 -13.550 0Z';

export function WhaleO({ size = 24 }: { size?: number; color?: string; eye?: string; weight?: number; gold?: boolean }) {
  const id = `orka-white-${useId().replace(/:/g, '')}`;
  return (
    <Svg width={size} height={size} viewBox="1.2 0.6 21.6 21.6" accessibilityLabel="Orka">
      <Defs>
        <SvgGradient id={id} x1="0.2" y1="0" x2="0.85" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="0.48" stopColor="#F3F6F5" />
          <Stop offset="1" stopColor="#C9D4D0" />
        </SvgGradient>
      </Defs>
      <Path d={RING} fill={`url(#${id})`} fillRule="evenodd" />
      <Path d={FIN} fill={`url(#${id})`} />
    </Svg>
  );
}

const HIT = 28;
const RING_COUNT = 16;
const FIN_COUNT = 5;
const NEAR_COUNT = 7;
const FAR_COUNT = 5;
const INNER_COUNT = 4;

function toPx(x: number, y: number, size: number, pad: number) {
  'worklet';
  return {
    x: pad + ((x - 1.2) / 21.6) * size,
    y: pad + ((y - 0.6) / 21.6) * size,
  };
}

function ringSvg(theta: number, radius = 7.4) {
  'worklet';
  return { x: 12 + Math.cos(theta) * radius, y: 13.8 + Math.sin(theta) * radius };
}

/** Espina de la aleta: de la base, arriba en el centro, hasta la punta. */
function finSvg(t: number) {
  'worklet';
  const u = 1 - t;
  const x = u * u * 11.7 + 2 * u * t * 13.15 + t * t * 14.55;
  const y = u * u * 6.7 + 2 * u * t * 3.15 + t * t * 1.05;
  return { x, y };
}

/** Ida por un borde de la aleta y vuelta por el otro. En 0 y en 1 coincide, así el loop no salta. */
function finLoop(p: number) {
  'worklet';
  const u = p - Math.floor(p);
  const goingUp = u < 0.5;
  const t = goingUp ? u * 2 : (1 - u) * 2;
  const spine = finSvg(t);
  const side = Math.sin(t * Math.PI) * (goingUp ? -0.42 : 0.42);
  return { x: spine.x + side, y: spine.y };
}

/**
 * La O y la aleta siguen siendo drones. Alrededor hay otra tanda, más suelta,
 * unos bien iluminados y otros apenas. Van a distinta velocidad para que el movimiento se note.
 */
export function DroneO({ size = 28, pad = 0 }: { size?: number; pad?: number }) {
  const reduced = useReducedMotion();
  const icon = useCruise(6200, reduced);
  const near = useCruise(6800, reduced);
  const far = useCruise(7600, reduced);
  const inner = useCruise(6400, reduced);
  const stage = size + pad * 2;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: stage, height: stage }}>
      {Array.from({ length: FAR_COUNT }, (_, index) => (
        <OrbitDrone key={`far-${index}`} index={index} count={FAR_COUNT} turn={far} size={size} pad={pad} radius={12.4} reverse light={index % 2 === 0 ? 1 : 0.35} />
      ))}
      {Array.from({ length: NEAR_COUNT }, (_, index) => (
        <OrbitDrone key={`near-${index}`} index={index} count={NEAR_COUNT} turn={near} size={size} pad={pad} radius={10.2} light={index % 3 === 0 ? 1 : 0.5} />
      ))}
      {Array.from({ length: INNER_COUNT }, (_, index) => (
        <OrbitDrone key={`inner-${index}`} index={index} count={INNER_COUNT} turn={inner} size={size} pad={pad} radius={3.5} reverse light={index % 2 === 0 ? 1 : 0.4} />
      ))}
      {Array.from({ length: RING_COUNT }, (_, index) => (
        <RingDrone key={`ring-${index}`} index={index} turn={icon} size={size} pad={pad} />
      ))}
      {Array.from({ length: FIN_COUNT }, (_, index) => (
        <FinDrone key={`fin-${index}`} index={index} turn={icon} size={size} pad={pad} />
      ))}
    </View>
  );
}

function useCruise(duration: number, reduced: boolean) {
  const turn = useSharedValue(reduced ? 0.5 : 0);
  useEffect(() => {
    if (reduced) {
      turn.value = 0.5;
      return;
    }
    turn.value = 0;
    turn.value = withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false);
  }, [duration, reduced, turn]);
  return turn;
}

function RingDrone({ index, turn, size, pad }: { index: number; turn: { value: number }; size: number; pad: number }) {
  const flight = useAnimatedStyle(() => {
    const theta = -Math.PI / 2 + (index / RING_COUNT) * Math.PI * 2 + turn.value * Math.PI * 2;
    const here = toPx(ringSvg(theta).x, ringSvg(theta).y, size, pad);
    const next = toPx(ringSvg(theta + 0.18).x, ringSvg(theta + 0.18).y, size, pad);
    const deg = (Math.atan2(next.y - here.y, next.x - here.x) * 180) / Math.PI;
    return {
      transform: [{ translateX: here.x - HIT / 2 }, { translateY: here.y - HIT / 2 }, { rotate: `${deg}deg` }],
    };
  });
  const light = index % 4 === 0 ? 1 : index % 4 === 2 ? 0.72 : 0.4;
  return <DroneBody flight={flight} core={light > 0.9 ? 4.2 : 3} tail={light > 0.9 ? 9 : 6} light={light} />;
}

function FinDrone({ index, turn, size, pad }: { index: number; turn: { value: number }; size: number; pad: number }) {
  const flight = useAnimatedStyle(() => {
    const p = index / FIN_COUNT + turn.value;
    const here = toPx(finLoop(p).x, finLoop(p).y, size, pad);
    const next = toPx(finLoop(p + 0.04).x, finLoop(p + 0.04).y, size, pad);
    const deg = (Math.atan2(next.y - here.y, next.x - here.x) * 180) / Math.PI;
    return {
      transform: [{ translateX: here.x - HIT / 2 }, { translateY: here.y - HIT / 2 }, { rotate: `${deg}deg` }],
    };
  });
  const light = index === FIN_COUNT - 1 ? 1 : index % 2 === 0 ? 0.8 : 0.45;
  return <DroneBody flight={flight} core={light > 0.9 ? 4.4 : 3} tail={7} light={light} />;
}

function OrbitDrone({
  index,
  count,
  turn,
  size,
  pad,
  radius,
  light,
  reverse = false,
}: {
  index: number;
  count: number;
  turn: { value: number };
  size: number;
  pad: number;
  radius: number;
  light: number;
  reverse?: boolean;
}) {
  const flight = useAnimatedStyle(() => {
    const dir = reverse ? -1 : 1;
    const theta = -Math.PI / 2 + (index / count) * Math.PI * 2 + dir * turn.value * Math.PI * 2;
    const here = toPx(ringSvg(theta, radius).x, ringSvg(theta, radius).y, size, pad);
    const next = toPx(ringSvg(theta + dir * 0.2, radius).x, ringSvg(theta + dir * 0.2, radius).y, size, pad);
    const deg = (Math.atan2(next.y - here.y, next.x - here.x) * 180) / Math.PI;
    return {
      transform: [{ translateX: here.x - HIT / 2 }, { translateY: here.y - HIT / 2 }, { rotate: `${deg}deg` }],
    };
  });
  return <DroneBody flight={flight} core={light > 0.9 ? 4 : 2.6} tail={light > 0.9 ? 11 : 7} light={light} />;
}

function DroneBody({ flight, core, tail, light }: { flight: object; core: number; tail: number; light: number }) {
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: HIT, height: HIT, opacity: 0.4 + light * 0.6 }, flight]}>
      <LinearGradient
        colors={['rgba(255,255,255,0)', `rgba(255,255,255,${0.25 + light * 0.7})`]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={{
          position: 'absolute',
          width: tail,
          height: light > 0.85 ? 2 : 1.4,
          borderRadius: 1,
          left: HIT / 2 - tail,
          top: HIT / 2 - 0.7,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: HIT / 2 - core / 2,
          top: HIT / 2 - core / 2,
          width: core,
          height: core,
          borderRadius: core / 2,
          backgroundColor: '#FFFFFF',
          boxShadow: light > 0.85 ? '0 0 10px rgba(255,255,255,1)' : '0 0 3px rgba(255,255,255,0.35)',
        }}
      />
    </Animated.View>
  );
}

export function OrkaTile({ size = 36 }: { size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.223, backgroundColor: '#161918', alignItems: 'center', justifyContent: 'center' }}>
      <WhaleO size={size * 0.72} />
    </View>
  );
}

export function OrkaMark({ size = 32, color }: { size?: number; color?: string }) {
  void color;
  return <WhaleO size={size} />;
}

export function OrkaLockup({ size = 32 }: { size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <OrkaTile size={size} />
      <AppText variant="heading" style={{ fontSize: size * 0.62, letterSpacing: -0.6 }}>
        orka
      </AppText>
    </View>
  );
}

/** En Orka IA no hay marca sólida: la O y la aleta son la formación de drones. */
export function AiOrb({ size = 84 }: { size?: number }) {
  const pad = 22;
  const stage = size + pad * 2;
  return (
    <View style={{ width: stage, height: stage }}>
      <DroneO size={size} pad={pad} />
    </View>
  );
}
