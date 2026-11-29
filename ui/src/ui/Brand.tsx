import { fg, ink, isLightTheme } from '@/theme/ink';
import { useEffect, useRef } from 'react';
import { Image, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { AppText } from './Text';

const ORKA_MARK = require('../../assets/brand/orka-mark.png');

const SAIL_MAIN = 'M520 200 C 600 330 650 500 660 640 L 520 640 Z';
const SAIL_JIB = 'M496 270 L 496 640 L 330 640 C 380 520 440 380 496 270 Z';
const HULL = 'M290 680 L 734 680 C 712 760 650 800 560 800 L 420 800 C 360 800 316 760 290 680 Z';

/** Velero de Orka en PNG: vela mayor, foque dorado y casco. Mismo dibujo que el ícono de la app. */
export function WhaleO({ size = 24 }: { size?: number; color?: string; eye?: string; weight?: number; gold?: boolean }) {
  return <MarkImage size={size} label="Orka" />;
}

/**
 * El velero: de noche el PNG crema; de día el mismo dibujo en vectores (mismo encuadre),
 * con velas y casco casi negros y el foque dorado, para que se lea sobre blanco.
 */
function MarkImage({ size, label }: { size: number; label?: string }) {
  if (isLightTheme()) {
    return (
      <Svg width={size} height={size} viewBox="192 180 640 640" accessibilityLabel={label}>
        <Path d={SAIL_MAIN} fill="#0D0E10" />
        <Path d={SAIL_JIB} fill="#C9962E" />
        <Path d={HULL} fill="#0D0E10" />
      </Svg>
    );
  }
  return <Image source={ORKA_MARK} accessibilityLabel={label} accessibilityIgnoresInvertColors resizeMode="contain" style={{ width: size, height: size }} />;
}

const HIT = 28;
const FAR_COUNT = 6;
/** Cuántas luces de más tiene la nube respecto al velero formado (1.3 = 130 % extra). */
const CLOUD_EXTRA = 1.3;

/** El velero vive en un cuadro de 640 (viewBox 192 180 640 640), igual que WhaleO. */
const BOX_X = 192;
const BOX_Y = 180;
const BOX = 640;
const CENTER = { x: 512, y: 500 };

/**
 * El mouse aparta a los drones: dentro de un radio, cada luz se corre lejos del puntero
 * (más cuanto más cerca) y vuelve sola al irse. Unidades del cuadro de 640 del velero.
 */
const REPEL_RADIUS = 170;
const REPEL_PUSH = 110;
function repel(x: number, y: number, pointer: Pointer) {
  'worklet';
  if (pointer.on.value <= 0.001) return { x, y };
  const dx = x - pointer.x.value;
  const dy = y - pointer.y.value;
  const dist = Math.sqrt(dx * dx + dy * dy) || 1;
  if (dist >= REPEL_RADIUS) return { x, y };
  const f = 1 - dist / REPEL_RADIUS;
  const push = f * f * REPEL_PUSH * pointer.on.value;
  return { x: x + (dx / dist) * push, y: y + (dy / dist) * push };
}

type Pointer = { x: Shared; y: Shared; on: Shared };

/** Sigue al mouse sobre el velero (solo en la web; en el teléfono no hay puntero). */
function usePointer(ref: { current: unknown }, size: number, pad: number, reduced: boolean): Pointer {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const on = useSharedValue(0);
  useEffect(() => {
    if (reduced || typeof window === 'undefined' || !window.addEventListener) return;
    const move = (e: PointerEvent) => {
      const el = ref.current as HTMLElement | null;
      if (!el?.getBoundingClientRect) return;
      const r = el.getBoundingClientRect();
      const lx = e.clientX - r.left;
      const ly = e.clientY - r.top;
      const near = lx > -40 && ly > -40 && lx < r.width + 40 && ly < r.height + 40;
      x.value = BOX_X + ((lx - pad) / size) * BOX;
      y.value = BOX_Y + ((ly - pad) / size) * BOX;
      on.value = withTiming(near ? 1 : 0, { duration: near ? 160 : 600 });
    };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, [ref, size, pad, reduced, x, y, on]);
  return { x, y, on };
}

function toPx(x: number, y: number, size: number, pad: number) {
  'worklet';
  return {
    x: pad + ((x - BOX_X) / BOX) * size,
    y: pad + ((y - BOX_Y) / BOX) * size,
  };
}

type Pt = [number, number];

function bezier(p0: Pt, p1: Pt, p2: Pt, p3: Pt, steps = 12): Pt[] {
  const out: Pt[] = [];
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const u = 1 - t;
    out.push([
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ]);
  }
  return out;
}

/** Contorno cerrado como xs, ys y largo acumulado, listo para recorrerlo en un worklet. */
function loop(points: Pt[]) {
  const closed = [...points, points[0]];
  const xs = closed.map((p) => p[0]);
  const ys = closed.map((p) => p[1]);
  const acc = [0];
  for (let i = 1; i < closed.length; i += 1) {
    acc.push(acc[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]));
  }
  return { xs, ys, acc, total: acc[acc.length - 1] };
}

type Loop = ReturnType<typeof loop>;

/** Mismos trazos que SAIL_MAIN, SAIL_JIB y HULL. */
const MAIN_LOOP = loop([[520, 200], ...bezier([520, 200], [600, 330], [650, 500], [660, 640]), [520, 640]]);
const JIB_LOOP = loop([[496, 270], [496, 640], [330, 640], ...bezier([330, 640], [380, 520], [440, 380], [496, 270]).slice(0, -1)]);
const HULL_LOOP = loop([
  [290, 680],
  [734, 680],
  ...bezier([734, 680], [712, 760], [650, 800], [560, 800], 8),
  [420, 800],
  ...bezier([420, 800], [360, 800], [316, 760], [290, 680], 8).slice(0, -1),
]);

const SHAPES: { shape: Loop; count: number; speed: number }[] = [
  { shape: MAIN_LOOP, count: 18, speed: 1 },
  { shape: JIB_LOOP, count: 13, speed: -1 },
  { shape: HULL_LOOP, count: 16, speed: 1 },
];

function along(shape: Loop, p: number) {
  'worklet';
  const u = p - Math.floor(p);
  const d = u * shape.total;
  let i = 1;
  while (i < shape.acc.length - 1 && shape.acc[i] < d) i += 1;
  const seg = shape.acc[i] - shape.acc[i - 1] || 1;
  const t = (d - shape.acc[i - 1]) / seg;
  return {
    x: shape.xs[i - 1] + (shape.xs[i] - shape.xs[i - 1]) * t,
    y: shape.ys[i - 1] + (shape.ys[i] - shape.ys[i - 1]) * t,
  };
}

function orbit(theta: number, radius: number) {
  'worklet';
  return { x: CENTER.x + Math.cos(theta) * radius, y: CENTER.y + Math.sin(theta) * radius };
}

/** Dorado del foque: claro de noche, más profundo de día para que se lea sobre blanco. */
/**
 * Color de cada grupo de drones (0 vela mayor, 1 foque, 2 casco). De noche blancos con el foque
 * dorado; de día, la familia del degradado del acento: azul, rosa y violeta.
 */
function droneColor(shape: number) {
  if (isLightTheme()) return ['#2483FF', '#FF66F4', '#8B7CFF'][shape] ?? '#2483FF';
  return shape === 1 ? jibGold() : fg();
}

const jibGold = () => (isLightTheme() ? '#C9962E' : '#E7CF9C');

/** Número pseudoaleatorio estable por drone, para que el despegue no cambie en cada render. */
function seeded(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Los drones forman el velero: llegan dispersos, se juntan en la silueta y la recorren.
 * Detrás queda un trazo tenue del velero, como holograma. El foque va en dorado.
 */
export function DroneO({ size = 28, pad = 0 }: { size?: number; pad?: number }) {
  const reduced = useReducedMotion();
  const sail = useCruise(22000, reduced);
  const far = useCruise(14000, reduced);
  const pulse = useCruise(3600, reduced);
  const assemble = useAssemble(reduced);
  const stage = size + pad * 2;
  const box = useRef(null);
  const pointer = usePointer(box, size, pad, reduced);
  const outline = useAnimatedStyle(() => ({ opacity: Math.max(0, assemble.value * 1.4 - 0.4) }));
  return (
    <View ref={box} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: stage, height: stage }}>
      <Animated.View style={[{ position: 'absolute', left: pad, top: pad }, outline]}>
        <Svg width={size} height={size} viewBox="192 180 640 640">
          <Path d={SAIL_MAIN} fill={ink(0.05)} stroke={ink(0.22)} strokeWidth={3} strokeLinejoin="round" />
          <Path d={SAIL_JIB} fill="rgba(231,207,156,0.07)" stroke="rgba(231,207,156,0.32)" strokeWidth={3} strokeLinejoin="round" />
          <Path d={HULL} fill={ink(0.05)} stroke={ink(0.22)} strokeWidth={3} strokeLinejoin="round" />
        </Svg>
      </Animated.View>
      {Array.from({ length: FAR_COUNT }, (_, index) => (
        <OrbitDrone key={`far-${index}`} index={index} count={FAR_COUNT} turn={far} pulse={pulse} size={size} pad={pad} radius={300 + seeded(index + 900) * 120} pointer={pointer} />
      ))}
      {SHAPES.map(({ shape, count, speed }, s) =>
        Array.from({ length: count }, (_, index) => (
          <SailDrone
            key={`sail-${s}-${index}`}
            shape={shape}
            index={index}
            count={count}
            speed={speed}
            turn={sail}
            pulse={pulse}
            assemble={assemble}
            seed={s * 100 + index}
            color={droneColor(s)}
            size={size}
            pad={pad}
            pointer={pointer}
          />
        )),
      )}
      {/* Luces extra que solo viven en la nube: al formarse el velero se funden en el contorno. */}
      {SHAPES.map(({ shape, count, speed }, s) => {
        const extra = Math.round(count * CLOUD_EXTRA);
        return Array.from({ length: extra }, (_, index) => (
          <SailDrone
            key={`ghost-${s}-${index}`}
            shape={shape}
            index={index + 0.5}
            count={extra}
            speed={speed}
            turn={sail}
            pulse={pulse}
            assemble={assemble}
            seed={500 + s * 100 + index}
            color={droneColor(s)}
            size={size}
            pad={pad}
            pointer={pointer}
            ghost
          />
        ));
      })}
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

/** Ciclo continuo: 0 es la nube de luces, 1 el velero formado. Se arma, se sostiene, se deforma y vuelve. */
function useAssemble(reduced: boolean) {
  const value = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (reduced) {
      value.value = 1;
      return;
    }
    value.value = 0;
    value.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 4200, easing: Easing.bezier(0.45, 0, 0.25, 1) }),
        withDelay(3800, withTiming(0, { duration: 4200, easing: Easing.bezier(0.45, 0, 0.25, 1) })),
        withDelay(1600, withTiming(0, { duration: 0 })),
      ),
      -1,
      false,
    );
  }, [reduced, value]);
  return value;
}

type Shared = { value: number };

function SailDrone({
  shape,
  index,
  count,
  speed,
  turn,
  pulse,
  assemble,
  seed,
  color,
  size,
  pad,
  pointer,
  ghost = false,
}: {
  shape: Loop;
  index: number;
  count: number;
  speed: number;
  turn: Shared;
  pulse: Shared;
  assemble: Shared;
  seed: number;
  color: string;
  size: number;
  pad: number;
  pointer: Pointer;
  ghost?: boolean;
}) {
  const angle = seeded(seed) * Math.PI * 2;
  const reach = 120 + seeded(seed + 7) * 260;
  const delay = seeded(seed + 13) * 0.4;
  const drift = seeded(seed + 41) * Math.PI * 2;
  const phase = seeded(seed + 29);
  const bright = index % 3 === 0;
  const style = useAnimatedStyle(() => {
    // Cada luz arranca a su tiempo y llega con suavidad (smoothstep): ni golpe al salir ni al llegar.
    const raw = Math.min(1, Math.max(0, (assemble.value - delay) / (1 - delay)));
    const k = raw * raw * (3 - 2 * raw);
    const point = along(shape, index / count + speed * turn.value);
    // Ya formado, el velero se mece apenas, como sobre agua tranquila.
    const sway = turn.value * Math.PI * 2 * 5;
    const tilt = Math.sin(sway + 0.9) * 0.035 * k;
    const bob = Math.sin(sway) * 5 * k;
    const dx = point.x - 512;
    const dy = point.y - 740;
    const target = { x: 512 + dx * Math.cos(tilt) - dy * Math.sin(tilt), y: 740 + dx * Math.sin(tilt) + dy * Math.cos(tilt) + bob };
    // La nube gira despacio mientras el velero está deshecho.
    const spin = angle + turn.value * Math.PI * 2;
    // Usa el reloj largo (múltiplo entero) para que la respiración no salte al reiniciar el loop.
    const breathe = 1 + 0.06 * Math.sin((turn.value * 3 + phase) * Math.PI * 2);
    const cx = CENTER.x + Math.cos(spin) * reach * breathe;
    const cy = CENTER.y + Math.sin(spin) * reach * 0.8 * breathe;
    // En la transición cada luz se curva un poco hacia su lado, como corriente de agua.
    const wobble = Math.sin(k * Math.PI) * 34;
    const x = cx + (target.x - cx) * k + Math.cos(drift) * wobble;
    const y = cy + (target.y - cy) * k + Math.sin(drift) * wobble;
    const moved = repel(x, y, pointer);
    const px = toPx(moved.x, moved.y, size, pad);
    const twinkle = 0.5 + 0.5 * Math.sin((pulse.value + phase) * Math.PI * 2);
    return {
      opacity: (ghost ? (1 - k) * (1 - k) : 0.6 + 0.4 * k) * (bright ? 0.75 + 0.25 * twinkle : 0.4 + 0.45 * twinkle),
      transform: [{ translateX: px.x - HIT / 2 }, { translateY: px.y - HIT / 2 }, { scale: 0.85 + 0.25 * twinkle }],
    };
  });
  return <DroneBody style={style} core={bright ? 3.6 : 2.4} color={color} glow={bright} />;
}

function OrbitDrone({
  index,
  count,
  turn,
  pulse,
  size,
  pad,
  radius,
  pointer,
}: {
  index: number;
  count: number;
  turn: Shared;
  pulse: Shared;
  size: number;
  pad: number;
  radius: number;
  pointer: Pointer;
}) {
  const phase = seeded(index + 500);
  const style = useAnimatedStyle(() => {
    const theta = -Math.PI / 2 + (index / count) * Math.PI * 2 - turn.value * Math.PI * 2;
    const a = orbit(theta, radius);
    const moved = repel(a.x, a.y, pointer);
    const px = toPx(moved.x, moved.y, size, pad);
    const twinkle = 0.5 + 0.5 * Math.sin((pulse.value + phase) * Math.PI * 2);
    return {
      opacity: 0.2 + 0.5 * twinkle,
      transform: [{ translateX: px.x - HIT / 2 }, { translateY: px.y - HIT / 2 }],
    };
  });
  return <DroneBody style={style} core={2} color={isLightTheme() ? '#8B7CFF' : fg()} glow={false} />;
}

/** Punto nítido con halo suave. Sin cola: lo moderno es el brillo, no el rastro. */
function DroneBody({ style, core, color, glow }: { style: object; core: number; color: string; glow: boolean }) {
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: HIT, height: HIT, alignItems: 'center', justifyContent: 'center' }, style]}>
      {glow ? (
        <View
          style={{
            position: 'absolute',
            width: core * 3,
            height: core * 3,
            borderRadius: core * 1.5,
            backgroundColor: color,
            opacity: 0.18,
          }}
        />
      ) : null}
      <View
        style={{
          width: core,
          height: core,
          borderRadius: core / 2,
          backgroundColor: color,
          ...(glow ? { boxShadow: `0 0 6px ${color}` } : null),
        }}
      />
    </Animated.View>
  );
}

export function OrkaTile({ size = 36 }: { size?: number }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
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

/** En Orka IA no hay marca sólida: el velero es la formación de drones. */
/** Puntas del velero (fracción del PNG): ahí se posan los drones del logo chico. */
const MARK_SPARKS = [
  { x: 0.513, y: 0.04, delay: 0, gold: false },
  { x: 0.475, y: 0.15, delay: 700, gold: true },
  { x: 0.22, y: 0.72, delay: 1400, gold: true },
  { x: 0.73, y: 0.72, delay: 2100, gold: false },
  { x: 0.16, y: 0.79, delay: 2800, gold: false },
  { x: 0.84, y: 0.79, delay: 3500, gold: false },
];

/** Un drone posado que titila (quieto si pides menos movimiento). */
function Spark({ x, y, delay, gold, size, reduced }: { x: number; y: number; delay: number; gold: boolean; size: number; reduced: boolean }) {
  const t = useSharedValue(reduced ? 0.6 : 0.15);
  useEffect(() => {
    if (reduced) return;
    t.value = withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }), withTiming(0.15, { duration: 1300, easing: Easing.inOut(Easing.quad) })), -1));
  }, [delay, reduced, t]);
  const style = useAnimatedStyle(() => ({ opacity: t.value, transform: [{ scale: 0.7 + t.value * 0.5 }] }));
  const core = Math.max(2, size / 14);
  const color = isLightTheme() ? (gold ? '#FF66F4' : '#2483FF') : gold ? jibGold() : fg();
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: x * size - core * 1.5, top: y * size - core * 1.5, width: core * 3, height: core * 3, alignItems: 'center', justifyContent: 'center' }, style]}>
      <View style={{ position: 'absolute', width: core * 3, height: core * 3, borderRadius: core * 1.5, backgroundColor: color, opacity: 0.25 }} />
      <View style={{ width: core, height: core, borderRadius: core / 2, backgroundColor: color, boxShadow: `0 0 ${core * 2}px ${color}` } as object} />
    </Animated.View>
  );
}

/**
 * El logo de Orka en chico (barra de arriba, botón del chat): el velero sólido, que se lee a
 * cualquier tamaño, con drones posados en sus puntas que titilan. La formación completa de drones
 * queda para los tamaños grandes (Orka IA, entrar).
 */
export function DroneMark({ size = 32 }: { size?: number }) {
  const reduced = useReducedMotion();
  return (
    <View accessibilityLabel="Orka" style={{ width: size, height: size }}>
      <MarkImage size={size} />
      {MARK_SPARKS.map((spark) => (
        <Spark key={`${spark.x}-${spark.y}`} {...spark} size={size} reduced={reduced} />
      ))}
    </View>
  );
}

export function AiOrb({ size = 84 }: { size?: number }) {
  const pad = 22;
  const stage = size + pad * 2;
  return (
    <View style={{ width: stage, height: stage }}>
      <DroneO size={size} pad={pad} />
    </View>
  );
}
